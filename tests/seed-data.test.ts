import { describe, it, expect } from "vitest";
import { DEMO_BOT_ID, DEMO_BOT_CONFIG, DEMO_DOCUMENTS } from "@/db/seed-data";

describe("Kopi Senja Roastery seed data", () => {
  it("defines demo bot with max 3 quick prompts and valid accent hex", () => {
    expect(DEMO_BOT_ID).toBe("demo-kopi-senja");
    expect(DEMO_BOT_CONFIG.quickPrompts.length).toBeLessThanOrEqual(3);
    expect(DEMO_BOT_CONFIG.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("includes at least 5 realistic Indonesian cafe knowledge documents", () => {
    expect(DEMO_DOCUMENTS.length).toBeGreaterThanOrEqual(5);
    for (const doc of DEMO_DOCUMENTS) {
      expect(doc.title.length).toBeGreaterThan(3);
      expect(doc.content.length).toBeGreaterThan(80);
    }
  });

  it("covers the six required Kopi Senja knowledge topics without em dashes", () => {
    const titles = DEMO_DOCUMENTS.map((doc) => doc.title).join(" ");
    expect(DEMO_DOCUMENTS).toHaveLength(6);
    expect(titles).toMatch(/Minuman/i);
    expect(titles).toMatch(/Makanan|Pastry/i);
    expect(titles).toMatch(/Jam Buka|Lokasi/i);
    expect(titles).toMatch(/Pemesanan|Pengiriman/i);
    expect(titles).toMatch(/Promo|Member/i);
    expect(titles).toMatch(/Komplain|Refund/i);

    for (const doc of DEMO_DOCUMENTS) {
      expect(doc.content).not.toContain("\u2014");
      expect(doc.title).not.toContain("\u2014");
    }
    expect(DEMO_BOT_CONFIG.welcomeMessage).not.toContain("\u2014");
  });
});
