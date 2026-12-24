"use client";
/* Cameos are 60x48 pixel art, drawn at whole scales; next/image would resample them. */
/* eslint-disable @next/next/no-img-element */
/**
 * The owner scores a unit in the Faction viewer: 1 to 10, with voice or typed notes, and a strip of every tank to walk
 * through (owner, 24 December 2026). Only the owner's sign-in sees it; firestore.rules enforce the same.
 * Storage and how sessions read it: lib/unit-score.ts.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Mic, Pause, PencilLine, Play, Trash2, X } from "lucide-react";
import { isOwnerEmail } from "../../../../lib/admin";
import { getFirebaseFirestore } from "../../../../lib/firebase-client";
import { clock, REVIEW_MAX_TEXT, type ReviewNote } from "../../../../lib/review/model";
import { addNote, deleteNote, loadNotes, noteAudio } from "../../../../lib/review/store";
import { readScore, scoreText, unitClipId, type ScoreStop } from "../../../../lib/unit-score";
import { useAuth } from "../../AuthProvider";
import { useVoiceNote, type VoiceTake } from "../../review/useVoiceNote";

type Unit = { id: string; name: string };
type Props = { unit: Unit | null; tanks: ScoreStop[] };
const SCORES = Array.from({ length: 10 }, (_, i) => i + 1);

export function UnitScore(props: Props) {
  const { user } = useAuth();
  return user && isOwnerEmail(user.email, user.emailVerified) ? <OwnerScore {...props} /> : null;
}

async function database() {
  const db = await getFirebaseFirestore();
  if (!db) throw new Error("Notes can't be reached right now.");
  return db;
}
/** The owner just pressed "Type": the cursor belongs in the box. */
const focusOnOpen = (box: HTMLTextAreaElement | null) => box?.focus();
const reason = (e: unknown) => (e instanceof Error && !/firebase|permission/i.test(e.message) ? e.message : "It could not be saved. Check the connection and try again.");

