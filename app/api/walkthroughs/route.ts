import { get } from "@vercel/blob";
import { isOwnerEmail } from "../../../lib/admin";
import { verifyFirebaseIdentity } from "../../../lib/firebase-token";
import { isFilmFile } from "../../../lib/walkthroughs";

/**
 * GET /api/walkthroughs?file=tour-0-en.mp4: a walkthrough film, its captions or poster, for the signed-in owner only.
 * The files are in a private Vercel Blob store that no link opens; Hangar's publish.cjs puts them there under rts/.
 */
export function createWalkthroughsHandler(deps: {
  verifyIdentity: typeof verifyFirebaseIdentity;
  read: (path: string) => Promise<{ stream: ReadableStream<Uint8Array>; type: string; size: number } | null>;
  reportError: typeof console.error;
}) {
  const answer = (status: number, error: string) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
  return async function handle(request: Request) {
    const identity = await deps.verifyIdentity(request);
    if (!identity) return answer(401, "Sign in to continue.");
    if (!isOwnerEmail(identity.email, identity.emailVerified === true)) return answer(403, "This isn't available.");
    const file = new URL(request.url).searchParams.get("file") ?? "";
    if (!isFilmFile(file)) return answer(404, "No such file.");
    try {
      const found = await deps.read(`rts/${file}`);
      if (!found) return answer(404, "No such file.");
      return new Response(found.stream, { headers: {
        "content-type": found.type,
        // The store compresses longer text and then reports no size; a length of 0 would empty the file.
        ...(found.size > 0 && { "content-length": String(found.size) }),
        "cache-control": "private, no-store", "x-content-type-options": "nosniff",
      } });
    } catch (error) {
      deps.reportError("walkthrough film failed", error);
      return answer(502, "The film store did not answer.");
    }
  };
}

export const GET = createWalkthroughsHandler({
  verifyIdentity: verifyFirebaseIdentity,
  read: async (path) => {
    const result = await get(path, { access: "private", storeId: process.env.WALKTHROUGHS_STORE_ID });
    return result?.statusCode === 200 ? { stream: result.stream, type: result.blob.contentType, size: result.blob.size } : null;
  },
  reportError: console.error,
});
