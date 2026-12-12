import type { Sentence } from "@/contracts";

const ABBREVIATIONS = new Set([
  "e.g.",
  "i.e.",
  "etc.",
  "vs.",
  "mr.",
  "mrs.",
  "ms.",
  "dr.",
  "prof.",
  "inc.",
  "ltd.",
  "no.",
  "approx.",
  "est.",
  "fig.",
]);

const CLOSING_PUNCT = /["'”’)\]]/;

function trimSpan(text: string, start: number, end: number): Sentence | null {
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  if (start >= end) return null;
  return { text: text.slice(start, end), start, end };
}

function isAbbreviationOrListPrefix(text: string, segStart: number, dotIndex: number): boolean {
  // Numbered list item like "1. Build a website" at the start of a segment.
  const prefix = text.slice(segStart, dotIndex + 1).trimStart();
  if (/^\d+\.$/.test(prefix)) return true;

  // Walk back to token start to check abbreviations like "e.g." or "Dr.".
  let tokenStart = dotIndex;
  while (tokenStart > segStart && !/\s/.test(text[tokenStart - 1])) {
    tokenStart--;
  }
  const token = text
    .slice(tokenStart, dotIndex + 1)
    .replace(/^[(\[{"'“‘]+/, "")
    .toLowerCase();
  return ABBREVIATIONS.has(token);
}

/** Stage 0. Sentences with character offsets into `text` (`text.slice(start, end) === sentence`). */
export function segment(text: string): Sentence[] {
  if (!text) return [];

  const sentences: Sentence[] = [];
  let segStart = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (ch === "\n" || ch === "\r") {
      const sentence = trimSpan(text, segStart, i);
      if (sentence) sentences.push(sentence);
      if (ch === "\r" && text[i + 1] === "\n") i++;
      segStart = i + 1;
      continue;
    }

    if (ch === "." || ch === "!" || ch === "?") {
      // Consume consecutive terminal punctuation (e.g. "...", "?!")
      let endPunct = i;
      while (
        endPunct + 1 < text.length &&
        (text[endPunct + 1] === "." || text[endPunct + 1] === "!" || text[endPunct + 1] === "?")
      ) {
        endPunct++;
      }

      // Consume optional closing quotes/brackets
      let endToken = endPunct;
      while (endToken + 1 < text.length && CLOSING_PUNCT.test(text[endToken + 1])) {
        endToken++;
      }

      const next = text[endToken + 1];
      const atBoundary = next === undefined || /\s/.test(next);
      const singleDot = ch === "." && endPunct === i;

      if (atBoundary && !(singleDot && isAbbreviationOrListPrefix(text, segStart, i))) {
        const sentence = trimSpan(text, segStart, endToken + 1);
        if (sentence) sentences.push(sentence);
        segStart = endToken + 1;
        i = endToken;
      } else {
        i = endPunct;
      }
    }
  }

  const tail = trimSpan(text, segStart, text.length);
  if (tail) sentences.push(tail);

  return sentences;
}
