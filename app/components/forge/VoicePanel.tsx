"use client";
/**
 * A Forge unit's voice and sounds (owner, 22 Nov 2026: "in the studio I want to interact with the unit, play its voice,
 * see how it gets destroyed"). Each line is a play button: its faction's crew lines for being picked, moving out,
 * attacking and taking an order, in English and the faction's own language (the voice sets RTSAI-Mod ships, copied into
 * the Forge's drafts), and the concept's own cues (engine, moving, turret, build-up, destroyed).
 *
 * Its story's radio lines are spoken in the same faction voice on a click: the Sound desk says the line again with the
 * faction's English crew line as the voice (POST /api/sound-review/regenerate, a draft take under RTSAI-Art/sounds), and
 * the page remembers the take, so the next click plays it at once. Local Studio only: the desk answers nothing in
 * production, and the lines then stay plain text.
 */
import { Pause, Play, Radio } from "lucide-react";
import { useState } from "react";
import { soundEngine } from "../art/review/sound";
import { forgeFile, type ConceptArt, type Voices } from "./stage-item";

const LANGUAGE: Record<string, string> = { en: "English", fa: "Persian", tr: "Turkish", ar: "Arabic", he: "Hebrew", zh: "Chinese" };
const SLOTS: [string, string][] = [["select", "When picked"], ["move", "Moving out"], ["attack", "Attacking"], ["action", "On an order"]];
const CUES: [string, string][] = [["select", "Engine"], ["move", "Moving"], ["turret", "Turret"], ["build", "Build-up"], ["die", "Destroyed"]];
const languageOf = (path: string) => /-([a-z]{2})\.wav$/.exec(path)?.[1] ?? "en";

function Chip({ label, src }: { label: string; src: string }) {
  const [playing, setPlaying] = useState(false);
  const play = async () => { setPlaying(true); const s = await soundEngine.play(src); window.setTimeout(() => setPlaying(false), Math.max(300, (s ?? 0) * 1000)); };
  return <button type="button" className="cf-voice-chip" data-playing={playing || undefined} onClick={play} aria-label={`Play: ${label}`}>
    {playing ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}<span>{label}</span>
  </button>;
}

/** The faction's crew voice set for this kind of unit (soldiers have their own; ships and aircraft use the crews'). */
export function voiceSet(voices: Voices | undefined, faction: string, kind: ConceptArt["kind"]) {
  return kind === "building" ? null : voices?.[faction]?.[kind === "infantry" ? "inf" : "veh"] ?? null;
}

/** The mod voice line the Sound desk copies to speak a new line: the faction crews' English line for this kind. */
export function voiceModel(voices: Voices | undefined, faction: string, kind: ConceptArt["kind"]): string | null {
  const set = voiceSet(voices, faction, kind === "building" ? "vehicle" : kind);
  const files = [...(set?.select ?? []), ...(set?.action ?? []), ...(set?.move ?? [])];
  const english = files.find(p => languageOf(p) === "en") ?? files[0];
  return english ? `mods/rtsai/modern-factions/audio/${english.split("/").pop()}` : null;
}

export function VoicePanel({ art, voices, faction }: { art: ConceptArt; voices: Voices | undefined; faction: string }) {
  const set = voiceSet(voices, faction, art.kind);
  const cues = CUES.filter(([k]) => art.sounds[k]);
  return (
    <section className="cf-voice" aria-label="Voice and sound">
      <h3>Voice and sound</h3>
      {set ? SLOTS.filter(([k]) => set[k as keyof typeof set]?.length).map(([k, label]) => (
        <div key={k} className="cf-voice-row"><em>{label}</em>
          {set[k as keyof typeof set].map(p => <Chip key={p} label={LANGUAGE[languageOf(p)] ?? languageOf(p)} src={forgeFile(p)} />)}
        </div>
      )) : <p className="cf-voice-note">{art.kind === "building" ? "A building has no crew; it hums." : "No crew voice for this faction yet."}</p>}
      {cues.length ? <div className="cf-voice-row"><em>Sounds</em>{cues.map(([k, label]) => <Chip key={k} label={label} src={forgeFile(`sounds/${art.sounds[k]}.ogg`)} />)}</div> : null}
    </section>
  );
}

const remembered = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, id: string) => { try { localStorage.setItem(key, id); } catch { /* storage unavailable */ } };

/** The story's radio lines; with a voice model each is a button that speaks it in the faction's voice. */
export function RadioLines({ lines, model, faction }: { lines: string[]; model: string | null; faction: string }) {
  const [state, setState] = useState<Record<string, "busy" | "error">>({});
  const say = async (line: string) => {
    if (!model || state[line] === "busy") return;
    const key = `forge-say:${model}:${line}`;
    let id = remembered(key);
    if (!id) {
      setState(s => ({ ...s, [line]: "busy" }));
      try {
        const r = await fetch("/api/sound-review/regenerate", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ kind: "voice", path: model, faction, text: line, engine: "asis" }) });
        const j = await r.json() as { takes?: { id: string }[]; error?: string };
        id = r.ok ? j.takes?.[0]?.id ?? null : null;
        if (!id) throw new Error(j.error ?? `Sound desk ${r.status}`);
        remember(key, id);
        setState(s => { const next = { ...s }; delete next[line]; return next; });
      } catch {
        setState(s => ({ ...s, [line]: "error" }));
        return;
      }
    }
    void soundEngine.play(`/api/sound-review/audio?c=${encodeURIComponent(id)}`);
  };
  return (
    <ul className="cf-radio" aria-label="Its crew on the radio">
      {lines.map(l => model
        ? <li key={l} className="say" data-state={state[l]}>
            <button type="button" onClick={() => void say(l)} title={state[l] === "error" ? "The voice could not be made: is the local Studio's Sound desk running?" : "Hear it in the crew's voice"}>
              <Radio size={12} aria-hidden="true" /><span>{l}</span>{state[l] === "busy" ? <small>speaking…</small> : state[l] === "error" ? <small>no voice</small> : null}
            </button>
          </li>
        : <li key={l}>{l}</li>)}
    </ul>
  );
}
