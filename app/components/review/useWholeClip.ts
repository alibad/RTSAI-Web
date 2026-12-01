"use client";
/**
 * Review clips are played from memory, whole (owner, 1 December 2026: "why can't I seek easily").
 *
 * The clip host (the Cloudflare Pages project rtsai-review) answers every request with the whole file and ignores byte
 * ranges, so Chrome could not jump to a part of a clip it had not downloaded yet: the playhead jumped back or the clip
 * stalled. The local preview's clip server answers ranges, which is why seeking worked there and not on rtsai.net.
 * Each clip is now fetched once, whole (they are at most 25 MiB, most a few), and played from a blob URL, where every
 * second can be reached at once. The clips around the current one are fetched after it, one at a time, so the next
 * clip opens at once. Only the clips asked for stay in memory; the browser's cache (the files are immutable) brings
 * back one asked for again.
 */
import { useEffect, useReducer } from "react";

type Entry = {
  url: string;
  /** Bytes received so far, and the file's size when the host says it. */
  got: number;
  size: number;
  /** The whole clip, ready to play from memory. */
  blob?: string;
  failed?: boolean;
  done: Promise<void>;
  stop: AbortController;
  listeners: Set<() => void>;
};

const files = new Map<string, Entry>();

function fetchWhole(url: string): Entry {
  const known = files.get(url);
  if (known) return known;
  const entry: Entry = { url, got: 0, size: 0, done: Promise.resolve(), stop: new AbortController(), listeners: new Set() };
  const tell = () => { for (const listener of entry.listeners) listener(); };
  entry.done = (async () => {
    try {
      const response = await fetch(url, { signal: entry.stop.signal });
      if (!response.ok || !response.body) throw new Error(`${response.status}`);
      entry.size = Number(response.headers.get("content-length")) || 0;
      const reader = response.body.getReader();
      const parts: Uint8Array[] = [];
      let told = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        entry.got += value.length;
        // The loading bar moves about ten times a second, not on every network packet.
        if (performance.now() - told > 100) { told = performance.now(); tell(); }
      }
      entry.blob = URL.createObjectURL(new Blob(parts as BlobPart[], { type: response.headers.get("content-type") ?? "video/mp4" }));
    } catch {
      // Stopped because it is no longer wanted, or the host failed: the clip then streams as before.
      if (entry.stop.signal.aborted) return;
      entry.failed = true;
    }
    tell();
  })();
  files.set(url, entry);
  return entry;
}

/** Frees every clip but these: stops their downloads and lets go of their memory. */
function keepOnly(wanted: readonly string[]) {
  for (const [url, entry] of files) {
    if (wanted.includes(url)) continue;
    entry.stop.abort();
    if (entry.blob) URL.revokeObjectURL(entry.blob);
    files.delete(url);
  }
}

export type WholeClip = {
  /** What the video plays: the clip from memory once it is whole; the clip's own address if it could not be fetched. */
  src: string | undefined;
  /** How much of the clip has arrived, 0 to 1. */
  loaded: number;
};

/** The clip at `url`, whole and from memory, with the clips in `ahead` fetched after it. */
export function useWholeClip(url: string | undefined, ahead: readonly string[]): WholeClip {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const aheadKey = ahead.join("\n");
  useEffect(() => {
    if (!url) return;
    const nearby = aheadKey ? aheadKey.split("\n").filter((u) => u !== url) : [];
    keepOnly([url, ...nearby]);
    const entry = fetchWhole(url);
    entry.listeners.add(redraw);
    redraw();
    let gone = false;
    // The clips around it come one at a time, after it, so they never slow it down.
    void entry.done.then(async () => {
      for (const next of nearby) {
        if (gone) return;
        await fetchWhole(next).done;
      }
    });
    return () => { gone = true; entry.listeners.delete(redraw); };
  }, [url, aheadKey]);
  const entry = url ? files.get(url) : undefined;
  return {
    src: entry?.blob ?? (entry?.failed ? url : undefined),
    loaded: entry?.blob ? 1 : entry?.size ? entry.got / entry.size : 0,
  };
}
