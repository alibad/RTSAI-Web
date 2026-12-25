"use client";
/**
 * The maker bar on the website's own maker pages (the Workshop and the Viewer) in the local app, where it stands in
 * for the public header (SiteChrome.tsx). It reads where it is from the address: the bar's links are full page loads.
 */
import { useSyncExternalStore } from "react";
import { BookOpenText } from "lucide-react";
import { factions } from "../../lib/game-content";
import type { Found } from "./admin-kit/admin-kit";
import { MakerBar, type MakerPlace } from "./MakerBar";

const never = () => () => {};
/** The factions, each to its dossier on the Story page. */
const findFaction = (query: string): Found[] => factions.filter(f => f.name.toLowerCase().includes(query.toLowerCase())).map(f => ({
  key: `faction-${f.id}`, label: f.name, hint: "Research dossier", icon: <BookOpenText size={18} aria-hidden="true" />,
  run: () => window.location.assign(`/admin/story?view=faction&id=${encodeURIComponent(f.id)}`),
}));
const placeOf = (path: string): MakerPlace | "admin" | null =>
  path === "/admin" ? "admin" : path.startsWith("/admin/story") ? "story" : path.startsWith("/admin/walkthroughs") ? "walkthroughs" : path.startsWith("/workshop/arena") ? "arena" : path.startsWith("/workshop/evals") ? "evals" : path.startsWith("/workshop/campaigns") ? "campaigns"
    : path.startsWith("/viewer") ? "viewer" : path.startsWith("/admin/review") ? "review" : null; // The old /workshop page is not the Map editor: that is the game's.

export function LocalMakerBar({ online = false }: { online?: boolean }) {
  // "path|mode": the page's place, and the game mode the Workshop pages carry (ra2, or ra for Classic).
  const here = useSyncExternalStore(never, () => `${window.location.pathname}|${new URLSearchParams(window.location.search).get("mode") === "ra" ? "ra" : "ra2"}`, () => "|ra2");
  const [path, mode] = here.split("|");
  const classic = mode === "ra" ? { map: "/play/?game=classic&mode=editor", campaigns: "/workshop/campaigns?mode=ra", arena: "/workshop/arena?mode=ra", evals: "/workshop/evals?mode=ra" } : undefined;
  // The wrapper marks the page as a local maker page (maker-bar.css lifts the bar to the very top).
  return <div className="maker-local" style={{ display: "contents" }}><MakerBar active={placeOf(path)} online={online} hrefs={classic} find={findFaction} /></div>;
}
