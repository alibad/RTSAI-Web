/**
 * The Story & Research workspace's files (story/README.md): plain markdown with flat front matter, one faction dossier
 * per file, one campaign arc per file, and the story bible. This module only parses text, so it runs in the browser,
 * in the sync script and in the local save API alike. It never throws on a bad file: what it can't read is reported in
 * `problems` and the rest is kept.
 */

export type StoryStatus = "original" | "catalog" | "proposed" | "cut";
export const STORY_STATUSES: StoryStatus[] = ["original", "catalog", "proposed", "cut"];
export type ArcStatus = "idea" | "draft" | "ready" | "in-game";
export const ARC_STATUSES: ArcStatus[] = ["idea", "draft", "ready", "in-game"];

/** The six sections a dossier is scored on, in the order they are shown. */
export const CORE_SECTIONS = [
  { key: "snapshot", title: "Real-world snapshot", match: /^(real[- ]world )?snapshot|^real world|^today/i },
  { key: "doctrine", title: "Doctrine", match: /^doctrine/i },
  { key: "weapons", title: "Signature weapons", match: /^signature weapons|^weapons/i },
  { key: "hooks", title: "Story hooks", match: /^story hooks|^hooks/i },
  { key: "sources", title: "Sources", match: /^sources|^references/i },
  { key: "questions", title: "Open questions", match: /^open questions|^questions/i },
] as const;
export type CoreKey = (typeof CORE_SECTIONS)[number]["key"];

export type Section = { heading: string; key: CoreKey | null; body: string };

/**
 * "The bar" (faction audit, 6 Dec 2026): what a faction needs before it feels as alive as RA2's own countries. A
 * dossier's "## The bar" section ticks these as a markdown checklist (`- [x] Fantasy pillar: ...`).
 */
export const BAR = [
  "Fantasy pillar", "Damage superweapon", "Hero units with a voice", "Distinct art", "Voice pack",
  "Own sound palette", "An enemy and a grudge", "Story with conviction", "Research dossier",
] as const;
export type BarItem = { label: string; done: boolean; note: string };
export type Item = { name: string; text: string };
export type Source = { title: string; url: string | null; detail: string };

export type Dossier = {
  id: string; name: string; status: StoryStatus; side: string | null;
  /** The doctrine family (catalog families: sky, steel, swarm, directorate), when it has one. */
  family: string | null;
  catalog: string | null; studio: string | null; accent: string | null; researched: string | null;
  /** The opening paragraphs, before the first section. */
  lead: string;
  sections: Section[];
  weapons: Item[]; hooks: string[]; sources: Source[]; questions: string[];
  /** The bar's checklist, when the dossier has one. */
  bar: BarItem[];
  /** Core sections that have text, and those still empty. */
  have: CoreKey[]; missing: CoreKey[];
  problems: string[];
  raw: string;
};

export type Chapter = Item;
export type Act = { title: string; summary: string; chapters: Chapter[] };
export type Arc = {
  id: string; title: string; factions: string[]; status: ArcStatus; mode: string | null;
  logline: string; acts: Act[]; problems: string[]; raw: string;
};

export type Bible = { lead: string; sections: Section[]; raw: string };
/** A story document kept in another repository, shown read-only (the campaign's own bible in RTSAI-Mod). */
export type Linked = { id: string; title: string; path: string; bible: Bible };

/** What story/ holds, as text: the bundled snapshot and the local API both carry this, and the page parses it. */
export type StoryFiles = {
  schema: 2;
  bible: string | null;
  /** Longer research and design notes (story/notes/<id>.md), shown beside the bible. */
  notes: { id: string; raw: string }[];
  dossiers: { id: string; raw: string }[];
  arcs: { id: string; raw: string }[];
  /** Story documents from another public repository, read-only. */
  linked: { id: string; title: string; path: string; raw: string }[];
  /** Files that could not be read at all. */
  problems: { file: string; problem: string }[];
};

export type Note = { id: string; title: string; bible: Bible; raw: string };

export type StoryData = {
  bible: Bible | null;
  notes: Note[];
  linked: Linked[];
  dossiers: Dossier[];
  arcs: Arc[];
  problems: StoryFiles["problems"];
};

/** A note's title: its front matter title, else its first `# ` heading, else its id. */
export function noteTitle(text: string, id: string) {
  const { meta, body } = frontMatter(text);
  return meta.title || meta.name || /^#\s+(.+)$/m.exec(body)?.[1]?.trim() || id;
}

