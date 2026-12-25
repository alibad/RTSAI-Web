import type { Metadata } from "next";
import { OwnerHeader } from "../../components/OwnerHeader";
import { SiteHeader, SiteFooter } from "../../components/SiteChrome";
import { AdminGate } from "../../components/AdminGate";
import { StoryWorkspace } from "../../components/story/StoryWorkspace";

export const metadata: Metadata = { title: "Story & Research | RTS AI", robots: { index: false, follow: false } };

// The owner's Story & Research workspace (docs/story-workspace.md): faction dossiers, the story bible and campaign arcs
// from RTSAI-Web/story/. Read-only on rtsai.net; the local app reads and saves story/ live.
export default function StoryPage() {
  return <><OwnerHeader><SiteHeader /></OwnerHeader><AdminGate surface="story"><StoryWorkspace /></AdminGate><SiteFooter /></>;
}
