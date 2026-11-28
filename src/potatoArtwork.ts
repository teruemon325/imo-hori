export type PotatoType = "NORMAL" | "LARGE" | "KING";
export type PotatoMood = "happy" | "worried";

// One character master for the home, harvest screen, and canvas renderer.
// These body bounds map to the existing gameplay dimensions; decorations do not change the hitbox.
export const POTATO_BODY = {
  x: 55,
  y: 40,
  width: 92,
  height: 184,
  centerX: 101,
  centerY: 132,
};
const palettes: Record<PotatoType, [string, string, string]> = {
  NORMAL: ["#ef9ab7", "#d75b8f", "#ab4071"],
  LARGE: ["#ce9bd2", "#a45caa", "#77417f"],
  KING: ["#ffe79a", "#efc34e", "#bc892b"],
};
const sources = new Map<string, string>();

export function potatoImageSource(
  type: PotatoType,
  mood: PotatoMood = "happy",
) {
  const key = `${type}-${mood}`;
  const cached = sources.get(key);
  if (cached) return cached;
  const [highlight, skin, shade] = palettes[type];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" fill="none">
    <defs><linearGradient id="skin" x1="62" y1="56" x2="140" y2="208" gradientUnits="userSpaceOnUse"><stop stop-color="${highlight}"/><stop offset=".5" stop-color="${skin}"/><stop offset="1" stop-color="${shade}"/></linearGradient></defs>
    <g stroke="#713c59" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M82 215c-6 2-15 17-10 23 6 6 18-5 20-15m20-5c8-2 19 12 17 18-3 7-17-3-20-10" fill="${shade}"/>
      <path d="M59 126c-11 1-16-5-20-12-4-6-11-1-8 6 5 13 14 21 28 17m83-11c11 0 17-6 20-13 3-7 11-3 9 4-3 13-14 23-29 21" fill="${highlight}"/>
      <path d="M104 40C78 35 55 58 55 94c-2 46 0 108 31 126 32 19 61-23 61-70 0-49-11-106-43-110Z" fill="url(#skin)"/>
    </g>
    <path d="M78 59c-11 12-15 27-15 42" stroke="#ffe5ee" stroke-width="6" stroke-linecap="round" opacity=".65"/>
    <path d="m101 42 3-19" stroke="#527842" stroke-width="4" stroke-linecap="round"/>
    <path d="M104 33C88 34 78 23 83 14c17-1 23 8 21 19Z" fill="#88b966" stroke="#527842" stroke-width="2"/>
    <path d="M105 29c-2-15 10-23 24-19 1 12-11 21-24 19Z" fill="#acd57a" stroke="#527842" stroke-width="2"/>
    <path d="m89 20 12 10m9-7 11-8" stroke="#527842" stroke-width="1.5" stroke-linecap="round"/>
    ${type === "KING" ? '<path d="m78 51-4-21 15 8 12-16 11 16 15-8-5 22c-14-3-29-3-44-1Z" fill="#ffdc61" stroke="#9d7027" stroke-width="2.5" stroke-linejoin="round"/><circle cx="101" cy="41" r="3" fill="#e77c65"/>' : ""}
    <ellipse cx="77" cy="125" rx="11" ry="6.5" fill="#f4a8b7"/>
    <ellipse cx="125" cy="125" rx="11" ry="6.5" fill="#f4a8b7"/>
    <ellipse cx="86" cy="110" rx="4.5" ry="6.5" fill="#492d3b"/>
    <ellipse cx="116" cy="110" rx="4.5" ry="6.5" fill="#492d3b"/>
    <circle cx="87.5" cy="107.5" r="1.6" fill="#fffaf4"/>
    <circle cx="117.5" cy="107.5" r="1.6" fill="#fffaf4"/>
    ${mood === "worried" ? '<path d="m80 98 9 3m24 0 9-3M94 136q7-9 14 0" stroke="#663649" stroke-width="2.5" stroke-linecap="round"/>' : '<path d="M92 124q9 3 18-1c0 17-17 18-18 1Z" fill="#663649" stroke="#663649" stroke-width="2" stroke-linejoin="round"/><path d="M97 133q5-4 10-1c-2 6-8 6-10 1Z" fill="#f5acbd"/>'}
    <path d="m73 165 4 2m45 15 4-1m-33 20 4 2" stroke="${shade}" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
  </svg>`;
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  sources.set(key, source);
  return source;
}
