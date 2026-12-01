import type { ReactNode } from "react";

// ---------------------------------------------------------------------------
// Lesson content rendering (plain-text materi from DB).
//
// Content in `academy_lessons.content` is plain text: un-marked heading lines,
// blank-line separated paragraphs, `- `/`* `/`• ` bullets, `1. `/`1) ` numbering,
// `X | Y` tables, Arabic (incl. harakat), bare URLs, and some internal editorial
// notes. We render it as readable sections WITHOUT changing the database text:
// original line breaks, bullets, numbering and order are preserved; internal
// editorial instructions (e.g. "JANGAN mengubah materi...") are not shown.
// ---------------------------------------------------------------------------

type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[]; start: number };

interface ContentSection {
  heading: string | null;
  blocks: ContentBlock[];
}

// ---------------------------------------------------------------------------
// Arabic detection (keep shaping intact: never split inside an Arabic token)
// ---------------------------------------------------------------------------

function isArabicChar(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  return (
    (code >= 0x0600 && code <= 0x06ff) || // Arabic + harakat + Arabic-Indic digits
    (code >= 0x0750 && code <= 0x077f) || // Arabic Supplement
    (code >= 0x08a0 && code <= 0x08ff) || // Arabic Extended-A
    (code >= 0xfb50 && code <= 0xfdff) || // Arabic Presentation Forms-A
    (code >= 0xfe70 && code <= 0xfeff) // Arabic Presentation Forms-B
  );
}

function containsArabic(text: string): boolean {
  for (const ch of text) {
    if (isArabicChar(ch)) return true;
  }
  return false;
}

const LATIN_LETTER = /[a-zA-Z]/;

/** True when a line is essentially only Arabic (no Latin/digits/`|`/URL). */
function isArabicOnlyLine(line: string): boolean {
  const t = line.trim();
  if (t.length === 0) return false;
  if (!containsArabic(t)) return false;
  if (t.includes("|") || /https?:\/\//i.test(t)) return false;
  for (const ch of t) {
    if (LATIN_LETTER.test(ch)) return false;
    // ASCII digits outside Arabic blocks
    if (ch >= "0" && ch <= "9") return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Inline rendering: clickable URLs + Arabic runs + `Jawaban:` emphasis
// ---------------------------------------------------------------------------

type InlinePart =
  | { kind: "text"; value: string }
  | { kind: "arabic"; value: string }
  | { kind: "url"; value: string; label: string };

const URL_START = /https?:\/\//i;
const TRAILING_URL_PUNCT = /[.,;:!?)\]}'"»]+$/;

function tokenizeInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let buffer = "";
  let i = 0;
  const len = text.length;

  const flushText = () => {
    if (buffer.length > 0) {
      parts.push({ kind: "text", value: buffer });
      buffer = "";
    }
  };

  while (i < len) {
    const ch = text[i];

    // Arabic run (keep tokens + intra-word spacing/harakat together).
    if (isArabicChar(ch)) {
      flushText();
      let run = ch;
      i += ch.length;
      while (i < len) {
        if (isArabicChar(text[i])) {
          run += text[i];
          i += text[i].length;
        } else if (text[i] === " " && i + 1 < len && isArabicChar(text[i + 1])) {
          // space between two Arabic tokens stays inside the run
          run += " ";
          i += 1;
        } else {
          break;
        }
      }
      parts.push({ kind: "arabic", value: run });
      continue;
    }

    // URL run
    if (URL_START.test(text.slice(i, i + 8))) {
      flushText();
      let url = "";
      while (i < len && !/\s/.test(text[i]) && text[i] !== "<" && text[i] !== '"') {
        url += text[i];
        i += 1;
      }
      let trailing = "";
      const trailMatch = url.match(TRAILING_URL_PUNCT);
      if (trailMatch) {
        trailing = trailMatch[0];
        url = url.slice(0, url.length - trailing.length);
      }
      if (url.length > 0) {
        parts.push({ kind: "url", value: url, label: url });
      }
      if (trailing.length > 0) {
        buffer += trailing;
      }
      continue;
    }

    buffer += ch;
    i += 1;
  }

  flushText();
  return parts;
}

const LINK_CLASS =
  "font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 break-words";

const ARABIC_CLASS = "font-serif text-[1.15em] leading-loose";
const ARABIC_LINE_CLASS =
  "font-serif text-lg leading-loose sm:text-xl text-foreground";

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = tokenizeInline(text);
  const nodes: ReactNode[] = [];

  for (let idx = 0; idx < parts.length; idx += 1) {
    const part = parts[idx];
    const key = `${keyPrefix}-${idx}`;
    if (part.kind === "arabic") {
      nodes.push(
        <span key={key} lang="ar" dir="rtl" className={ARABIC_CLASS}>
          {part.value}
        </span>
      );
    } else if (part.kind === "url") {
      nodes.push(
        <a
          key={key}
          href={part.value}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          {part.label}
        </a>
      );
    } else {
      nodes.push(<span key={key}>{part.value}</span>);
    }
  }

  return nodes;
}

