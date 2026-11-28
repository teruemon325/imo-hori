import {
  POTATO_BODY,
  potatoImageSource,
  type PotatoMood,
  type PotatoType,
} from "./potatoArtwork";

const sprites = new Map<string, HTMLImageElement>();
function sprite(type: PotatoType, mood: PotatoMood) {
  const key = `${type}-${mood}`;
  let image = sprites.get(key);
  if (!image) {
    image = new Image();
    image.src = potatoImageSource(type, mood);
    sprites.set(key, image);
  }
  return image;
}

export function preloadPotatoSprites() {
  for (const type of ["NORMAL", "LARGE", "KING"] as const) {
    sprite(type, "happy");
    sprite(type, "worried");
  }
}

export function drawPotato(
  ctx: CanvasRenderingContext2D,
  potato: {
    x: number;
    y: number;
    width: number;
    height: number;
    type: PotatoType;
  },
  tension: number,
) {
  const image = sprite(potato.type, tension > 60 ? "worried" : "happy");
  if (!image.complete || !image.naturalWidth) return;
  const scaleX = potato.width / POTATO_BODY.width;
  const scaleY = potato.height / POTATO_BODY.height;
  ctx.save();
  ctx.translate(potato.x, potato.y);
  if (tension > 50)
    ctx.translate(
      ((Math.random() - 0.5) * tension) / 6,
      ((Math.random() - 0.5) * tension) / 6,
    );
  ctx.drawImage(
    image,
    -POTATO_BODY.centerX * scaleX,
    -POTATO_BODY.centerY * scaleY,
    200 * scaleX,
    260 * scaleY,
  );
  ctx.restore();
}
