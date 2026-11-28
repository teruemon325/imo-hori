/** Opaque cool stone, cream outline and persistent cracks remain visible until broken. */
export function drawRock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  health: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.lineJoin = "round";
  ctx.shadowColor = "#2f292b88";
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.moveTo(1.5, 6);
  ctx.lineTo(5, 1.5);
  ctx.lineTo(11.5, 2);
  ctx.lineTo(15, 7);
  ctx.lineTo(13, 14);
  ctx.lineTo(4, 14.5);
  ctx.lineTo(1, 11);
  ctx.closePath();
  ctx.fillStyle = "#899bad";
  ctx.fill();
  ctx.strokeStyle = "#fff3d7";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.beginPath();
  ctx.moveTo(3, 6.5);
  ctx.lineTo(6, 3.5);
  ctx.lineTo(11, 4);
  ctx.lineTo(9, 7);
  ctx.closePath();
  ctx.fillStyle = "#d2e1eb";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, 7);
  ctx.lineTo(13, 8);
  ctx.lineTo(11.5, 12);
  ctx.lineTo(5, 12.5);
  ctx.closePath();
  ctx.fillStyle = "#64768a";
  ctx.fill();
  ctx.strokeStyle = "#2e4053";
  ctx.lineWidth = 1.3;
  ctx.lineCap = "round";
  if (health < 2.3) {
    ctx.beginPath();
    ctx.moveTo(8, 2.5);
    ctx.lineTo(6, 7);
    ctx.lineTo(9, 9);
    ctx.lineTo(7, 13);
    ctx.stroke();
  }
  if (health < 1.2) {
    ctx.beginPath();
    ctx.moveTo(6, 7);
    ctx.lineTo(3, 8);
    ctx.moveTo(9, 9);
    ctx.lineTo(13, 6);
    ctx.stroke();
  }
  ctx.restore();
}
