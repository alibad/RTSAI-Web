"use client";
/**
 * The Unit studio's "Real world" panel (docs/arsenal.md): the real system this unit stands for, beside the art being
 * judged: its licensed photo, public size and how to recognise it, so a model is checked against the real thing and
 * not from memory. Read from the mod's arsenal through the local API; where that is not served the panel stays away.
 */
import { useEffect, useState } from "react";
import { ExternalLink, Globe } from "lucide-react";
import { CLASS_LABEL, FIDELITY_HINT, FIDELITY_LABEL, STATUS_LABEL, imageCredit, metres, shownImage, type ArsenalData, type ArsenalSystem } from "../../../../lib/arsenal/model";
import "./real-world.css";

// One read serves every unit for half a minute; a link changed on the Arsenal wall shows on the next read.
let cache: { at: number; data: Promise<ArsenalData | null> } | null = null;
function arsenal() {
  if (!cache || Date.now() - cache.at > 30_000) cache = {
    at: Date.now(),
    data: fetch("/api/arsenal", { cache: "no-store" }).then(async r => r.ok && (r.headers.get("content-type") ?? "").includes("json") ? ((await r.json()) as { data?: ArsenalData }).data ?? null : null).catch(() => null),
  };
  return cache.data;
}

function Real({ system, countryName, flag, look }: { system: ArsenalSystem; countryName?: string; flag?: string | null; look: boolean }) {
  const image = shownImage(system);
  const size = [["long", metres(system.size?.length_m)], [system.domain === "air" ? "span" : "wide", metres(system.size?.width_or_span_m)], ["high", metres(system.size?.height_m)]].filter(([, v]) => v);
  return <article className="rw-real">
    {image && <figure><img src={image.thumb} alt={image.what} loading="lazy" referrerPolicy="no-referrer" />
      <figcaption><a href={image.url} target="_blank" rel="noreferrer noopener">Photo: {imageCredit(image)}</a></figcaption></figure>}
    <h3>{flag && <img className="rw-flag" src={flag} alt="" width={18} height={13} />}{system.name}</h3>
    <small>{[countryName, CLASS_LABEL[system.class] ?? system.class, STATUS_LABEL[system.status] ?? system.status].filter(Boolean).join(" · ")}</small>
    {size.length > 0 && <p className="rw-size" title={system.size?.note}>{size.map(([k, v]) => `${v} ${k}`).join(" · ")}</p>}
    {look && system.look && <p className="rw-look"><b>Reads as</b> {system.look}</p>}
  </article>;
}

export function RealWorldPanel({ actor }: { actor: string }) {
  const [data, setData] = useState<ArsenalData | null>(null);
  useEffect(() => { let on = true; void arsenal().then(d => { if (on) setData(d); }); return () => { on = false; }; }, [actor]);
  const unit = data?.units.find(u => u.actorId === actor.toLowerCase());
  if (!data || !unit) return null;
  const link = data.links[unit.id] ?? { fidelity: "generic" as const, refs: [] };
  const find = (ids: string[] = []) => ids.map(id => data.systems.find(s => s.id === id)).filter(Boolean) as ArsenalSystem[];
  const refs = find(link.refs), near = find(link.near);
  const country = (s: ArsenalSystem) => data.countries.find(c => c.id === s.country);
  return <section className="real-world" aria-label="Real world">
    <header><span className="lab-label"><Globe size={13} aria-hidden="true" /> REAL WORLD</span><span className={`rw-fidelity f-${link.fidelity}`} title={FIDELITY_HINT[link.fidelity]}>{FIDELITY_LABEL[link.fidelity]}</span></header>
    {refs.map((s, i) => <Real key={s.id} system={s} countryName={country(s)?.name} flag={country(s)?.flag} look={i === 0} />)}
    {!refs.length && <p className="rw-none">{link.fidelity === "fictional" ? "Invented for the story: there is no real one to match."
      : link.fidelity === "generic" ? "A general type: no single real system to match."
      : "Named after a real system, but the arsenal has no record of it yet."}</p>}
    {near.length > 0 && <div className="rw-near"><small>{refs.length ? "Also looks like" : "Model it from"}</small>{near.map(s => <Real key={s.id} system={s} countryName={country(s)?.name} flag={country(s)?.flag} look={!refs.length} />)}</div>}
    {link.note && <p className="rw-note">{link.note}</p>}
    <a className="rw-open" href={`/admin/story?view=arsenal&lens=units&id=${encodeURIComponent(unit.id)}`}><ExternalLink size={12} aria-hidden="true" />Open on the Arsenal wall</a>
  </section>;
}
