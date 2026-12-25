"use client";
/**
 * The one navigation of the maker tools (owner, 12 November 2026): the same bar on every maker page of the local app
 * (the Faction Studio, the Concept Forge, the Workshop pages and the Viewer), in four groups by what you make. Before
 * it there were four menus that did not link to each other: the Studio's tabs and wordless icons, the website header,
 * the Workshop's row and the game's menu.
 *
 * It holds navigation only: a page's own controls stay in the page. The links are plain <a>, because the Studio pages
 * are a standalone build served beside the website (scripts/art-lab-preview.ts). The game is its own app, so its
 * entries (Battle simulator, Map editor, Play) open in a new tab and the bar stays where it was.
 *
 * The read-only Studio on rtsai.net (`shared`) shows the same bar with only what players can open, and the owner's admin
 * pages there (`online`, OwnerHeader.tsx) show what works without this PC.
 *
 * Its Search button (Ctrl K) finds every page, and on a phone its Menu button lists them all: both are the shared admin
 * kit's (admin-kit/, installed from alibad/hangar), reading the same groups as the bar.
 */
import { useSyncExternalStore } from "react";
import { BookOpenText, Bot, Boxes, Clapperboard, FilePenLine, FlaskConical, Images, LayoutDashboard, LayoutGrid, Lightbulb, Map as MapIcon, MonitorPlay, Play, ScanEye, Shield, Swords, Workflow, type LucideIcon } from "lucide-react";
import { BarMenu, type Found } from "./admin-kit/admin-kit";
import "./maker-bar.css";

export type MakerPlace = "board" | "unit" | "forge" | "viewer" | "simulator" | "map" | "story" | "campaigns" | "arena" | "evals" | "review" | "walkthroughs" | "play";

type Item = {
  id: MakerPlace; label: string; href: string; title: string;
  /** Only in the local app: the owner's tools. */
  own?: boolean;
  /** A page of the website or the game: needs the website beside the Studio. */
  site?: boolean;
  /** The game, a separate app: opens in a new tab. */
  game?: boolean;
  /** Needs a service on the owner's PC (lib/admin.ts), so the bar on rtsai.net leaves it out. */
  pc?: boolean;
};

const GROUPS: { label: string; items: Item[] }[] = [
  { label: "Units", items: [
    { id: "board", label: "Review board", href: "/art/review?view=board", own: true, pc: true, title: "Every new unit beside the art in the game today: approve or reject" },
    { id: "unit", label: "Unit studio", href: "/art/review", title: "One unit close up: its art, animations, sounds and checks" },
    { id: "forge", label: "Concept Forge", href: "/art/forge", own: true, pc: true, title: "New unit ideas, on the stage" },
    { id: "viewer", label: "Viewer", href: "/viewer", site: true, title: "The factions and their units as players see them" },
  ] },
  { label: "Battles", items: [
    { id: "simulator", label: "Battle simulator", href: "/play/?mode=sandbox", site: true, game: true, title: "The game's own simulation: place units for two sides and fight (opens the game)" },
    // The game's own editor, not the website's old /workshop (owner, 14 Oct and 15 Nov 2026): one editor and one
    // simulator, both in the game. Its "Test in simulator" opens the Battle simulator on the map.
    { id: "map", label: "Map editor", href: "/play/?mode=editor", site: true, game: true, title: "The game's map editor: a real place, a random or a blank map, then test it in the Battle simulator (opens the game)" },
    { id: "story", label: "Story", href: "/admin/story", own: true, site: true, title: "Story & Research: faction dossiers, the story bible and campaign arcs" },
    { id: "campaigns", label: "Campaigns", href: "/workshop/campaigns?mode=ra2", own: true, site: true, title: "Campaign studio: the story, the missions and their briefings" },
  ] },
  { label: "AI", items: [
    { id: "arena", label: "Arena", href: "/workshop/arena?mode=ra2", own: true, pc: true, site: true, title: "AI Arena: brains play the live game against the built-in AIs and you" },
    { id: "evals", label: "AI testing", href: "/workshop/evals?mode=ra2", own: true, pc: true, site: true, title: "How the AI behaves, measured" },
  ] },
  { label: "Game", items: [
    { id: "review", label: "Review", href: "/admin/review", own: true, site: true, title: "Review inbox: clips of the game from every front, answered with Looks good, Skip or a voice note" },
    { id: "walkthroughs", label: "Walkthroughs", href: "/admin/walkthroughs", own: true, site: true, title: "Guided tours of the game: the narrated film, and the live guide you can take over" },
    { id: "play", label: "Play", href: "/play/", site: true, game: true, title: "Play the game (opens the game)" },
  ] },
];

