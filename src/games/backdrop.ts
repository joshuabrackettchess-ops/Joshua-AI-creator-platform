const cache = new Map<string, HTMLImageElement>();

export function loadArt(src: string) {
  const existing = cache.get(src);
  if (existing) return existing;
  const img = new Image();
  img.src = src;
  cache.set(src, img);
  return img;
}

export function drawArtBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  dim = 0.42,
) {
  if (img.complete && img.naturalWidth) {
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
  } else {
    const fallback = ctx.createLinearGradient(0, 0, 0, height);
    fallback.addColorStop(0, "#152038");
    fallback.addColorStop(1, "#070b14");
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.fillStyle = `rgba(6, 10, 18, ${dim})`;
  ctx.fillRect(0, 0, width, height);
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.25,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}
