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
          ? "単色でふっくらした、金色のキングいも"
          : "単色でふっくらした、白い目のにこにこおいも"
      }
    />
  );
}
