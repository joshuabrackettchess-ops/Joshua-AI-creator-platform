export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
};

export function burst(
  list: Particle[],
  x: number,
  y: number,
  color: string,
  count = 10,
) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 40 + Math.random() * 120;
    list.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.25,
      max: 0.6,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function stepParticles(list: Particle[], dt: number) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 40 * dt;
    if (p.life <= 0) list.splice(i, 1);
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, list: Particle[]) {
  list.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

export function glow(
  ctx: CanvasRenderingContext2D,
  color: string,
  blur = 16,
) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

export type Floater = { x: number; y: number; text: string; life: number };

export function addFloater(list: Floater[], x: number, y: number, text: string) {
  list.push({ x, y, text, life: 0.8 });
}

export function drawFloaters(ctx: CanvasRenderingContext2D, list: Floater[], dt: number) {
  ctx.font = "700 16px sans-serif";
  ctx.textAlign = "center";
  for (let i = list.length - 1; i >= 0; i--) {
    const item = list[i];
    item.life -= dt;
    item.y -= 28 * dt;
    if (item.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.max(0, item.life / 0.8);
    ctx.fillStyle = "#ffd978";
    ctx.fillText(item.text, item.x, item.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}
