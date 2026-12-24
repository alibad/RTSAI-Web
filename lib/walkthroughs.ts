/**
 * The guided tours of the game, made in Hangar (alibad/hangar, scripts/native-walkthrough, guide "rts"). Each tour is a
 * narrated film and a live guide that plays inside the real game until the viewer takes over. Keep this list in step
 * with that guide: the order is its role number, which names the film files and the live guide's link.
 */
import { ADMIN_BUILD } from "./admin";

/** Hangar Tours on the owner's Mac. The live guide always runs from there: it drives a local copy of the game. */
export const HANGAR_TOURS = "http://127.0.0.1:3370";

/** Where rtsai.net gets the films. Empty until the owner publishes them: the page then offers them from Hangar. */
export const PUBLISHED_FILMS = "";

/** The folder the films play from here, or null when this page cannot play them. */
export const filmFolder = (published = PUBLISHED_FILMS, local = ADMIN_BUILD): string | null =>
  local ? `${HANGAR_TOURS}/media/rts` : published || null;

export type TourLanguage = "en" | "ar";
export type Tour = { role: number; who: string; title: string; poster: number; chapters: string[] };

export const TOURS: Tour[] = [
  { role: 0, who: "Overview", title: "Pick a nation, follow the story, fight", poster: 0,
    chapters: ["Six new nations", "Your opponent", "Lines of Hope", "Lifeline Road", "Start the mission", "Your adviser"] },
  { role: 1, who: "Strategist", title: "Choose one of the new nations", poster: 0, chapters: ["Six new nations", "Your opponent"] },
  { role: 2, who: "Campaign player", title: "Open Lifeline Road", poster: 3, chapters: ["Lines of Hope", "Lifeline Road"] },
  { role: 3, who: "Commander", title: "Fight Lifeline Road with an adviser", poster: 5, chapters: ["Start the mission", "Your adviser"] },
];

export const filmFiles = (folder: string, tour: Tour, language: TourLanguage) => ({
  video: `${folder}/tour-${tour.role}-${language}.mp4`,
  captions: `${folder}/tour-${tour.role}-${language}.vtt`,
  poster: `${folder}/poster-${tour.poster}.jpg`,
});
export const liveGuide = (tour: Tour, language: TourLanguage, play: "live" | "film" = "live") =>
  `${HANGAR_TOURS}/open/rts?tour=${tour.role}&lang=${language}&play=${play}`;
