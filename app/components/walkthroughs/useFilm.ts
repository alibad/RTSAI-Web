"use client";

import { useEffect, useState } from "react";
import { ADMIN_BUILD } from "../../../lib/admin";
import { filmFiles, filmFolder, type Tour, type TourLanguage } from "../../../lib/walkthroughs";
import { useAuth } from "../AuthProvider";

export type FilmLinks = { video: string; captions: string; poster: string };
type Loaded = { key: string; links: FilmLinks | null };

/**
 * A film's addresses for <video>. The local app links to Hangar. On rtsai.net a <video> can't send the owner's sign-in,
 * so the files are fetched with it and played from this page's memory.
 */
export function useFilm(tour: Tour, language: TourLanguage) {
  const { user } = useAuth();
  const files = filmFiles(tour, language);
  const key = files.video;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    if (ADMIN_BUILD || !user) return;
    const stop = new AbortController();
    const made: string[] = [];
    const names = filmFiles(tour, language);
    const load = async (name: string) => {
      const response = await fetch(filmFolder() + name, { headers: { Authorization: `Bearer ${await user.getIdToken()}` }, signal: stop.signal });
      if (!response.ok) throw new Error(`${name}: ${response.status}`);
      const blob = await response.blob();
      if (stop.signal.aborted) throw new Error("stopped");
      const link = URL.createObjectURL(blob);
      made.push(link);
      return link;
    };
    Promise.all([load(names.video), load(names.captions), load(names.poster)])
      .then(([video, captions, poster]) => { if (!stop.signal.aborted) setLoaded({ key: names.video, links: { video, captions, poster } }); })
      .catch(() => { if (!stop.signal.aborted) setLoaded({ key: names.video, links: null }); });
    return () => { stop.abort(); made.forEach((link) => URL.revokeObjectURL(link)); };
  }, [user, tour, language]);
  if (ADMIN_BUILD) {
    const at = (name: string) => `${filmFolder()}/${name}`;
    return { key, loading: false, links: { video: at(files.video), captions: at(files.captions), poster: at(files.poster) } as FilmLinks | null };
  }
  const now = loaded?.key === key ? loaded : null;
  return { key, loading: !now, links: now?.links ?? null };
}
