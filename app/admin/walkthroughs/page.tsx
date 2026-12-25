import type { Metadata } from "next";
import { OwnerHeader } from "../../components/OwnerHeader";
import { SiteHeader, SiteFooter } from "../../components/SiteChrome";
import { AdminGate } from "../../components/AdminGate";
import { Walkthroughs } from "../../components/walkthroughs/Walkthroughs";

export const metadata: Metadata = { title: "Walkthroughs | RTS AI", robots: { index: false, follow: false } };

// The owner's guided tours of the game, the same ones as Hangar Tours: a narrated film, and a live guide in the real game.
export default function WalkthroughsPage() {
  return <><OwnerHeader><SiteHeader /></OwnerHeader><AdminGate surface="walkthroughs"><Walkthroughs /></AdminGate><SiteFooter /></>;
}
