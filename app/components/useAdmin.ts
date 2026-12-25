"use client";

import { ADMIN_BUILD, isOwnerEmail } from "../../lib/admin";
import { useAuth } from "./AuthProvider";

/**
 * Is the owner looking? An admin build (the local app, or dev) is only ever served on the owner's machine, so the build
 * itself is the gate; on rtsai.net it is a sign-in with an owner email (lib/admin.ts).
 */
export function useAdmin() {
  const { user, loading } = useAuth();
  const owner = !!user && isOwnerEmail(user.email, user.emailVerified);
  return { admin: ADMIN_BUILD || owner, loading: !ADMIN_BUILD && loading, signedIn: !!user };
}
