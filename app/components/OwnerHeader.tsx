"use client";

import type { ReactNode } from "react";
import { ADMIN_BUILD } from "../../lib/admin";
import { useAdmin } from "./useAdmin";
import { LocalMakerBar } from "./LocalMakerBar";

/**
 * The header of an admin page. On rtsai.net the signed-in owner gets the maker bar with what works there, so the admin
 * pages link to each other as they do in the local app; anyone else keeps the public header (`children`).
 */
export function OwnerHeader({ children }: { children: ReactNode }) {
  const { admin } = useAdmin();
  return !ADMIN_BUILD && admin ? <LocalMakerBar online /> : <>{children}</>;
}
