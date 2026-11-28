import { ORIGINAL_POTATO_COLORS, type PotatoType } from "./potatoArtwork";

/** Original in-game character, preserving its shape, colors and expressions. */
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
  ctx.save();
  ctx.translate(potato.x, potato.y);
  if (tension > 50)
    ctx.translate(
      (Math.random() - 0.5) * (tension / 6),
      (Math.random() - 0.5) * (tension / 6),
    );

  // Potato Body
  ctx.fillStyle = "#5D2906";
  ctx.beginPath();
  ctx.ellipse(0, 0, potato.width / 2, potato.height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ORIGINAL_POTATO_COLORS[potato.type];
  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    potato.width / 2 - 4,
    potato.height / 2 - 4,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Cute Face
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(-10, -10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, -10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "black";
  ctx.beginPath();
  ctx.arc(-10, -10, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, -10, 3, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = "black";
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (tension > 60) {
    ctx.arc(0, 15, 8, Math.PI, 0); // Sad/Worried
  } else {
    ctx.arc(0, 5, 8, 0, Math.PI); // Happy
  }
  ctx.stroke();

  ctx.restore();
}
