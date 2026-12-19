/**
 * Splits a longer conversational reply into shorter, bite-sized expression bubbles
 * so learners can listen to or save one specific phrase instead of an entire paragraph.
 */
export function splitIntoExpressions(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];

  // Respect explicit paragraph/line breaks first
  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const rawChunks: string[] = [];

  for (const para of paragraphs) {
    // Split after sentence-ending punctuation (. ! ? …) followed by whitespace,
    // while keeping trailing closing quotes/parens attached to the sentence.
    const sentences = para
      .split(/(?<=[.!?…]["”’)]?)\s+(?=[A-ZÀ-ÖØ-Þ"“'(a-zà-öø-ÿ])/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      // Avoid splitting abbreviations like "Sr.", "Dr.", "p.ex."
      if (
        rawChunks.length > 0 &&
        /(?:\b(?:Sr|Sra|Dr|Dra|Prof|Obs|ex|etc)\.)\s*$/i.test(rawChunks[rawChunks.length - 1])
      ) {
        rawChunks[rawChunks.length - 1] += " " + sentence;
        continue;
      }

      // Keep standalone parenthetical English glosses attached to the preceding PT-BR sentence
      if (
        rawChunks.length > 0 &&
        (/^\([^)]+\)[.!?]?$/.test(sentence) || /^[—–-]\s+/.test(sentence))
      ) {
        rawChunks[rawChunks.length - 1] += " " + sentence;
        continue;
      }

      rawChunks.push(sentence);
    }
  }

  // Merge ultra-short interjections (e.g., "Oi!") into the following short line so bubbles feel natural
  const merged: string[] = [];
  for (let i = 0; i < rawChunks.length; i++) {
    const current = rawChunks[i];
    const next = rawChunks[i + 1];
    if (
      current.length <= 16 &&
      !current.includes("?") &&
      next &&
      next.length <= 110
    ) {
      merged.push(`${current} ${next}`);
      i++;
    } else {
      merged.push(current);
    }
  }

  return merged.length > 0 ? merged : [cleaned];
}
