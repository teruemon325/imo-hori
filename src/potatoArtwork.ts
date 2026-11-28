export type PotatoType = "NORMAL" | "LARGE" | "KING";
export type PotatoMood = "happy" | "worried";

// Flat colors and shared geometry keep the home, canvas and harvest character identical.
export const POTATO_COLORS: Record<PotatoType, string> = {
  NORMAL: "#E91E63",
  LARGE: "#9C27B0",
  KING: "#FFD700",
};
export const POTATO_MARK_COLORS: Record<PotatoType, string> = {
  NORMAL: "#9f2949",
  LARGE: "#69165e",
  KING: "#a87818",
};
export const POTATO_FACE = {
  outline: "#66152a",
  eye: "#ffffff",
  pupil: "#4b2719",
  eyeRadius: 7.5,
  pupilRadius: 3.75,
  eyeX: 10,
  eyeY: -10,
  mouthRadius: 9,
  mouthWidth: 2.5,
};
export const POTATO_MARKS = [
  [-0.3, -0.74],
  [-0.54, -0.5],
  [0.48, -0.48],
  [-0.72, -0.1],
  [0.75, 0.05],
  [-0.54, 0.28],
  [-0.35, 0.56],
  [0.57, 0.56],
  [-0.13, 0.8],
] as const;
const dimensions: Record<PotatoType, [number, number]> = {
  NORMAL: [60, 120],
  LARGE: [80, 150],
  KING: [100, 180],
};

// Slightly fuller shoulders and belly, without changing the existing digging/hit bounds.
export function potatoBodyPath(width: number, height: number) {
  const x = width / 2,
    y = height / 2;
  return `M0 ${-y} C${-0.72 * x} ${-y} ${-x} ${-0.48 * y} ${-x} ${0.06 * y} C${-x} ${0.62 * y} ${-0.57 * x} ${y} 0 ${y} C${0.57 * x} ${y} ${x} ${0.62 * y} ${x} ${0.06 * y} C${x} ${-0.48 * y} ${0.72 * x} ${-y} 0 ${-y} Z`;
}

const sources = new Map<string, string>();
export function potatoImageSource(
  type: PotatoType,
  mood: PotatoMood = "happy",
) {
  const key = `${type}-${mood}`;
  const cached = sources.get(key);
  if (cached) return cached;
  const [width, height] = dimensions[type];
  const f = POTATO_FACE;
  const marks = POTATO_MARKS.map(
    ([x, y]) => `<path d="M${(x * width) / 2 - 1.5} ${(y * height) / 2}h3"/>`,
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" fill="none"><g transform="translate(100 132)">
    <path d="${potatoBodyPath(width, height)}" fill="${POTATO_COLORS[type]}" stroke="${f.outline}" stroke-width="3"/>
    <g stroke="${POTATO_MARK_COLORS[type]}" stroke-width="1.7" stroke-linecap="round">${marks}</g>
    <circle cx="-${f.eyeX}" cy="${f.eyeY}" r="${f.eyeRadius}" fill="${f.eye}"/>
    <circle cx="${f.eyeX}" cy="${f.eyeY}" r="${f.eyeRadius}" fill="${f.eye}"/>
    <circle cx="-${f.eyeX}" cy="${f.eyeY}" r="${f.pupilRadius}" fill="${f.pupil}"/>
    <circle cx="${f.eyeX}" cy="${f.eyeY}" r="${f.pupilRadius}" fill="${f.pupil}"/>
    <path d="${mood === "worried" ? "M-9 15 A9 9 0 0 1 9 15" : "M9 5 A9 9 0 0 1 -9 5"}" stroke="${f.pupil}" stroke-width="${f.mouthWidth}" stroke-linecap="round"/>
  </g></svg>`;
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  sources.set(key, source);
  return source;
}
