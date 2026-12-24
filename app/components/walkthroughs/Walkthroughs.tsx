"use client";

import { useState } from "react";
import { ExternalLink, Film, Hand, MonitorPlay } from "lucide-react";
import { HANGAR_TOURS, TOURS, liveGuide, type TourLanguage } from "../../../lib/walkthroughs";
import { ADMIN_BUILD } from "../../../lib/admin";
import { useFilm } from "./useFilm";
import "./walkthroughs.css";

/** The owner's walkthroughs of the game: watch the narrated film here, or open the live guide in the real game. */
export function Walkthroughs() {
  const [role, setRole] = useState(0);
  const [language, setLanguage] = useState<TourLanguage>("en");
  const [failed, setFailed] = useState("");
  const tour = TOURS[role];
  const { key, links: film, loading } = useFilm(tour, language);
  return <main id="main-content" className="wt">
    <header>
      <div><span className="eyebrow">ADMIN · WALKTHROUGHS</span><h1>See the game, or take over</h1></div>
      <div className="wt-pills" role="group" aria-label="Narration language">
        {(["en", "ar"] as const).map((l) => <button key={l} type="button" aria-pressed={language === l} lang={l} onClick={() => setLanguage(l)}>{l === "en" ? "English" : "العربية"}</button>)}
      </div>
    </header>
    <div className="wt-tours" role="group" aria-label="Tour">
      {TOURS.map((t) => <button key={t.role} type="button" aria-pressed={role === t.role} onClick={() => setRole(t.role)}><small>{t.who}</small><b>{t.title}</b></button>)}
    </div>
    <div className="wt-main">
      <section className="wt-film" aria-label="Film">
        <h2><Film size={16} aria-hidden="true" />Film</h2>
        {film && failed !== key
          ? <video key={key} controls playsInline preload="metadata" crossOrigin="anonymous" poster={film.poster} src={film.video} onError={() => setFailed(key)}>
            <track kind="captions" src={film.captions} srcLang={language} label={language === "en" ? "English" : "العربية"} default />
          </video>
          : loading ? <div className="wt-missing" role="status"><p>Loading the film…</p></div>
          : <div className="wt-missing" role="status">
            <p>{ADMIN_BUILD ? "The film did not load. Check that Hangar is running on this Mac." : "The film did not load. Reload the page, or watch it on your Mac."}</p>
            <a href={liveGuide(tour, language, "film")} target="_blank" rel="noreferrer">Watch in Hangar <ExternalLink size={14} aria-hidden="true" /></a>
          </div>}
      </section>
      <section className="wt-live" aria-label="Live guide">
        <h2><Hand size={16} aria-hidden="true" />Live guide</h2>
        <p>The guide plays the real game. Click anything to take over, then rejoin when you like.</p>
        <ol>{tour.chapters.map((c) => <li key={c}>{c}</li>)}</ol>
        <a className="primary-action" href={liveGuide(tour, language)} target="_blank" rel="noreferrer"><MonitorPlay size={16} aria-hidden="true" />Open live guide</a>
        <small>Needs Hangar on this computer. <a href={`${HANGAR_TOURS}/?q=RTS`} target="_blank" rel="noreferrer">All tours in Hangar</a></small>
      </section>
    </div>
  </main>;
}