/** Render inline text, emphasizing a leading `Jawaban:` keyword. */
function renderLine(text: string, keyPrefix: string): ReactNode[] {
  const match = /^(Jawaban\s*:\s*)/.exec(text);
  if (match) {
    return [
      <span key={`${keyPrefix}-jawaban`} className="font-medium">
        Jawaban:
      </span>,
      <span key={`${keyPrefix}-rest`}>{" "}</span>,
      ...renderInline(text.slice(match[1].length), `${keyPrefix}-body`),
    ];
  }
  return renderInline(text, keyPrefix);
}

/** Public: render inline text (used for sources too). */
export function InlineText({ text, className }: { text: string; className?: string }) {
  return <span className={className}>{renderInline(text, "src")}</span>;
}

// ---------------------------------------------------------------------------
// Editorial-note filtering (never shown as materi; DB is not modified)
// ---------------------------------------------------------------------------

const EDITORIAL_VERBS = [
  "mengubah",
  "mengubah-ubah",
  "menambahkan",
  "memasukkan",
  "menampilkan",
  "menyebutkan",
  "menyebut",
  "mengklaim",
  "menyatakan",
  "menggunakan",
  "memakai",
  "mengutip",
  "mengarang",
  "membuat",
  "memodifikasi",
  "menghapus",
  "menyimpan",
  "mengisi",
];

// Sentence beginning with an imperative editorial instruction, e.g.
// "JANGAN mengubah materi...", "Jangan menambahkan klaim ... pada lesson ini."
const EDITORIAL_SENTENCE = new RegExp(
  `(^|(?<=[.!?;:\\n]))[ \\t]*(?:JANGAN|Jangan|jangan)\\s+(?:${EDITORIAL_VERBS.join(
    "|"
  )})\\b[^.!?\\n]*(?:[.!?]|$)`,
  "gm"
);

function stripEditorialNotes(text: string): string {
  return text.replace(EDITORIAL_SENTENCE, "$1");
}

// ---------------------------------------------------------------------------
// Plain-text -> sections + blocks (preserve breaks/bullets/numbering/order)
// ---------------------------------------------------------------------------

function isListLine(line: string): boolean {
  const t = line.trim();
  return /^[-*•]\s+/.test(t) || /^\d+[.)]\s+/.test(t);
}

function isUrlLine(line: string): boolean {
  return /^https?:\/\//i.test(line.trim());
}

function isHeadingLine(line: string): boolean {
  const t = line.trim();
  if (t.length === 0 || t.length > 72) return false;
  if (t.includes("|")) return false; // `X | Y` tables
  if (isListLine(t)) return false;
  if (isUrlLine(t)) return false;
  // no terminal punctuation (incl. `:`) and no sentence-ending inside
  if (/[.!?,;:]$/.test(t)) return false;
  if (/[.!?;]/.test(t)) return false;
  // must start with a letter (Latin or Arabic)
  if (!/^[\p{L}]/u.test(t)) return false;
  const words = t.split(/\s+/);
  if (words.length > 9) return false;
  return true;
}

const BULLET_RE = /^[-*•]\s+(.*)$/;
const NUMBERED_RE = /^(\d+)[.)]\s+(.*)$/;

function tidy(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/^[ \t]*-[ \t]*$/gm, "") // emptied bullets
    .replace(/^[ \t]*\d+[.)][ \t]*$/gm, "") // emptied numbering
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\s*;\s*$/gm, ".") // dangling `;` after removal
    .trim();
}

