// Delivering one mail document: claim it once (events arrive at least once), send it over SMTP, and write the
// Trigger Email extension's delivery record back on it: PROCESSING, then SUCCESS (with the server's reply), ERROR, or
// RETRY when the mail server could not be reached. Since December 2026 connections from Google's addresses to the mail
// host time out now and then, so each try goes through every route (the server's ports) and retryQueued, which runs on
// a schedule, tries the RETRY ones again until they go out.
import { FieldValue } from "firebase-admin/firestore";
import { messageFor, neverConnected } from "./mail.js";

/** How long an unreachable server is retried before the mail is recorded as ERROR. */
export const GIVE_UP_MS = 3 * 24 * 60 * 60_000;

/** Tries each transport in turn; only a server that was never reached moves on to the next one. */
async function sendOver(transports, message) {
  let failure;
  for (const transport of transports) {
    try { return await transport.sendMail(message); } catch (error) {
      if (!neverConnected(error)) throw error;
      failure = error;
    }
  }
  throw failure;
}

/**
 * Sends mail/{id} at `ref` unless it was already claimed; returns SUCCESS, RETRY (the server was unreachable, and
 * retryQueued will try again) or null when skipped, and throws on a failure that trying again won't fix. `retry` claims
 * a document in RETRY instead of a new one. `transports` returns the nodemailer transports to try, in order.
 */
export async function deliver(db, ref, { transports, defaults, logger = console, retry = false }) {
  const claimed = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || (snap.get("delivery.state") ?? null) !== (retry ? "RETRY" : null)) return null;
    tx.update(ref, { "delivery.state": "PROCESSING", "delivery.attempts": FieldValue.increment(1), "delivery.startTime": FieldValue.serverTimestamp() });
    return { doc: snap.data(), created: snap.createTime.toMillis() };
  });
  if (!claimed) return null;
  try {
    const info = await sendOver(transports(), messageFor(claimed.doc, defaults));
    await ref.update({
      "delivery.state": "SUCCESS", "delivery.endTime": FieldValue.serverTimestamp(), "delivery.error": FieldValue.delete(),
      "delivery.info": { messageId: info.messageId ?? null, accepted: info.accepted ?? [], rejected: info.rejected ?? [], response: info.response ?? null },
    });
    logger.info?.(JSON.stringify({ message: "mail sent", id: ref.id, accepted: info.accepted?.length ?? 0 }));
    return "SUCCESS";
  } catch (error) {
    const message = String(error?.message ?? error).slice(0, 500);
    const again = neverConnected(error) && Date.now() - claimed.created < GIVE_UP_MS;
    await ref.update({ "delivery.state": again ? "RETRY" : "ERROR", "delivery.endTime": FieldValue.serverTimestamp(), "delivery.error": message });
    if (again) {
      logger.warn?.(JSON.stringify({ message: "mail server unreachable, will retry", id: ref.id, error: message }));
      return "RETRY";
    }
    logger.error?.(JSON.stringify({ severity: "ERROR", message: "mail failed", id: ref.id, error: message }));
    throw error;
  }
}

/** Sends the mail waiting in RETRY; stops at the first one that still can't get through, to leave the server alone. */
export async function retryQueued(db, { transports, defaults, logger = console, limit = 25 }) {
  const waiting = await db.collection("mail").where("delivery.state", "==", "RETRY").limit(limit).get();
  let sent = 0;
  for (const { ref } of waiting.docs) {
    const state = await deliver(db, ref, { transports, defaults, logger, retry: true }).catch(() => "ERROR");
    if (state === "SUCCESS") sent++;
    if (state === "RETRY") return { waiting: waiting.size, sent, unreachable: true };
  }
  return { waiting: waiting.size, sent, unreachable: false };
}