export function parseStory(files: StoryFiles): StoryData {
  return {
    bible: files.bible === null ? null : parseBible(files.bible),
    notes: files.notes.map(n => ({ id: n.id, title: noteTitle(n.raw, n.id), bible: parseBible(n.raw), raw: n.raw })),
    linked: files.linked.map(l => ({ id: l.id, title: l.title, path: l.path, bible: parseBible(l.raw) })),
    dossiers: files.dossiers.map(d => parseDossier(d.raw, d.id)),
    arcs: files.arcs.map(a => parseArc(a.raw, a.id)),
    problems: files.problems,
  };
}

export const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const clean = (s: string) => s.replace(/\r\n?/g, "\n");

/** Flat `key: value` front matter between `---` lines. Quotes around a value are dropped, `#` comments ignored. */
export function frontMatter(text: string): { meta: Record<string, string>; body: string; problems: string[] } {
  const src = clean(text);
  const problems: string[] = [];
  const m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(src);
  if (!m) return { meta: {}, body: src, problems: ["No front matter (--- lines at the top)."] };
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!kv) { problems.push(`Front matter line not understood: "${line.trim()}"`); continue; }
    const raw = kv[2].trim();
    const quoted = /^"([^"]*)"|^'([^']*)'/.exec(raw);
    meta[kv[1].toLowerCase()] = (quoted ? quoted[1] ?? quoted[2] : raw.replace(/\s+#.*$/, "")).trim();
  }
  return { meta, body: src.slice(m[0].length), problems };
}

