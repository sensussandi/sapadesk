import { describe, it, expect } from "vitest";
import { extractDocumentText, ExtractionError, MAX_FILE_BYTES } from "@/lib/extract";

function makeFile(name: string, content: string | Buffer, sizeOverride?: number) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
  return {
    name,
    size: sizeOverride ?? buffer.byteLength,
    buffer,
  };
}

describe("extractDocumentText", () => {
  it("parses .txt files as UTF-8 text", async () => {
    const result = await extractDocumentText(
      makeFile("faq.txt", "  Jam buka kedai pukul 08.00 sampai 21.00.  "),
    );
    expect(result.sourceType).toBe("txt");
    expect(result.content).toBe("Jam buka kedai pukul 08.00 sampai 21.00.");
  });

  it("parses .md files and keeps their text content", async () => {
    const result = await extractDocumentText(
      makeFile("promo.md", "# Promo\n\nPaket berdua Rp75.000 setiap Jumat."),
    );
    expect(result.sourceType).toBe("md");
    expect(result.content).toContain("Paket berdua Rp75.000");
  });

  it("rejects files larger than 2 MB with FILE_TOO_LARGE", async () => {
    const oversized = makeFile("besar.txt", "a".repeat(MAX_FILE_BYTES + 10));
    await expect(extractDocumentText(oversized)).rejects.toMatchObject({
      code: "FILE_TOO_LARGE",
    });
  });

  it("rejects unsupported extensions with UNSUPPORTED_FILE_TYPE", async () => {
    const file = makeFile("program.exe", "MZ binary content");
    await expect(extractDocumentText(file)).rejects.toMatchObject({
      code: "UNSUPPORTED_FILE_TYPE",
    });
    await expect(extractDocumentText(file)).rejects.toBeInstanceOf(ExtractionError);
  });

  it("rejects empty or whitespace-only files with EMPTY_CONTENT", async () => {
    await expect(extractDocumentText(makeFile("kosong.txt", "   \n\t  "))).rejects.toMatchObject({
      code: "EMPTY_CONTENT",
    });
    await expect(extractDocumentText(makeFile("kosong.md", ""))).rejects.toMatchObject({
      code: "EMPTY_CONTENT",
    });
  });

  it("rejects corrupted PDF buffers with a clear Indonesian message", async () => {
    await expect(
      extractDocumentText(makeFile("rusak.pdf", Buffer.from("bukan file pdf"))),
    ).rejects.toMatchObject({
      code: "EXTRACTION_FAILED",
    });
  });
});
