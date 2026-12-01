"use client";
/**
 * Every clip at once (owner, 1 December 2026: "why can't I basically view things as a gallery"): the Review inbox's
 * clips as pictures, each front on its own shelf, with how long each one runs and what the owner answered. Resting the
 * pointer on one plays it, silent, in place; a click opens it in the player. "To answer" shows only the clips still
 * waiting; "All" shows the answered ones too. When a front is done, the inbox shows this too, under "Up next" (the
 * fronts still waiting), instead of a dead end.
 */
/* eslint-disable @next/next/no-img-element -- posters are static files named by the clip. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, MessageSquare, RotateCcw, SkipForward } from "lucide-react";
import { clock, frontLabel, waiting, type ClipState, type ReviewClip } from "../../../lib/review/model";

const BADGES: Partial<Record<ClipState, { word: string; Icon: typeof Check }>> = {
  good: { word: "Looks good", Icon: Check },
  noted: { word: "Has notes", Icon: MessageSquare },
  skipped: { word: "Skipped", Icon: SkipForward },
  recheck: { word: "Fixed, check again", Icon: RotateCcw },
};

function Tile({ clip, current, previewing, onOpen, onPreview }: {
  clip: ReviewClip; current: boolean; previewing: boolean; onOpen: () => void; onPreview: (on: boolean) => void;
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  // The gallery opens on the clip the player was showing.
  useEffect(() => { if (current) ref.current?.scrollIntoView({ block: "center" }); }, [current]);
  const badge = BADGES[clip.state];
  return <button ref={ref} type="button" className={`rv-tile is-${clip.state}${current ? " is-current" : ""}`} data-testid="rv-tile" data-clip={clip.id}
    title={clip.why ? `${clip.title}\n${clip.why}` : clip.title} onClick={onOpen} onPointerEnter={() => onPreview(true)} onPointerLeave={() => onPreview(false)}
    onFocus={() => onPreview(true)} onBlur={() => onPreview(false)}>
    <span className="rv-thumb">
      {clip.poster ? <img src={clip.poster} alt="" loading="lazy" decoding="async" /> : <span className="rv-thumb-none" />}
      {previewing && <video src={clip.video} muted autoPlay loop playsInline />}
      <b className="rv-len">{clock(clip.seconds)}</b>
      {badge && <i className={`rv-badge is-${clip.state}`}><badge.Icon size={12} aria-hidden="true" /> {badge.word}</i>}
    </span>
    <span className="rv-tile-title">{clip.title}</span>
  </button>;
}

export function ClipGallery({ clips, currentId, grouped, colour, onOpen, lead }: {
  /** The clips of the front picked in the inbox, in the inbox's order. */
  clips: ReviewClip[];
  currentId: string | null;
  /** Every front: one shelf per front. */
  grouped: boolean;
  colour: (front: string) => string;
  onOpen: (id: string) => void;
  /** Shown above the clips, in the same scroll (the inbox's "answered, up next" when a front is done). */
  lead?: ReactNode;
}) {
  const left = clips.filter(waiting).length;
  const [show, setShow] = useState<"waiting" | "all">(left ? "waiting" : "all");
  const [previewing, setPreviewing] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // A short rest before a preview starts, so sweeping the pointer across the shelf does not start every clip.
  const preview = (id: string, on: boolean) => {
    clearTimeout(timer.current);
    if (on) timer.current = setTimeout(() => setPreviewing(id), 220);
    else setPreviewing((was) => (was === id ? null : was));
  };
  const shown = useMemo(() => (show === "waiting" ? clips.filter(waiting) : clips), [show, clips]);
  const shelves = useMemo(() => {
    if (!grouped) return [{ front: "", clips: shown }];
    const byFront = new Map<string, ReviewClip[]>();
    for (const c of shown) byFront.set(c.front, [...(byFront.get(c.front) ?? []), c]);
    return [...byFront].map(([front, list]) => ({ front, clips: list }));
  }, [grouped, shown]);

  return <section className="rv-gallery" data-testid="rv-gallery" aria-label="All clips">
    {lead}
    {/* The choice matters only when some clips wait and some do not. */}
    {left > 0 && left < clips.length && <div className="rv-seg" role="group" aria-label="Which clips">
      <button type="button" aria-pressed={show === "waiting"} onClick={() => setShow("waiting")}>To answer <b>{left}</b></button>
      <button type="button" aria-pressed={show === "all"} onClick={() => setShow("all")}>All <b>{clips.length}</b></button>
    </div>}
    {shelves.map((shelf) => <div key={shelf.front || "all"} className="rv-shelf">
      {shelf.front && <h3><span className="rv-dot" style={{ background: colour(shelf.front) }} /> {frontLabel(shelf.front)} <small>{shelf.clips.length}</small></h3>}
      <div className="rv-tiles">
        {shelf.clips.map((c) => <Tile key={c.id} clip={c} current={c.id === currentId} previewing={previewing === c.id} onOpen={() => onOpen(c.id)} onPreview={(on) => preview(c.id, on)} />)}
      </div>
    </div>)}
    {!shown.length && !lead && <p className="rv-gallery-empty">{clips.length ? <>Nothing waiting here. <button type="button" className="rv-mini" onClick={() => setShow("all")}>See the answered ones</button></> : "No clips yet."}</p>}
  </section>;
}
