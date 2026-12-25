"use client";

import type { ReactNode } from "react";
import { ExternalLink, LockKeyhole, MonitorSmartphone } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { ADMIN_BUILD, LOCAL_APP, adminSurface, type AdminSurface, type AdminSurfaceId } from "../../lib/admin";
import { useAdmin } from "./useAdmin";
import { DetailProvider } from "./admin-kit/admin-kit";
import "./admin.css";

/** Its children for the owner; for anyone else, nothing about what is behind it. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { admin, loading, signedIn } = useAdmin();
  const { openAuth } = useAuth();
  if (loading) return <section className="admin-gate" aria-busy="true" />;
  // Any number on an admin page can open its details (admin-kit/).
  if (admin) return <DetailProvider>{children}</DetailProvider>;
  return <section className="admin-gate"><div className="admin-gate-card">
    <span className="admin-gate-icon"><LockKeyhole size={20} aria-hidden="true" /></span>
    {signedIn ? <><h1>This page isn&apos;t available</h1><p>It isn&apos;t part of RTS AI for players.</p></>
      : <><h1>Sign in to continue</h1><button type="button" className="primary-action" onClick={() => openAuth("Sign in to continue")}>Sign in</button></>}
  </div></section>;
}

/**
 * An admin surface's page: the tool for the owner, or on rtsai.net a card naming what a local-only tool needs. Public
 * builds carry no code for the local-only tools (vite.config.ts stubs it out), so there they always show the card.
 */
export function AdminGate({ surface, children }: { surface: AdminSurfaceId; children?: ReactNode }) {
  const s = adminSurface(surface);
  return <AdminOnly>{s.needs && !ADMIN_BUILD ? <NeedsThisMachine surface={s} /> : children}</AdminOnly>;
}

/** On rtsai.net: what a local-only tool needs, and the way to it in the local app. */
export function NeedsThisMachine({ surface }: { surface: AdminSurface }) {
  return <section className="admin-gate"><div className="admin-gate-card">
    <span className="admin-gate-icon"><MonitorSmartphone size={20} aria-hidden="true" /></span>
    <span className="eyebrow">ADMIN · RUNS ON YOUR PC</span>
    <h1>{surface.title}</h1>
    <p>{surface.about}</p>
    <div className="admin-needs"><b>Needs: {surface.needs?.what}</b><span>{surface.needs?.detail}</span></div>
    <a className="primary-action" href={`${LOCAL_APP}${surface.href}`}>Open in the local app <ExternalLink size={14} aria-hidden="true" /></a>
    <small>The local app starts with <code>scripts/local-app.ps1</code> in RTSAI-Web, and opens only on that PC.</small>
  </div></section>;
}
