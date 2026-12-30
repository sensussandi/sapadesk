export const DEFAULT_CHUNK_SIZE = 500;
export const DEFAULT_CHUNK_OVERLAP = 80;

/** Merapikan spasi berlebih tanpa menghilangkan pemisah baris yang berguna. */
export function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/**
 * Memecah teks menjadi potongan sekitar `chunkSize` karakter dengan tumpang
 * tindih `overlap` karakter. Pemotongan diusahakan jatuh di batas kata.
 */
export function chunkText(
  text: string,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
  overlap: number = DEFAULT_CHUNK_OVERLAP,
): string[] {
  if (typeof text !== "string") return [];
  const normalized = normalizeWhitespace(text);
  if (!normalized) return [];

  const safeChunkSize = Math.max(1, Math.floor(chunkSize));
  const safeOverlap = Math.min(
    Math.max(0, Math.floor(overlap)),
    Math.max(0, safeChunkSize - 1),
  );

  if (normalized.length <= safeChunkSize) return [normalized];

  const chunks: string[] = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + safeChunkSize, normalized.length);

    if (end < normalized.length) {
      // Cari spasi atau baris baru di 40% terakhir jendela agar potongan tidak memotong kata.
      const searchFrom = start + Math.floor(safeChunkSize * 0.6);
      const candidate = normalized.slice(searchFrom, end);
      const lastSpace = Math.max(candidate.lastIndexOf(" "), candidate.lastIndexOf("\n"));
      if (lastSpace > 0) {
        end = searchFrom + lastSpace;
      }
    }

    const chunk = normalized.slice(start, end).trim();
    if (chunk) chunks.push(chunk);

    if (end >= normalized.length) break;

    const nextStart = Math.max(end - safeOverlap, start + 1);
    start = nextStart;
  }

  return chunks;
}
