import { useId } from "react";
import { potatoImageSource } from "./potatoArtwork";

/** Home option C: the same three game characters peeking from the soil. */
export function PotatoPatch() {
  const clip = useId();
  return (
    <svg
      className="potato-patch"
      viewBox="0 0 360 150"
      role="img"
      aria-label="土から顔を出す、ピンク・紫・金色の3匹のおいも"
    >
      <defs>
        <clipPath id={clip}>
          <rect width="360" height="126" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <image
          data-potato-type="NORMAL"
          href={potatoImageSource("NORMAL")}
          x="-10"
          y="-8"
          width="160"
          height="208"
        />
        <image
          data-potato-type="LARGE"
          href={potatoImageSource("LARGE")}
          x="100"
          y="-8"
          width="160"
          height="208"
        />
        <image
          data-potato-type="KING"
          href={potatoImageSource("KING")}
          x="210"
          y="-8"
          width="160"
          height="208"
        />
      </g>
      <path
        d="M10 135c-1-16 20-24 39-17 9-18 32-20 49-7 18-18 47-15 62 1 17-20 47-20 67-2 15-12 37-10 47 6 22-13 51-4 55 9 16-2 23 6 21 12H10Z"
        fill="#a56b3f"
        stroke="#76462e"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <g fill="#ce925c">
        <ellipse cx="37" cy="128" rx="6" ry="4" />
        <ellipse cx="105" cy="124" rx="7" ry="4" />
        <ellipse cx="183" cy="126" rx="5" ry="4" />
        <ellipse cx="258" cy="126" rx="6" ry="3" />
        <ellipse cx="316" cy="131" rx="4" ry="3" />
      </g>
    </svg>
  );
}
