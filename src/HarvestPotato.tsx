import { potatoImageSource, type PotatoType } from "./potatoArtwork";

export function HarvestPotato({ type }: { type: PotatoType }) {
  return (
    <img
      src={potatoImageSource(type)}
      width={200}
      height={260}
      draggable={false}
      alt={
        type === "KING"
          ? "最初のデザインの、金色のキングいも"
          : "最初のデザインの、にっこり笑うおいも"
      }
    />
  );
}
