/**
 * The guided tours of the game, made in Hangar (alibad/hangar, scripts/native-walkthrough, guide "rts"). Each tour is a
 * narrated film and a live guide that plays inside the real game until the viewer takes over. Keep this list in step
 * with that guide: the order is its role number, which names the film files and the live guide's link.
 */
import { ADMIN_BUILD } from "./admin";

/** Hangar Tours on the owner's Mac. The live guide always runs from there: it drives a local copy of the game. */
export const HANGAR_TOURS = "http://127.0.0.1:3370";

/**
 * Where the films come from. The local app plays them straight from Hangar. rtsai.net asks its own route, which reads
 * the private store (Hangar's publish.cjs fills it) for the signed-in owner only (app/api/walkthroughs/route.ts).
 */
export const filmFolder = (local = ADMIN_BUILD) => (local ? `${HANGAR_TOURS}/media/rts` : "/api/walkthroughs?file=");

export type TourLanguage = "en" | "ar";
export type Tour = { role: number; who: string; title: string; poster: number; chapters: string[] };

export const TOURS: Tour[] = [
  { role: 0, who: "Overview", title: "Pick a nation, follow the story, fight", poster: 5,
    chapters: ["Six new nations", "Your opponent", "Lines of Hope", "Lifeline Road", "Start the mission", "Your adviser"] },
  { role: 1, who: "Strategist", title: "Choose one of the new nations", poster: 0, chapters: ["Six new nations", "Your opponent"] },
  { role: 2, who: "Campaign player", title: "Open Lifeline Road", poster: 2, chapters: ["Lines of Hope", "Lifeline Road"] },
  { role: 3, who: "Commander", title: "Fight Lifeline Road with an adviser", poster: 4, chapters: ["Start the mission", "Your adviser"] },
];

export const filmFiles = (tour: Tour, language: TourLanguage) => ({
  video: `tour-${tour.role}-${language}.mp4`,
  captions: `tour-${tour.role}-${language}.vtt`,
  poster: `poster-${tour.poster}.jpg`,
});
/** The only names the route serves: this game's films, captions and posters, never another path in the store. */
export const isFilmFile = (name: string) => /^(?:tour-\d-(?:en|ar)\.(?:mp4|vtt)|poster-\d{1,2}\.jpg)$/.test(name);
export const liveGuide = (tour: Tour, language: TourLanguage, play: "live" | "film" = "live") =>
  `${HANGAR_TOURS}/open/rts?tour=${tour.role}&lang=${language}&play=${play}`;
