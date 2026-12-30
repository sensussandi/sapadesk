export const MAX_FILE_BYTES = 2 * 1024 * 1024;

export type ExtractionErrorCode =
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FILE_TYPE"
  | "EMPTY_CONTENT"
  | "EXTRACTION_FAILED";

export type ExtractableFile = {
  name: string;
  size: number;
  buffer: Buffer | Uint8Array;
};

export type ExtractedDocument = {
  sourceType: "txt" | "md" | "pdf";
  content: string;
};

export class ExtractionError extends Error {
  code: ExtractionErrorCode;

  constructor(code: ExtractionErrorCode, message: string) {
    super(message);
    this.name = "ExtractionError";
    this.code = code;
  }
}

const ALLOWED_EXTENSIONS = [".txt", ".md", ".pdf"] as const;

function cleanExtractedText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Mengekstrak teks dari file .txt, .md, atau .pdf dengan validasi ketat
 * ukuran maksimal 2 MB. Melempar ExtractionError dengan pesan bahasa Indonesia.
 */
export async function extractDocumentText(file: ExtractableFile): Promise<ExtractedDocument> {
  const fileName = typeof file?.name === "string" ? file.name.trim() : "";
  const lowerName = fileName.toLowerCase();
  const dotIndex = lowerName.lastIndexOf(".");
  const extension = dotIndex >= 0 ? lowerName.slice(dotIndex) : "";

  if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
    throw new ExtractionError(
      "UNSUPPORTED_FILE_TYPE",
      "Format file tidak didukung. Gunakan file .txt, .md, atau .pdf.",
    );
  }

  const buffer = file?.buffer;
  const bufferLength = buffer ? buffer.byteLength : 0;
  const declaredSize = typeof file.size === "number" ? file.size : 0;

  if (declaredSize > MAX_FILE_BYTES || bufferLength > MAX_FILE_BYTES) {
    throw new ExtractionError(
      "FILE_TOO_LARGE",
      "Ukuran file melebihi batas maksimal 2 MB. Perkecil file lalu unggah kembali.",
    );
  }

  if (!buffer || bufferLength === 0) {
    throw new ExtractionError(
      "EMPTY_CONTENT",
      "File kosong atau tidak memiliki teks yang bisa dibaca.",
    );
  }

  if (extension === ".txt" || extension === ".md") {
    const content = cleanExtractedText(
      Buffer.from(buffer as Uint8Array).toString("utf8").replace(/^\uFEFF/, ""),
    );
    if (!content) {
      throw new ExtractionError(
        "EMPTY_CONTENT",
        "File kosong atau tidak memiliki teks yang bisa dibaca.",
      );
    }
    return {
      sourceType: extension === ".md" ? "md" : "txt",
      content,
    };
  }

  try {
    const { extractText } = await import("unpdf");
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    const rawText = Array.isArray(result.text) ? result.text.join("\n") : result.text;
    const content = cleanExtractedText(rawText ?? "");
    if (!content) {
      throw new ExtractionError(
        "EMPTY_CONTENT",
        "File PDF tidak memiliki teks yang bisa dibaca. Pastikan PDF bukan hasil pindai gambar.",
      );
    }
    return { sourceType: "pdf", content };
  } catch (error) {
    if (error instanceof ExtractionError) throw error;
    throw new ExtractionError(
      "EXTRACTION_FAILED",
      "Gagal membaca isi file PDF. Pastikan file tidak rusak dan berisi teks.",
    );
  }
}