/** The body split on `##` headings. A leading `# Title` line is dropped from the lead. */
export function splitSections(body: string): { lead: string; sections: Section[] } {
  const lines = clean(body).split("\n");
  const sections: Section[] = [];
  const lead: string[] = [];
  let current: { heading: string; lines: string[] } | null = null;
  let fence = false;
  for (const line of lines) {
    if (/^\s*```/.test(line)) fence = !fence;
    const h = !fence && /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (h && !line.startsWith("###")) {
      if (current) sections.push(section(current.heading, current.lines));
      current = { heading: h[1], lines: [] };
    } else if (current) current.lines.push(line);
    else if (!/^#\s/.test(line)) lead.push(line);
  }
  if (current) sections.push(section(current.heading, current.lines));
  return { lead: lead.join("\n").trim(), sections };
}

function section(heading: string, lines: string[]): Section {
  const key = CORE_SECTIONS.find(c => c.match.test(heading.trim()))?.key ?? null;
  return { heading: heading.trim(), key, body: lines.join("\n").trim() };
}

/** Top-level `- ` / `* ` / `1. ` items, with their wrapped continuation lines joined. */
export function listItems(body: string): string[] {
  const items: string[] = [];
  for (const line of clean(body).split("\n")) {
    const m = /^[-*+]\s+(.*)$|^\d+[.)]\s+(.*)$/.exec(line);
    if (m) items.push((m[1] ?? m[2]).trim());
    else if (items.length && /^\s{2,}\S/.test(line) && !/^\s+[-*+]\s/.test(line)) items[items.length - 1] += " " + line.trim();
  }
  return items.filter(Boolean);
}

/** `**Name**: text`, `**Name** - text`, `Name: text` or plain text. */
export function namedItem(item: string): Item {
  const bold = /^\*\*(.+?)\*\*\s*(?:[:—–-]\s*)?(.*)$/.exec(item);
  if (bold) return { name: bold[1].replace(/:$/, "").trim(), text: bold[2].trim() };
  const colon = /^([^:]{1,60}):\s+(.+)$/.exec(item);
  if (colon && !/https?$/.test(colon[1])) return { name: colon[1].trim(), text: colon[2].trim() };
  return { name: item.replace(/:\s*$/, "").trim(), text: "" };
}

/** `[Title](url): detail`, a bare URL, or plain text. */
export function sourceItem(item: string): Source {
  // A citation label first ("[S1] [Title](url): ...") is kept in front of the detail.
  const label = /^\[([A-Za-z]{0,3}\d+)\](?!\()\s*:?\s*/.exec(item);
  if (label) {
    const rest = sourceItem(item.slice(label[0].length));
    return { ...rest, title: `[${label[1]}] ${rest.title}` };
  }
  const link = /^\[([^\]]+)\]\(([^)\s]+)\)\s*[:,—–-]?\s*(.*)$/.exec(item);
  if (link) return { title: link[1].trim(), url: safeUrl(link[2]), detail: link[3].trim() };
  const bare = /(https?:\/\/[^\s)]+)/.exec(item);
  if (bare) {
    const rest = item.replace(bare[1], "").replace(/^[\s:,—–-]+|[\s:,—–-]+$/g, "");
    return { title: rest || bare[1], url: safeUrl(bare[1]), detail: "" };
  }
  return { title: item, url: null, detail: "" };
}

/** Only http(s) links are kept: a dossier is never a way to put a script link on the owner's page. */
export function safeUrl(url: string): string | null {
  try { const u = new URL(url); return u.protocol === "https:" || u.protocol === "http:" ? u.href : null; } catch { return null; }
}

const statusOf = (value: string | undefined, problems: string[]): StoryStatus => {
  const v = (value ?? "").toLowerCase();
  if ((STORY_STATUSES as string[]).includes(v)) return v as StoryStatus;
  if (v) problems.push(`Unknown status "${value}"; shown as proposed.`);
  return "proposed";
};

const orNull = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

export function parseDossier(text: string, fileId: string): Dossier {
  const { meta, body, problems } = frontMatter(text);
  const { lead, sections } = splitSections(body);
  const id = orNull(meta.id) ?? fileId;
  if (id !== fileId) problems.push(`Front matter id "${id}" differs from the file name "${fileId}"; the file name is used.`);
  const accent = orNull(meta.accent);
  if (accent && !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(accent)) problems.push(`Accent "${accent}" is not a #rgb or #rrggbb colour.`);
  const researched = orNull(meta.researched);
  if (researched && !/^\d{4}-\d{2}-\d{2}$/.test(researched)) problems.push(`Researched date "${researched}" is not YYYY-MM-DD.`);
  const body0 = (key: CoreKey) => sections.filter(s => s.key === key).map(s => s.body).join("\n");
  const have = CORE_SECTIONS.map(c => c.key).filter(k => hasText(body0(k)));
  return {
    id: fileId, name: orNull(meta.name) ?? fileId, status: statusOf(meta.status, problems), side: orNull(meta.side),
    family: orNull(meta.family)?.toLowerCase() ?? null,
    catalog: orNull(meta.catalog), studio: orNull(meta.studio),
    accent: accent && /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(accent) ? accent : null,
    researched, lead, sections,
    weapons: listItems(body0("weapons")).map(namedItem),
    hooks: listItems(body0("hooks")),
    sources: listItems(body0("sources")).map(sourceItem),
    questions: listItems(body0("questions")),
    bar: barOf(sections.filter(s => /^(the )?bar\b/i.test(s.heading)).map(s => s.body).join("\n")),
    have, missing: CORE_SECTIONS.map(c => c.key).filter(k => !have.includes(k)),
    problems, raw: clean(text),
  };
}

/** `- [x] Label: note` items. */
export function barOf(body: string): BarItem[] {
  return listItems(body).flatMap(item => {
    const m = /^\[( |x|X)\]\s*(.*)$/.exec(item);
    if (!m) return [];
    const { name, text } = namedItem(m[2]);
    return [{ label: name, done: m[1] !== " ", note: text }];
  });
}

/** Text beyond placeholders: an HTML comment or a lone "TODO"/"TBD" doesn't count. */
export function hasText(body: string) {
  const stripped = body.replace(/<!--[\s\S]*?-->/g, "").replace(/^[-*+]\s*$/gm, "").replace(/\b(TODO|TBD)\b[.:]?/gi, "").trim();
  return stripped.length > 0;
}

export function parseArc(text: string, fileId: string): Arc {
  const { meta, body, problems } = frontMatter(text);
  const { lead, sections } = splitSections(body);
  const status = (meta.status ?? "").toLowerCase();
  if (status && !(ARC_STATUSES as string[]).includes(status)) problems.push(`Unknown status "${meta.status}"; shown as idea.`);
  const acts = sections.map(s => {
    const lines = s.body.split("\n");
    const firstItem = lines.findIndex(l => /^([-*+]|\d+[.)])\s+/.test(l));
    const summary = (firstItem < 0 ? lines : lines.slice(0, firstItem)).join("\n").trim();
    return { title: s.heading, summary, chapters: firstItem < 0 ? [] : listItems(lines.slice(firstItem).join("\n")).map(namedItem) };
  });
  return {
    id: fileId, title: orNull(meta.title) ?? fileId,
    factions: (meta.factions ?? "").split(",").map(f => f.trim()).filter(Boolean),
    status: (ARC_STATUSES as string[]).includes(status) ? (status as ArcStatus) : "idea",
    mode: orNull(meta.mode), logline: lead, acts, problems, raw: clean(text),
  };
}

export function parseBible(text: string): Bible {
  const { body } = frontMatter(text);
  const { lead, sections } = splitSections(body);
  return { lead, sections, raw: clean(text) };
}

/** A new dossier's file, ready to fill in. */
export function dossierTemplate(f: { id: string; name: string; status: StoryStatus; side?: string | null; catalog?: string | null; studio?: string | null; accent?: string | null; lead?: string }) {
  const meta = [
    `id: ${f.id}`, `name: ${f.name}`, `status: ${f.status}`,
    f.side ? `side: ${f.side}` : null,
    f.catalog && f.catalog !== f.id ? `catalog: ${f.catalog}` : null,
    f.studio && f.studio !== f.id ? `studio: ${f.studio}` : null,
    f.accent ? `accent: "${f.accent}"` : null,
    "researched:",
  ].filter(Boolean).join("\n");
  return `---\n${meta}\n---\n\n${f.lead?.trim() || "One paragraph: who they are in this world and why a player would want to play them."}\n\n` +
    CORE_SECTIONS.flatMap(c => c.key === "sources" ? ["## Gameplay translation\n\n", `## ${c.title}\n\n`] : [`## ${c.title}\n\n`]).join("") +
    (f.status === "original" ? "" : `## The bar\n\n${BAR.map(b => `- [ ] ${b}:`).join("\n")}\n`);
}

export function arcTemplate(id: string, title: string) {
  return `---\nid: ${id}\ntitle: ${title}\nfactions:\nstatus: idea\nmode: ra2\n---\n\nThe logline: one paragraph.\n\n## Act 1: \n\nWhat this act is about.\n\n- **Chapter**: what happens.\n`;
}

/** Turns a name into a file id: "North Korea" -> "north-korea". */
export function slug(name: string) {
  return name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

/**
 * Puts `incoming`'s `##` sections into `base`: a section with the same heading is replaced, a new one is added at the
 * end. Front matter and lead come from `base`, unless `base` is empty. Used to import partial files, such as an audit's
 * "## Audit" section, into an existing dossier.
 */
export function mergeSections(base: string, incoming: string): string {
  if (!base.trim()) return clean(incoming);
  const b = frontMatter(base);
  const fm = /^---\n[\s\S]*?\n---[ \t]*\n?/.exec(clean(base))?.[0] ?? "";
  const into = splitSections(b.body);
  const from = splitSections(frontMatter(incoming).body);
  const sections = [...into.sections];
  for (const s of from.sections) {
    const i = sections.findIndex(x => x.heading.toLowerCase() === s.heading.toLowerCase());
    if (i >= 0) sections[i] = s; else sections.push(s);
  }
  const lead = into.lead || from.lead;
  return `${fm}${fm ? "\n" : ""}${lead ? lead + "\n\n" : ""}${sections.map(s => `## ${s.heading}\n\n${s.body ? s.body + "\n\n" : ""}`).join("")}`.replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

/** Replaces a whole dossier with a new full one, keeping any section only the old file has (an audit, notes). */
export function replaceKeeping(old: string, next: string): string {
  if (!old.trim()) return clean(next);
  // Keys only the old file has (the Faction Studio's id, say) are kept too.
  const oldMeta = frontMatter(old).meta; const nextMeta = frontMatter(next).meta;
  const extra = Object.entries(oldMeta).filter(([k, v]) => v && !(k in nextMeta)).map(([k, v]) => `${k}: ${/^#/.test(v) ? `"${v}"` : v}`);
  if (extra.length && Object.keys(nextMeta).length) next = clean(next).replace(/^(---\n[\s\S]*?)\n---/, `$1\n${extra.join("\n")}\n---`);
  const oldSections = splitSections(frontMatter(old).body).sections;
  const nextHeadings = new Set(splitSections(frontMatter(next).body).sections.map(s => s.heading.toLowerCase()));
  const kept = oldSections.filter(s => !nextHeadings.has(s.heading.toLowerCase()) && hasText(s.body));
  return kept.length ? clean(next).trimEnd() + "\n\n" + kept.map(s => `## ${s.heading}\n\n${s.body}\n`).join("\n") : clean(next);
}
