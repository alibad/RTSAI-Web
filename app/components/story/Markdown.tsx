/**
 * The small markdown the story files use (story/README.md): paragraphs, ### headings, lists with checkboxes, quotes,
 * fenced code, bold, italic, code and http(s) links. Built as React elements, never as HTML strings, so a file can't
 * put markup or scripts on the owner's page.
 */
import { Fragment, type ReactNode } from "react";
import { safeUrl } from "../../../lib/story/parse";

export function inline(text: string, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s)<]+))/g;
  let last = 0; let m: RegExpExecArray | null; let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[2] !== undefined) out.push(<strong key={k}>{inline(m[2], k)}</strong>);
    else if (m[3] !== undefined || m[4] !== undefined) out.push(<em key={k}>{inline(m[3] ?? m[4], k)}</em>);
    else if (m[5] !== undefined) out.push(<code key={k}>{m[5]}</code>);
    else if (m[6] !== undefined) {
      const url = safeUrl(m[7]);
      out.push(url ? <a key={k} href={url} target="_blank" rel="noreferrer noopener">{inline(m[6], k)}</a> : <Fragment key={k}>{m[6]}</Fragment>);
    } else if (m[8] !== undefined) {
      const url = safeUrl(m[8]);
      out.push(url ? <a key={k} href={url} target="_blank" rel="noreferrer noopener">{new URL(url).hostname.replace(/^www\./, "")}</a> : m[8]);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block =
  | { t: "p"; text: string } | { t: "h"; level: number; text: string } | { t: "quote"; text: string }
  | { t: "code"; text: string } | { t: "list"; ordered: boolean; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] };

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());

export function blocks(src: string): Block[] {
  const out: Block[] = [];
  const lines = src.replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, "").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (/^\s*```/.test(line)) {
      const body: string[] = []; i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++]);
      i++; out.push({ t: "code", text: body.join("\n") }); continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const head = cells(line); i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push({ t: "table", head, rows }); continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) { out.push({ t: "h", level: h[1].length, text: h[2].replace(/\s*#+\s*$/, "") }); i++; continue; }
    if (/^>\s?/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ""));
      out.push({ t: "quote", text: body.join(" ") }); continue;
    }
    const li = /^\s{0,3}([-*+]|\d+[.)])\s+/;
    if (li.test(line)) {
      const ordered = /^\s{0,3}\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && (li.test(lines[i]) || (items.length && /^\s{2,}\S/.test(lines[i])))) {
        if (li.test(lines[i])) items.push(lines[i].replace(li, "")); else items[items.length - 1] += " " + lines[i].trim();
        i++;
      }
      out.push({ t: "list", ordered, items }); continue;
    }
    const body: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|\s*```)/.test(lines[i]) && !li.test(lines[i])) body.push(lines[i++].trim());
    out.push({ t: "p", text: body.join(" ") });
  }
  return out;
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  if (!text.trim()) return null;
  return <div className={className ?? "st-md"}>{blocks(text).map((b, i) => {
    const k = `b${i}`;
    switch (b.t) {
      case "h": return b.level <= 2 ? <h3 key={k}>{inline(b.text, k)}</h3> : <h4 key={k}>{inline(b.text, k)}</h4>;
      case "quote": return <blockquote key={k}>{inline(b.text, k)}</blockquote>;
      case "code": return <pre key={k}><code>{b.text}</code></pre>;
      case "table": return <div key={k} className="st-table-wrap"><table className="st-table">
        <thead><tr>{b.head.map((c, j) => <th key={j} scope="col">{inline(c, `${k}h${j}`)}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, x) => <td key={x}>{inline(c, `${k}r${j}c${x}`)}</td>)}</tr>)}</tbody>
      </table></div>;
      case "list": {
        const items = b.items.map((item, j) => {
          const box = /^\[( |x|X)\]\s*(.*)$/.exec(item);
          return <li key={j} className={box ? `st-check ${box[1] !== " " ? "done" : ""}` : undefined}>
            {box && <span className="st-box" aria-label={box[1] !== " " ? "Done" : "Not yet"}>{box[1] !== " " ? "✓" : ""}</span>}
            {inline(box ? box[2] : item, `${k}-${j}`)}
          </li>;
        });
        return b.ordered ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>;
      }
      default: return <p key={k}>{inline(b.text, k)}</p>;
    }
  })}</div>;
}
