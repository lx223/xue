// Splits a passage into selectable units for highlight-text. Shared by the widget (what's tappable) and the
// pack checks (answers are unit indices as strings: "0", "3", …).

export type TextUnit = "word" | "sentence" | "segment";

export interface TextPiece {
  text: string;
  unit?: number; // index of the selectable unit; undefined = plain text (spaces, punctuation)
}

export interface MarkedPart {
  text: string;
  tone?: "a" | "b";
}

/** "un[happy]" → un, happy (tone a). "<The dog> ran" → The dog (tone b), ran. One list of parts per line ("/"). */
export function markedLines(text: string): MarkedPart[][] {
  return text.split(/\s*\/\s*/).map((line) =>
    [...line.matchAll(/\[([^\]]*)\]|<([^>]*)>|[^[<]+/g)].map((m): MarkedPart =>
      m[1] !== undefined ? { text: m[1], tone: "a" } : m[2] !== undefined ? { text: m[2], tone: "b" } : { text: m[0] },
    ),
  );
}

const LEAD = /^[“"‘'(\[]+/;
const TRAIL = /[.,!?;:”"’')\]…]+$/;

/**
 * - word: each word is a unit (apostrophes and hyphens stay inside: "don't", "well-known"); with `punctuation`,
 *   each punctuation mark is a unit too (for "tap the comma").
 * - sentence: each sentence (ending . ! ?) is a unit.
 * - segment: the author splits with "|" ("When it rained, | we stayed in.") — clauses, phrases.
 */
export function splitText(text: string, unit: TextUnit = "word", punctuation = false): { pieces: TextPiece[]; units: string[] } {
  const pieces: TextPiece[] = [];
  const units: string[] = [];
  const add = (t: string, selectable: boolean) => {
    if (!t) return;
    if (selectable) {
      pieces.push({ text: t, unit: units.length });
      units.push(t);
    } else pieces.push({ text: t });
  };
  if (unit === "segment") {
    text.split("|").forEach((seg, i) => {
      const m = /^(\s*)(.*?)(\s*)$/s.exec(seg)!;
      if (i > 0 && !m[1]) add(" ", false);
      add(m[1], false);
      add(m[2], true);
      add(m[3], false);
    });
    return { pieces, units };
  }
  if (unit === "sentence") {
    let at = 0;
    for (const m of text.matchAll(/\S[^.!?]*(?:[.!?]+["”’')]*|$)/g)) {
      add(text.slice(at, m.index), false);
      add(m[0].trimEnd(), true);
      add(m[0].slice(m[0].trimEnd().length), false);
      at = m.index! + m[0].length;
    }
    add(text.slice(at), false);
    return { pieces, units };
  }
  for (const part of text.split(/(\s+)/)) {
    if (!part) continue;
    if (/^\s+$/.test(part)) {
      add(part, false);
      continue;
    }
    const lead = LEAD.exec(part)?.[0] ?? "";
    const rest = part.slice(lead.length);
    const trail = TRAIL.exec(rest)?.[0] ?? "";
    const word = rest.slice(0, rest.length - trail.length);
    for (const ch of lead) add(ch, punctuation);
    add(word, true);
    for (const ch of trail) add(ch, punctuation);
  }
  return { pieces, units };
}
