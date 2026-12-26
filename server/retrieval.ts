import type { EvidenceChunk } from "../src/types/research";

/**
 * Lightweight lexical retrieval (BM25-style scoring) for source-grounded chat.
 *
 * The Copilot receives the selected company's evidence chunks, retrieves the
 * most relevant few for each question, and sends only those chunks to Gemini.
 * This keeps prompts small and focused and avoids mixing unrelated companies.
 */

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "but", "by", "can", "could", "did", "do", "does",
  "for", "from", "had", "has", "have", "he", "her", "his", "how", "i", "if", "in", "into", "is", "it",
  "its", "me", "my", "of", "on", "or", "our", "she", "should", "so", "some", "such", "than", "that",
  "the", "their", "them", "then", "there", "these", "they", "this", "those", "to", "was", "we", "were",
  "what", "when", "where", "which", "who", "whom", "why", "will", "with", "would", "you", "your",
  "about", "company", "please", "tell", "explain", "much", "many", "any", "all", "also", "over",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u20b9.%\-\s]/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export interface RetrievedChunk {
  chunk: EvidenceChunk;
  score: number;
}

/** Retrieve the most relevant evidence chunks for a question. */
export function retrieveChunks(chunks: EvidenceChunk[], question: string, topK = 6): RetrievedChunk[] {
  if (chunks.length === 0) return [];
  const queryTokens = Array.from(new Set(tokenize(question)));
  if (queryTokens.length === 0) return [];

  const docs = chunks.map((chunk) => {
    const titleTokens = tokenize(`${chunk.section} ${chunk.title}`);
    const bodyTokens = tokenize(chunk.text);
    const tf = new Map<string, number>();
    for (const token of bodyTokens) tf.set(token, (tf.get(token) ?? 0) + 1);
    const titleSet = new Set(titleTokens);
    return { chunk, tf, titleSet, length: bodyTokens.length };
  });

  const docCount = docs.length;
  const avgLength = docs.reduce((sum, doc) => sum + doc.length, 0) / docCount || 1;

  const documentFrequency = new Map<string, number>();
  for (const token of queryTokens) {
    let count = 0;
    for (const doc of docs) {
      if (doc.tf.has(token) || doc.titleSet.has(token)) count += 1;
    }
    documentFrequency.set(token, count);
  }

  const k1 = 1.4;
  const b = 0.7;
  const scored: RetrievedChunk[] = [];

  for (const doc of docs) {
    let score = 0;
    for (const token of queryTokens) {
      const freq = doc.tf.get(token) ?? 0;
      const inTitle = doc.titleSet.has(token);
      if (freq === 0 && !inTitle) continue;
      const df = documentFrequency.get(token) ?? 0;
      const idf = Math.log(1 + (docCount - df + 0.5) / (df + 0.5));
      const norm = freq * (k1 + 1) / (freq + k1 * (1 - b + b * (doc.length / avgLength)));
      const titleBoost = inTitle ? 1.6 : 1;
      score += idf * (norm + (inTitle ? 0.4 : 0)) * titleBoost;
    }
    // Small boost when the exact question phrase appears in the chunk.
    const normalizedQuestion = question.toLowerCase().replace(/\s+/g, " ").trim();
    if (normalizedQuestion.length > 12) {
      const haystack = `${doc.chunk.title} ${doc.chunk.text}`.toLowerCase().replace(/\s+/g, " ");
      if (haystack.includes(normalizedQuestion)) score *= 1.25;
    }
    if (score > 0) scored.push({ chunk: doc.chunk, score });
  }

  scored.sort((a, b2) => b2.score - a.score);
  return scored.slice(0, topK);
}

/** Split long text into overlapping chunks for retrieval. */
export function chunkText(text: string, options: { maxChars?: number; overlap?: number } = {}): string[] {
  const maxChars = options.maxChars ?? 1000;
  const overlap = options.overlap ?? 150;
  const clean = text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  const paragraphs = clean.split(/\n{2,}/);
  let current = "";

  const pushCurrent = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };

  for (const paragraph of paragraphs) {
    const piece = paragraph.trim();
    if (!piece) continue;
    if (piece.length > maxChars) {
      pushCurrent();
      let start = 0;
      while (start < piece.length) {
        const end = Math.min(piece.length, start + maxChars);
        chunks.push(piece.slice(start, end).trim());
        if (end >= piece.length) break;
        start = Math.max(start + 1, end - overlap);
      }
      continue;
    }
    if ((current + "\n\n" + piece).trim().length > maxChars) {
      pushCurrent();
      current = piece;
    } else {
      current = current ? `${current}\n\n${piece}` : piece;
    }
  }
  pushCurrent();
  return chunks.filter((chunk) => chunk.length > 0);
}