function OwnerScore({ unit, tanks }: Props) {
  const [notes, setNotes] = useState<Record<string, ReviewNote[]>>({});
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  // The unit a voice or typed note is about stays the one it was started on, even if another unit is opened meanwhile.
  const [target, setTarget] = useState<Unit | null>(null);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  // A recording that could not be saved is kept, to try again.
  const [unsaved, setUnsaved] = useState<{ unit: Unit; take: VoiceTake } | null>(null);
  const asked = useRef(new Set<string>());

  const load = useCallback(async (id: string) => {
    if (asked.current.has(id)) return;
    asked.current.add(id);
    try {
      const found = await loadNotes(await database(), unitClipId(id));
      setNotes(all => ({ ...all, [id]: [...found, ...(all[id] ?? []).filter(n => !found.some(f => f.id === n.id))] }));
    } catch { asked.current.delete(id); setProblem("Your earlier scores could not be loaded. Reload the page to see them."); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the scores arrive from the database, after this effect
  useEffect(() => { for (const id of [...tanks.map(t => t.id), ...(unit ? [unit.id] : [])]) void load(id); }, [tanks, unit, load]);

  const put = (id: string, change: (list: ReviewNote[]) => ReviewNote[]) => setNotes(all => ({ ...all, [id]: change(all[id] ?? []) }));

  const score = async (value: number) => {
    if (!unit || saving) return;
    setSaving(true); setProblem("");
    try {
      const db = await database(), clip = unitClipId(unit.id), old = readScore(notes[unit.id] ?? []).scores;
      const saved = await addNote(db, clip, { t: 0, text: scoreText(value), said: "typed", transcript: "typed", round: 1 });
      put(unit.id, list => [...list.filter(n => !old.includes(n)), saved]);
      // The newest score counts, so an older one left behind by a failed delete does no harm.
      await Promise.all(old.map(n => deleteNote(db, clip, n).catch(() => {})));
    } catch (e) { setProblem(reason(e)); }
    setSaving(false);
  };

  const saveTake = async (about: Unit, take: VoiceTake) => {
    setSaving(true); setProblem("");
    try {
      const saved = await addNote(await database(), unitClipId(about.id), { t: 0, text: take.text, said: "voice", transcript: take.text ? "browser" : "none", round: 1, voice: { blob: take.blob, seconds: take.seconds } });
      put(about.id, list => [...list, saved]);
      setUnsaved(null);
    } catch (e) { setUnsaved({ unit: about, take }); setProblem(reason(e)); }
    setSaving(false);
  };
  const finish = async () => {
    const about = target;
    const take = await voice.stop();
    setTarget(null);
    if (take && about) await saveTake(about, take);
  };
  const voice = useVoiceNote({ onLimit: () => void finish() });
  const { meterRef } = voice;
  const talk = async () => { if (!unit) return; setProblem(""); setTarget(unit); if (!await voice.start()) setTarget(null); };

  const saveText = async () => {
    const text = draft.trim(), about = target;
    if (!text || !about || saving) return;
    setSaving(true); setProblem("");
    try {
      const saved = await addNote(await database(), unitClipId(about.id), { t: 0, text, said: "typed", transcript: "typed", round: 1 });
      put(about.id, list => [...list, saved]);
      setTyping(false); setDraft(""); setTarget(null);
    } catch (e) { setProblem(reason(e)); }
    setSaving(false);
  };
  const remove = async (note: ReviewNote) => {
    if (!unit) return;
    const id = unit.id;
    try { await deleteNote(await database(), unitClipId(id), note); put(id, list => list.filter(n => n.id !== note.id)); }
    catch (e) { setProblem(reason(e)); }
  };

  // Leaving with an unsaved note asks first (the browser's own question).
  const busy = voice.recording || Boolean(unsaved) || Boolean(typing && draft.trim());
  useEffect(() => {
    if (!busy) return;
    const ask = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [busy]);

  if (!unit && !busy) return null;
  const { score: current, words } = readScore(unit ? notes[unit.id] ?? [] : []);
  const at = unit ? tanks.findIndex(t => t.id === unit.id) : -1;
  const next = at >= 0 ? tanks[(at + 1) % tanks.length] : null;
  const elsewhere = target && target.id !== unit?.id ? target.name : null;
  // The recorder's messages name the inbox's T key, which is not one here.
  const trouble = problem || voice.problem.replace(" (T)", "");

  return <section className="unit-score" aria-label="Your score">
    {unit && <>
      <header><h3>Your score</h3><output aria-live="polite">{current ? <><b>{current}</b>/10</> : "Not scored"}</output></header>
      <div className="unit-score-scale" role="group" aria-label={`Score ${unit.name} from 1 to 10`}>
        {SCORES.map(n => <button key={n} type="button" aria-pressed={n === current} data-on={current !== null && n <= current || undefined} disabled={saving} onClick={() => void score(n)}>{n}</button>)}
      </div>
    </>}

    {voice.recording ? <div className="unit-score-live">
      <span className="unit-score-meter" ref={meterRef}><Mic size={18} aria-hidden="true" /></span>
      <div><small>{elsewhere ? `${elsewhere} · ` : ""}{clock(voice.seconds)}</small><p>{voice.words || "Listening…"}</p></div>
      <div className="unit-score-actions"><button type="button" className="is-main" onClick={() => void finish()}><Check size={16} aria-hidden="true" />Save note</button>
        <button type="button" onClick={() => { voice.cancel(); setTarget(null); }}><X size={16} aria-hidden="true" />Discard</button></div>
    </div> : typing ? <div className="unit-score-typed">
      <textarea ref={focusOnOpen} aria-label={`Note on ${(target ?? unit)?.name}`} rows={3} maxLength={REVIEW_MAX_TEXT} value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void saveText(); }} placeholder={`What should change on ${(target ?? unit)?.name}?`} />
      <div className="unit-score-actions"><button type="button" className="is-main" disabled={saving || !draft.trim()} onClick={() => void saveText()}><Check size={16} aria-hidden="true" />Save note</button>
        <button type="button" onClick={() => { setTyping(false); setDraft(""); setTarget(null); }}><X size={16} aria-hidden="true" />Cancel</button></div>
    </div> : unsaved ? <div className="unit-score-actions"><button type="button" className="is-main" disabled={saving} onClick={() => void saveTake(unsaved.unit, unsaved.take)}>Save the {unsaved.unit.name} recording again</button>
      <button type="button" disabled={saving} onClick={() => { setUnsaved(null); setProblem(""); }}><Trash2 size={16} aria-hidden="true" />Discard</button></div>
    : unit && <div className="unit-score-actions"><button type="button" className="is-main" disabled={saving} onClick={() => void talk()}><Mic size={16} aria-hidden="true" />Voice note</button>
      <button type="button" disabled={saving} onClick={() => { setTarget(unit); setTyping(true); }}><PencilLine size={16} aria-hidden="true" />Type</button></div>}
    {trouble && <p className="unit-score-problem" role="alert">{trouble}</p>}

    {unit && words.length > 0 && <ul className="unit-score-notes">{words.map(n => <Note key={n.id} unitId={unit.id} note={n} onRemove={() => void remove(n)} />)}</ul>}

    {at >= 0 && next && <nav className="unit-score-tanks" aria-label="All tanks">
      <div><small>Tank {at + 1} of {tanks.length}</small><a href={`/viewer/${next.faction}/${next.id}`}>Next: {next.name} →</a></div>
      <ul>{tanks.map(t => { const s = readScore(notes[t.id] ?? []).score; return <li key={t.id}>
        <a href={`/viewer/${t.faction}/${t.id}`} aria-current={t.id === unit?.id ? "page" : undefined} title={`${t.name} · ${t.factionName}`} aria-label={`${t.name}, ${t.factionName}, ${s ? `${s} out of 10` : "not scored"}`}>
          {t.cameo && <img src={t.cameo} width={60} height={48} alt="" loading="lazy" decoding="async" />}<b data-scored={s !== null || undefined}>{s ?? "–"}</b></a></li>; })}</ul>
    </nav>}
  </section>;
}

function Note({ unitId, note, onRemove }: { unitId: string; note: ReviewNote; onRemove: () => void }) {
  const player = useRef<HTMLAudioElement | null>(null), source = useRef<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [state, setState] = useState<"" | "loading" | "failed">("");
  const [sure, setSure] = useState(false);
  useEffect(() => () => { player.current?.pause(); if (source.current) URL.revokeObjectURL(source.current); }, []);
  const toggle = async () => {
    if (playing) { player.current?.pause(); return; }
    try {
      if (!player.current) {
        setState("loading");
        const blob = await noteAudio(await database(), unitClipId(unitId), note);
        if (!blob) throw new Error("missing");
        source.current = URL.createObjectURL(blob);
        const audio = new Audio(source.current);
        audio.onplay = () => setPlaying(true);
        audio.onpause = audio.onended = () => setPlaying(false);
        player.current = audio;
      }
      await player.current.play();
      setState("");
    } catch { setState("failed"); }
  };
  return <li>
    {note.audio ? <button type="button" className="unit-score-play" disabled={state === "loading"} onClick={() => void toggle()} aria-label={playing ? "Pause voice note" : `Play voice note, ${clock(note.audio.seconds)}`}>{playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}<span>{clock(note.audio.seconds)}</span></button>
      : <PencilLine size={14} aria-hidden="true" />}
    <p>{note.text || "Voice note saved. No transcript from this browser."}{state === "failed" && <em> The recording could not be played.</em>}</p>
    {sure ? <button type="button" className="unit-score-remove is-sure" onClick={onRemove} onBlur={() => setSure(false)}>Delete?</button>
      : <button type="button" className="unit-score-remove" onClick={() => setSure(true)} aria-label="Delete note"><Trash2 size={14} aria-hidden="true" /></button>}
  </li>;
}
