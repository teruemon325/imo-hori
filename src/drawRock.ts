/** Original rounded gray tile, fading as it is dug. */
export function drawRock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  health: number,
) {
  ctx.fillStyle = `rgba(158, 158, 158, ${health / 3})`;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 4);
  ctx.fill();
}
