import { describe, it, expect } from "vitest";
import { chunkText } from "@/lib/chunking";

describe("chunkText", () => {
  it("returns an empty array for empty or whitespace-only text", () => {
    expect(chunkText("")).toEqual([]);
    expect(chunkText("   \n\t  ")).toEqual([]);
  });

  it("returns a single chunk for short text", () => {
    const result = chunkText("Menu kopi hari ini tersedia mulai pukul 08.00.");
    expect(result).toHaveLength(1);
    expect(result[0]).toContain("Menu kopi hari ini");
  });

  it("splits 1200-char text into overlapping chunks of at most 500 chars with 80-char overlap", () => {
    const text = "a".repeat(1200);
    const chunks = chunkText(text);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(500);
      expect(chunk.length).toBeGreaterThan(0);
    }
    for (let i = 0; i < chunks.length - 1; i += 1) {
      const tail = chunks[i].slice(-80);
      const head = chunks[i + 1].slice(0, 80);
      expect(head).toBe(tail);
    }
  });

  it("prefers word boundaries and keeps every chunk within the size limit", () => {
    const text = (
      "Kopi Senja Roastery menyajikan kopi lokal pilihan dari petani Jawa Barat dengan harga terjangkau. "
    ).repeat(20);
    const chunks = chunkText(text, 200, 40);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(200);
    }
    const joined = chunks.join(" ");
    expect(joined).toContain("Kopi Senja Roastery");
  });

  it("normalizes excessive whitespace", () => {
    const chunks = chunkText("Halo    dunia\n\n\nselamat   datang");
    expect(chunks).toEqual(["Halo dunia\nselamat datang"]);
  });
});
