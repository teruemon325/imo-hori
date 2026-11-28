export type PotatoType = "NORMAL" | "LARGE" | "KING";
export type PotatoMood = "happy" | "worried";

// The original in-game design is the reference for every screen.
export const ORIGINAL_POTATO_COLORS: Record<PotatoType, string> = {
  NORMAL: "#E91E63",
  LARGE: "#9C27B0",
  KING: "#FFD700",
};
const dimensions: Record<PotatoType, [number, number]> = {
  NORMAL: [60, 120],
  LARGE: [80, 150],
  KING: [100, 180],
};
const sources = new Map<string, string>();

export function potatoImageSource(
  type: PotatoType,
  mood: PotatoMood = "happy",
) {
  const key = `${type}-${mood}`;
  const cached = sources.get(key);
  if (cached) return cached;
  const [width, height] = dimensions[type];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" fill="none">
    <ellipse cx="100" cy="132" rx="${width / 2}" ry="${height / 2}" fill="#5D2906"/>
    <ellipse cx="100" cy="132" rx="${width / 2 - 4}" ry="${height / 2 - 4}" fill="${ORIGINAL_POTATO_COLORS[type]}"/>
    <circle cx="90" cy="122" r="6" fill="white"/>
    <circle cx="110" cy="122" r="6" fill="white"/>
    <circle cx="90" cy="122" r="3" fill="black"/>
    <circle cx="110" cy="122" r="3" fill="black"/>
    <path d="${mood === "worried" ? "M92 147 A8 8 0 0 1 108 147" : "M108 137 A8 8 0 0 1 92 137"}" stroke="black" stroke-width="2"/>
  </svg>`;
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  sources.set(key, source);
  return source;
}