/** Found by search and on the phone's menu; in the bar itself they would only make it longer. */
const MORE: { id: string; label: string; href: string; title: string; icon: LucideIcon; pc?: boolean }[] = [
  { id: "admin", label: "All tools", href: "/admin", title: "Every admin tool, and where it runs", icon: LayoutDashboard },
  { id: "content", label: "Shared content", href: "/studio/content", title: "Edit shared faction content in the mod's catalog", icon: FilePenLine, pc: true },
  { id: "art", label: "Art lab", href: "/art", title: "Every faction's art, with where it came from", icon: Images, pc: true },
];
const ICONS: Record<MakerPlace, LucideIcon> = {
  board: LayoutGrid, unit: Shield, forge: Lightbulb, viewer: Boxes, simulator: Swords, map: MapIcon, story: BookOpenText, campaigns: Workflow,
  arena: Bot, evals: FlaskConical, review: ScanEye, walkthroughs: Clapperboard, play: Play,
};

const never = () => () => {};
/** The local app serves the website beside the Studio and marks the Studio's pages for it (scripts/local-app.ps1). */
export const useSiteBeside = () => useSyncExternalStore(never, () => document.body.dataset.site === "1", () => false);

export function MakerBar({ active, shared = false, online = false, site = true, hrefs, onPick, find }: {
  /** Where this page is. */
  active: MakerPlace | "admin" | null;
  /** The read-only Studio on rtsai.net: only what players can open. */
  shared?: boolean;
  /** The owner's admin on rtsai.net: what works without the owner's PC. */
  online?: boolean;
  /** False when the Studio runs without the website beside it: only its own pages are listed. */
  site?: boolean;
  /** Links that carry what the page has open (the Viewer and the simulator open on the Studio's unit). */
  hrefs?: Partial<Record<MakerPlace, string | undefined>>;
  /** A place this page shows itself (the Studio's board and unit studio): return true to stay on the page. */
  onPick?: (id: MakerPlace) => boolean;
  /** More that search can find: the factions and their dossiers. */
  find?: (query: string) => Found[];
}) {
  const groups = GROUPS.map(g => ({ ...g, items: g.items.filter(i => (!i.own || !shared) && (!i.site || site) && !(online && i.pc)) })).filter(g => g.items.length);
  const hrefOf = (i: Item) => hrefs?.[i.id] ?? ((shared || online) && i.id === "unit" ? "/faction-studio" : i.href);
  const icon = (Icon: LucideIcon) => <Icon size={18} aria-hidden="true" />;
  const more = shared || !site ? [] : MORE.filter(i => !(online && i.pc));
  const areas = [{ key: "maker", label: "Maker tools", icon: icon(MonitorPlay), groups: [
    ...groups.map(g => ({ label: g.label, items: g.items.map(i => ({ key: i.id, label: i.label, hint: i.title, icon: icon(ICONS[i.id]), href: hrefOf(i), external: i.game })) })),
    ...(more.length ? [{ label: "More", items: more.map(i => ({ key: i.id, label: i.label, hint: i.title, icon: icon(i.icon), href: i.href })) }] : []),
  ] }];
  return (
    <header className="maker-bar">
      <a className="maker-brand" href={shared ? "/faction-studio" : online ? "/admin" : "/art/review"} title={online ? "All tools" : "Faction Studio"}>
        {/* eslint-disable-next-line @next/next/no-img-element -- also rendered by the standalone Studio build */}
        <img src="/brand/faction-studio/icon-192.png?v=command-red-2531" width={24} height={24} alt="" />
        <b>{online ? "RTS AI" : "Faction Studio"}</b><span>{shared ? "SHARED" : online ? "ADMIN" : "LOCAL"}</span>
      </a>
      <nav className="maker-nav" aria-label="Maker tools">
        {groups.map(g => (
          <div className="maker-group" key={g.label} role="group" aria-label={g.label}>
            <small aria-hidden="true">{g.label}</small>
            <div>{g.items.map(i => (
              <a key={i.id} href={hrefOf(i)} title={i.title} aria-current={active === i.id ? "page" : undefined}
                {...(i.game ? { target: "_blank", rel: "noreferrer" } : {})}
                onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && onPick?.(i.id)) e.preventDefault(); }}>
                {i.label}{i.game ? <i aria-hidden="true">↗</i> : null}
              </a>
            ))}</div>
          </div>
        ))}
      </nav>
      <BarMenu areas={areas} active={active ?? ""} find={find} />
    </header>
  );
}
