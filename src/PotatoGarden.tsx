/** A small, self-contained illustration; no external image or font requests. */
export function PotatoGarden() {
  return (
    <svg className="garden-art" viewBox="0 0 320 214" aria-hidden="true">
      <defs>
        <linearGradient id="garden-sky" x2="0" y2="1">
          <stop stopColor="#dff1df" />
          <stop offset="1" stopColor="#f6f2d7" />
        </linearGradient>
        <linearGradient id="potato-skin" x2="1" y2="1">
          <stop stopColor="#b96786" />
          <stop offset="1" stopColor="#773853" />
        </linearGradient>
      </defs>
      <path
        d="M28 158C-8 58 51 4 152 16s166 41 142 142Z"
        fill="url(#garden-sky)"
      />
      <circle cx="245" cy="52" r="20" fill="#f3c565" />
      <g stroke="#e6ba59" strokeWidth="3" strokeLinecap="round">
        <path d="m245 22 0-6m0 72v-6m30-30h6m-72 0h6m51-21 5-5m-51 51 5-5m41 0 5 5" />
      </g>
      <path
        d="M45 66c0-12 16-16 23-7 8-15 31-10 30 5 17-4 23 12 10 15H48c-10-1-12-10-3-13Z"
        fill="#fffdf4"
      />
      <path d="M10 164q52-58 122-22 83-61 178 22v27H10Z" fill="#b6cb91" />
      <path d="M16 165q136-29 288 0l-9 27q-128 33-268 0Z" fill="#9c6d49" />
      <path
        d="M16 165q136-29 288 0"
        fill="none"
        stroke="#658851"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <g stroke="#5a803f" strokeWidth="3" strokeLinecap="round">
        <path d="m45 160-6-12m6 12 7-13m215 13-6-13m6 13 6-9" />
      </g>
      <g transform="rotate(-18 146 125)">
        <path
          d="M141 72c-37 13-54 80-23 99 38 24 90-36 81-65-7-21-37-41-58-34Z"
          fill="#68364d"
          opacity=".15"
          transform="translate(1 7)"
        />
        <path
          d="M141 72c-37 13-54 80-23 99 38 24 90-36 81-65-7-21-37-41-58-34Z"
          fill="url(#potato-skin)"
          stroke="#713b50"
          strokeWidth="3"
        />
        <path
          d="M127 96q-17 18-14 34"
          fill="none"
          stroke="#df9cac"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="m150 76 5-21"
          stroke="#527447"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M154 61q-34 2-29-22 30-1 29 22Z"
          fill="#719b5c"
          stroke="#527447"
          strokeWidth="2"
        />
        <path
          d="M155 58q-1-32 26-28 1 26-26 28Z"
          fill="#94b66d"
          stroke="#527447"
          strokeWidth="2"
        />
        <g fill="#422d36">
          <ellipse cx="141" cy="119" rx="3.5" ry="5" />
          <ellipse cx="170" cy="119" rx="3.5" ry="5" />
        </g>
        <g fill="#e49da6" opacity=".8">
          <ellipse cx="131" cy="130" rx="7" ry="4" />
          <ellipse cx="180" cy="130" rx="7" ry="4" />
        </g>
        <path
          d="M149 131q7 10 14 0"
          fill="none"
          stroke="#422d36"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <g stroke="#6f3a50" strokeWidth="2" strokeLinecap="round">
          <path d="m133 151 4 2m37-10 4 1m-17 16 3 2" />
        </g>
      </g>
      <g transform="translate(223 158) rotate(20)">
        <ellipse
          cy="-9"
          rx="23"
          ry="34"
          fill="#ba775b"
          stroke="#885340"
          strokeWidth="2"
        />
        <path d="m0-41 0-12" stroke="#537747" strokeWidth="3" />
        <path d="M0-47q-18-1-14-15Q2-61 0-47" fill="#7d9e5c" />
        <circle cx="-7" cy="-11" r="2.3" fill="#49372e" />
        <circle cx="7" cy="-11" r="2.3" fill="#49372e" />
        <path d="M-4-3q4 5 8 0" fill="none" stroke="#49372e" strokeWidth="2" />
      </g>
      <path
        d="M56 190q100 22 209 0"
        fill="none"
        stroke="#c18c5c"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g fill="#e4b977">
        <ellipse cx="66" cy="177" rx="4" ry="2" />
        <ellipse cx="261" cy="179" rx="5" ry="2" />
        <ellipse cx="112" cy="194" rx="3" ry="2" />
      </g>
      <g fill="#f4c86d">
        <path d="m75 107 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
        <path d="m229 102 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
      </g>
    </svg>
  );
}
