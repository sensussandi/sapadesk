import { describe, it, expect } from "vitest";
import { getContrastTextColor, getContrastRatio } from "@/lib/contrast";

describe("getContrastTextColor", () => {
  it("returns white text for Deep Forest Green (#14532D)", () => {
    expect(getContrastTextColor("#14532D")).toBe("#FFFFFF");
  });

  it("returns dark ink text for bright yellow (#FACC15) and pure white (#FFFFFF)", () => {
    expect(getContrastTextColor("#FACC15")).toBe("#1C1B18");
    expect(getContrastTextColor("#FFFFFF")).toBe("#1C1B18");
  });

  it("falls back safely to white for invalid hex input", () => {
    expect(getContrastTextColor("not-a-color")).toBe("#FFFFFF");
  });

  it("keeps AA contrast for terracotta accent with white text", () => {
    const foreground = getContrastTextColor("#C2410C");
    expect(foreground).toBe("#FFFFFF");
    expect(getContrastRatio(foreground, "#C2410C")).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps AA contrast for bright colors with dark ink text", () => {
    const foreground = getContrastTextColor("#FACC15");
    expect(getContrastRatio(foreground, "#FACC15")).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(getContrastTextColor("#FFFFFF"), "#FFFFFF")).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});
