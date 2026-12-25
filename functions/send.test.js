import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";
import nodemailer from "nodemailer";
import { neverConnected, transportFor } from "./mail.js";
import { deliver, GIVE_UP_MS, retryQueued } from "./send.js";

const defaults = { from: "RTS AI <info@example.com>", replyTo: "team@example.com" };
const logger = {};
const unreachable = () => Object.assign(new Error("Connection timeout"), { code: "ETIMEDOUT", timeoutType: "CONNECT_TIMEOUT" });

/** Just enough Firestore for deliver and retryQueued: mail documents whose dotted updates land in `delivery`. */
function fakeDb(mails) {
  const refs = Object.entries(mails).map(([id, { state, ageMs = 0 }]) => {
    const delivery = state ? { state } : {};
    const ref = { id, delivery, update: async (fields) => { for (const [k, v] of Object.entries(fields)) delivery[k.replace("delivery.", "")] = v; } };
    ref.snap = () => ({
      exists: true, createTime: { toMillis: () => Date.now() - ageMs }, get: () => delivery.state,
      data: () => ({ to: ["team@example.com"], message: { subject: id, text: "Body" } }),
    });
    return ref;
  });
  const waiting = () => refs.filter((r) => r.delivery.state === "RETRY").map((ref) => ({ ref }));
  return {
    ref: (id) => refs.find((r) => r.id === id),
    runTransaction: (run) => run({ get: async (ref) => ref.snap(), update: (ref, fields) => ref.update(fields) }),
    collection: () => ({ where: () => ({ limit: () => ({ get: async () => ({ docs: waiting(), size: waiting().length }) }) }) }),
  };
}
/** A transport that plays `outcomes` in order (an Error throws), repeating the last, and logs the subjects it was given. */
function fakeTransport(...outcomes) {
  const calls = [];
  return { calls, sendMail: async (m) => { calls.push(m.subject); const o = outcomes.length > 1 ? outcomes.shift() : outcomes[0]; if (o instanceof Error) throw o; return { accepted: m.to, response: "250 OK" }; } };
}

test("a port that can't be reached falls through to the next one", async () => {
  const db = fakeDb({ a: {} }), first = fakeTransport(unreachable()), second = fakeTransport("ok");
  assert.equal(await deliver(db, db.ref("a"), { transports: () => [first, second], defaults, logger }), "SUCCESS");
  assert.equal(db.ref("a").delivery.state, "SUCCESS");
  assert.deepEqual([first.calls, second.calls], [["a"], ["a"]]);
});

test("an unreachable server leaves the mail in RETRY, and the retry sends it once", async () => {
  const db = fakeDb({ a: {} }), down = fakeTransport(unreachable()), up = fakeTransport("ok");
  assert.equal(await deliver(db, db.ref("a"), { transports: () => [down, down], defaults, logger }), "RETRY");
  assert.equal(await deliver(db, db.ref("a"), { transports: () => [up], defaults, logger }), null, "only the retry claims it");
  assert.deepEqual(await retryQueued(db, { transports: () => [up], defaults, logger }), { waiting: 1, sent: 1, unreachable: false });
  assert.deepEqual(await retryQueued(db, { transports: () => [up], defaults, logger }), { waiting: 0, sent: 0, unreachable: false });
  assert.deepEqual(up.calls, ["a"]);
});

test("a connection lost mid-message is never tried again: the server may have taken it", async () => {
  const lost = Object.assign(new Error("Timeout"), { code: "ETIMEDOUT", timeoutType: "SOCKET_TIMEOUT" });
  const db = fakeDb({ a: {} }), second = fakeTransport("ok");
  await assert.rejects(deliver(db, db.ref("a"), { transports: () => [fakeTransport(lost), second], defaults, logger }), /Timeout/);
  assert.equal(db.ref("a").delivery.state, "ERROR");
  assert.deepEqual(second.calls, []);
});

test("retries stop at the first mail that can't get through, and give up after three days", async () => {
  const db = fakeDb({ a: { state: "RETRY" }, b: { state: "RETRY" } }), down = fakeTransport(unreachable());
  assert.equal((await retryQueued(db, { transports: () => [down], defaults, logger })).unreachable, true);
  assert.deepEqual(down.calls, ["a"]);
  const old = fakeDb({ a: { state: "RETRY", ageMs: GIVE_UP_MS + 1000 } });
  await retryQueued(old, { transports: () => [down], defaults, logger });
  assert.equal(old.ref("a").delivery.state, "ERROR");
});

test("nodemailer's own errors for a refused and a silent server count as never connected", async () => {
  const send = (port) => nodemailer.createTransport({ ...transportFor(`smtp://u@127.0.0.1:${port}`, "p"), greetingTimeout: 200 })
    .sendMail({ from: "a@example.com", to: "b@example.com", subject: "s", text: "t" }).then(() => null, (e) => e);
  const silent = net.createServer(() => {});
  await new Promise((r) => silent.listen(0, "127.0.0.1", r));
  const { port } = silent.address();
  const quiet = await send(port);
  assert.ok(neverConnected(quiet), `${quiet?.code} ${quiet?.message}`);
  await new Promise((r) => { silent.close(r); silent.closeAllConnections?.(); });
  const refused = await send(port);
  assert.ok(neverConnected(refused), `${refused?.code} ${refused?.message}`);
});