function parseContent(raw: string): ContentSection[] {
  const cleaned = tidy(stripEditorialNotes(raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n")));
  if (cleaned.length === 0) return [];

  const chunks = cleaned
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  const sections: ContentSection[] = [];
  let current: ContentSection = { heading: null, blocks: [] };
  sections.push(current);

  const pushBlock = (block: ContentBlock) => current.blocks.push(block);

  const startSection = (heading: string) => {
    // drop an empty leading section
    if (current.heading === null && current.blocks.length === 0 && sections.length === 1) {
      sections.pop();
    }
    current = { heading, blocks: [] };
    sections.push(current);
  };

  for (const chunk of chunks) {
    const lines = chunk.split("\n");

    // A chunk whose first line is a heading starts a new section.
    let contentLines = lines;
    if (isHeadingLine(lines[0])) {
      startSection(lines[0].trim());
      contentLines = lines.slice(1);
    } else if (lines.length === 1) {
      // standalone non-heading paragraph
      pushBlock({ type: "paragraph", text: lines[0].trim() });
      continue;
    }

    // Walk lines in order, grouping contiguous list lines (order preserved).
    let para: string[] = [];
    let list: { ordered: boolean; items: string[]; start: number } | null = null;

    const flushPara = () => {
      if (para.length > 0) {
        const text = para.join("\n").trim();
        if (text.length > 0) pushBlock({ type: "paragraph", text });
        para = [];
      }
    };
    const flushList = () => {
      if (list) {
        pushBlock({ type: "list", ...list });
        list = null;
      }
    };

    for (const rawLine of contentLines) {
      const line = rawLine.replace(/\s+$/g, "");
      if (line.trim().length === 0) {
        flushPara();
        flushList();
        continue;
      }

      const bullet = BULLET_RE.exec(line.trim());
      const numbered = NUMBERED_RE.exec(line.trim());

      if (bullet) {
        flushPara();
        if (!list || list.ordered) {
          flushList();
          list = { ordered: false, items: [], start: 1 };
        }
        list.items.push(bullet[1].trim());
      } else if (numbered) {
        flushPara();
        if (!list || !list.ordered) {
          flushList();
          list = { ordered: true, items: [], start: Number.parseInt(numbered[1], 10) || 1 };
        }
        list.items.push(numbered[2].trim());
      } else {
        flushList();
        para.push(line.trim());
      }
    }

    flushPara();
    flushList();
  }

  // remove a single empty section if nothing was added
  return sections.filter(
    (s, i) => !(i === sections.length - 1 && s.heading === null && s.blocks.length === 0)
  );
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const PARAGRAPH_CLASS = "font-normal leading-relaxed text-foreground";
const NOTE_PARAGRAPH_CLASS = "font-normal leading-relaxed text-sm text-muted-foreground";
const LIST_CLASS = "space-y-1.5 pl-5 font-normal leading-relaxed text-foreground marker:text-muted-foreground";

function renderParagraph(text: string, key: string, note = false): ReactNode {
  // preserve original line breaks inside a paragraph
  const lines = text.split("\n");
  const multiArabic = lines.length === 1 && isArabicOnlyLine(text);

  if (multiArabic) {
    return (
      <p key={key} lang="ar" dir="rtl" className={ARABIC_LINE_CLASS}>
        {renderInline(text, key)}
      </p>
    );
  }

  return (
    <p key={key} className={`${note ? NOTE_PARAGRAPH_CLASS : PARAGRAPH_CLASS} whitespace-pre-line`}>
      {lines.map((line, idx) => (
        <span key={`${key}-l${idx}`}>
          {idx > 0 ? "\n" : null}
          {renderLine(line, `${key}-l${idx}`)}
        </span>
      ))}
    </p>
  );
}

function renderListItems(block: Extract<ContentBlock, { type: "list" }>, key: string): ReactNode {
  return block.items.map((item, idx) => {
    const arabicOnly = isArabicOnlyLine(item);
    return (
      <li
        key={`${key}-i${idx}`}
        className={arabicOnly ? ARABIC_LINE_CLASS : undefined}
        lang={arabicOnly ? "ar" : undefined}
        dir={arabicOnly ? "rtl" : undefined}
      >
        {renderLine(item, `${key}-i${idx}`)}
      </li>
    );
  });
}

function renderBlock(block: ContentBlock, key: string, note = false): ReactNode {
  if (block.type === "list") {
    if (block.ordered) {
      return (
        <ol key={key} className={`list-decimal ${LIST_CLASS}`} start={block.start}>
          {renderListItems(block, key)}
        </ol>
      );
    }
    return (
      <ul key={key} className={`list-disc ${LIST_CLASS}`}>
        {renderListItems(block, key)}
      </ul>
    );
  }
  return renderParagraph(block.text, key, note);
}

export function LessonContent({ content }: { content: string }) {
  const sections = parseContent(content ?? "");

  if (sections.length === 0) {
    return <p className="text-sm text-muted-foreground">Materi kosong.</p>;
  }

  return (
    <div className="space-y-8">
      {sections.map((section, sIdx) => (
        <section key={`s${sIdx}`} className="space-y-3">
          {section.heading ? (
            <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground sm:text-lg">
              {renderLine(section.heading, `h${sIdx}`)}
            </h3>
          ) : null}
          {section.blocks.map((block, bIdx) =>
            renderBlock(
              block,
              `s${sIdx}-b${bIdx}`,
              Boolean(section.heading && /^catatan/i.test(section.heading))
            )
          )}
        </section>
      ))}
    </div>
  );
}

export default LessonContent;
