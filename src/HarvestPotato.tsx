import { useId } from "react";

/** The harvest mascot has its own artwork, separate from the small UI icon. */
export function HarvestPotato({ type }: { type: "NORMAL" | "LARGE" | "KING" }) {
  const skinId = useId();
  const isKing = type === "KING";
  const colors = isKing
    ? ["#f6da8b", "#deb15d", "#bc8743"]
    : type === "LARGE"
      ? ["#c89cbb", "#a7739a", "#81587c"]
      : ["#e3a6b7", "#bc7996", "#945a7a"];

  return (
    <svg
      viewBox="0 0 200 180"
      role="img"
      aria-label={
        isKing
          ? "王冠をかぶった、にっこり笑うキングいも"
          : "葉っぱをつけた、ほっぺがピンクのにこにこおいも"
      }
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
    >
      <defs>
        <linearGradient
          id={skinId}
          x1="60"
          y1="50"
          x2="140"
          y2="143"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={colors[0]} />
          <stop offset=".55" stopColor={colors[1]} />
          <stop offset="1" stopColor={colors[2]} />
        </linearGradient>
      </defs>
      <ellipse cx="101" cy="160" rx="45" ry="7" fill="#ac7c65" opacity=".12" />
      {/* Tiny feet and open arms make the pose feel like a happy little hug. */}
      <path
        d="M84 143c-6 0-15 11-10 15 6 5 17-2 18-10m20-4c8-3 19 5 17 11-2 7-16 2-19-5"
        fill={colors[2]}
        stroke="#80516a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M62 99c-11 3-16-1-20-7-4-5-10 0-7 6 4 10 15 18 26 13m78-14c10 3 14-2 17-8 3-6 10-3 8 4-2 10-13 21-25 17"
        fill={colors[0]}
        stroke="#80516a"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M104 40C78 35 55 58 55 91c0 35 17 59 42 61 31 3 51-24 50-53-1-30-19-54-43-59Z"
        fill={`url(#${skinId})`}
        stroke="#80516a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M78 58c-10 9-15 22-15 33"
        stroke="#ffe6e9"
        strokeWidth="6"
        strokeLinecap="round"
        opacity=".55"
      />
      <path
        d="m101 42 3-19"
        stroke="#65864f"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M104 33C88 34 78 23 83 14c17-1 23 8 21 19Z"
        fill="#94b978"
        stroke="#65864f"
        strokeWidth="2"
      />
      <path
        d="M105 29c-2-15 10-23 24-19 1 12-11 21-24 19Z"
        fill="#bad18b"
        stroke="#65864f"
        strokeWidth="2"
      />
      <path
        d="m89 20 12 10m9-7 11-8"
        stroke="#65864f"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".6"
      />
      {isKing && (
        <path
          d="m78 50-4-20 15 8 12-16 11 16 15-8-5 21c-14-3-29-3-44-1Z"
          fill="#f9d96e"
          stroke="#b5833e"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      <ellipse cx="77" cy="108" rx="11" ry="6.5" fill="#edb0b4" />
      <ellipse cx="125" cy="108" rx="11" ry="6.5" fill="#edb0b4" />
      <ellipse cx="86" cy="93" rx="4.5" ry="6.5" fill="#49303e" />
      <ellipse cx="116" cy="93" rx="4.5" ry="6.5" fill="#49303e" />
      <circle cx="87.5" cy="90.5" r="1.6" fill="#fffaf4" />
      <circle cx="117.5" cy="90.5" r="1.6" fill="#fffaf4" />
      <path
        d="M92 107q9 3 18-1c0 17-17 18-18 1Z"
        fill="#663649"
        stroke="#663649"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M97 116q5-4 10-1c-2 6-8 6-10 1Z" fill="#eeacb2" />
      <g stroke="#945a74" strokeWidth="2" strokeLinecap="round" opacity=".4">
        <path d="m75 128 3 2m41 5 3-1m-24 6 3 1" />
      </g>
      <g fill="#dbb666">
        <path d="m35 47 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
        <path d="m164 46 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
        <circle cx="153" cy="130" r="3" />
        <circle cx="46" cy="133" r="2" />
      </g>
      <path d="M153 74c-7-8-13 1 0 8 13-7 7-16 0-8Z" fill="#dba1ab" />
    </svg>
  );
}
