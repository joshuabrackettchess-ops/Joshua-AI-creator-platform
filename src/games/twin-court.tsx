"use client";

import { useEffect, useRef } from "react";
import { roundRect, setupCanvas } from "@/games/canvas";
import { glow } from "@/games/fx";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const W = 640;
const H = 400;

export function TwinCourt({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, W, H);
    if (!ctx) return;

    const player = { y: H / 2 - 36 };
    const rival = { y: H / 2 - 36 };
    const ball = { x: W / 2, y: H / 2, vx: 220, vy: 80 };
    let you = 0;
    let them = 0;
    let last = performance.now();
    let raf = 0;
    const keys = new Set<string>();

    const serve = (dir: number) => {
      ball.x = W / 2;
      ball.y = H / 2;
      ball.vx = 220 * dir;
      ball.vy = (Math.random() - 0.5) * 180;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "w", "s"].includes(key)) event.preventDefault();
      keys.add(key);
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const moveTo = (clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const y = ((clientY - rect.top) / rect.height) * H;
      player.y = Math.max(0, Math.min(H - 72, y - 36));
    };
    const onMove = (event: MouseEvent) => moveTo(event.clientY);
    const onTouch = (event: TouchEvent) => moveTo(event.touches[0].clientY);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("touchmove", onTouch, { passive: true });

    const draw = () => {
      ctx.fillStyle = "#08101c";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(240,180,41,0.25)";
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);
      glow(ctx, "#ffd978", 12);
      ctx.fillStyle = "#ffd978";
      roundRect(ctx, 18, player.y, 12, 72, 6);
      ctx.fill();
      glow(ctx, "#5eead4", 12);
      ctx.fillStyle = "#5eead4";
      roundRect(ctx, W - 30, rival.y, 12, 72, 6);
      ctx.fill();
      glow(ctx, "#fff4cc", 16);
      ctx.fillStyle = "#fff4cc";
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f6efe0";
      ctx.font = "22px sans-serif";
      ctx.fillText(String(you), W / 2 - 40, 32);
      ctx.fillText(String(them), W / 2 + 24, 32);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (playingRef.current && you < 7 && them < 7) {
        if (keys.has("arrowup") || keys.has("w")) player.y -= 280 * dt;
        if (keys.has("arrowdown") || keys.has("s")) player.y += 280 * dt;
        player.y = Math.max(0, Math.min(H - 72, player.y));
        const target = ball.y - 36;
        const ai = difficulty === "easy" ? 150 : difficulty === "hard" ? 260 : 200;
        rival.y += Math.max(-ai * dt, Math.min(ai * dt, target - rival.y));
        rival.y = Math.max(0, Math.min(H - 72, rival.y));
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.y < 7 || ball.y > H - 7) ball.vy *= -1;
        if (ball.x < 36 && ball.y > player.y && ball.y < player.y + 72 && ball.vx < 0) {
          ball.vx *= -1.04;
          ball.vy += (ball.y - (player.y + 36)) * 4;
          sfx.tap();
        }
        if (ball.x > W - 36 && ball.y > rival.y && ball.y < rival.y + 72 && ball.vx > 0) {
          ball.vx *= -1.04;
        }
        if (ball.x < 0) {
          them += 1;
          serve(1);
        }
        if (ball.x > W) {
          you += 1;
          onScore(you);
          sfx.pickup();
          serve(-1);
        }
        if (you >= 7 || them >= 7) {
          if (you >= 7) sfx.win();
          else sfx.lose();
          onGameOver(you);
        }
      }
      draw();
      raf = requestAnimationFrame(tick);
    };

    onScore(0);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("touchmove", onTouch);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Twin Court playfield" />;
}
