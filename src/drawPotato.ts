import {
  POTATO_COLORS,
  POTATO_MARK_COLORS,
  POTATO_FACE,
  POTATO_MARKS,
  potatoBodyPath,
  type PotatoType,
} from "./potatoArtwork";

const bodyPaths = new Map<string, Path2D>();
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
  const f = POTATO_FACE;
  const key = `${potato.width}-${potato.height}`;
  let body = bodyPaths.get(key);
  if (!body) {
    body = new Path2D(potatoBodyPath(potato.width, potato.height));
    bodyPaths.set(key, body);
  }
  ctx.save();
  ctx.translate(potato.x, potato.y);
  if (tension > 50)
    ctx.translate(
      ((Math.random() - 0.5) * tension) / 6,
      ((Math.random() - 0.5) * tension) / 6,
    );
  ctx.fillStyle = POTATO_COLORS[potato.type];
  ctx.fill(body);
  ctx.strokeStyle = f.outline;
  ctx.lineWidth = 3;
  ctx.stroke(body);

  ctx.strokeStyle = POTATO_MARK_COLORS[potato.type];
  ctx.lineWidth = 1.7;
  ctx.lineCap = "round";
  for (const [x, y] of POTATO_MARKS) {
    const px = (x * potato.width) / 2,
      py = (y * potato.height) / 2;
    ctx.beginPath();
    ctx.moveTo(px - 1.5, py);
    ctx.lineTo(px + 1.5, py);
    ctx.stroke();
  }
  for (const x of [-f.eyeX, f.eyeX]) {
    ctx.fillStyle = f.eye;
    ctx.beginPath();
    ctx.arc(x, f.eyeY, f.eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.pupil;
    ctx.beginPath();
    ctx.arc(x, f.eyeY, f.pupilRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = f.pupil;
  ctx.lineWidth = f.mouthWidth;
  ctx.beginPath();
  if (tension > 60) ctx.arc(0, 15, f.mouthRadius, Math.PI, 0);
  else ctx.arc(0, 5, f.mouthRadius, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}
