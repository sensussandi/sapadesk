export type ContrastTextColor = "#FFFFFF" | "#1C1B18";

const LIGHT_TEXT: ContrastTextColor = "#FFFFFF";
const DARK_TEXT: ContrastTextColor = "#1C1B18";

/**
 * Mengubah hex (#RGB atau #RRGGBB) menjadi pasangan angka 0..255.
 * Mengembalikan null bila format tidak valid.
 */
function parseHex(hexColor: string): [number, number, number] | null {
  if (typeof hexColor !== "string") return null;
  const match = hexColor.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return null;

  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }

  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

/** Relative luminance sesuai WCAG 2.x. Input tidak valid menghasilkan 0. */
export function relativeLuminance(hexColor: string): number {
  const rgb = parseHex(hexColor);
  if (!rgb) return 0;

  const [r, g, b] = rgb.map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Menentukan warna teks di atas warna latar tertentu agar kontras minimal
 * memenuhi WCAG AA. Ambang 0.179 memisahkan latar terang dan gelap.
 */
export function getContrastTextColor(hexColor: string): ContrastTextColor {
  if (!parseHex(hexColor)) return LIGHT_TEXT;
  return relativeLuminance(hexColor) > 0.179 ? DARK_TEXT : LIGHT_TEXT;
}

/** Rasio kontras WCAG antara dua warna hex. */
export function getContrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}
