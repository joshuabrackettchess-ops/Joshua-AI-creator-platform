"use client";

import { useEffect, useRef } from "react";
import { drawArtBackdrop, loadArt } from "@/games/backdrop";
import { roundRect, setupCanvas } from "@/games/canvas";
import {
  addFloater,
  burst,
  drawFloaters,
  drawParticles,
  glow,
  stepParticles,
  type Floater,
  type Particle,
} from "@/games/fx";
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
    const art = loadArt("/art/twin-court.jpg");

    const player = { y: H / 2 - 46 };
    const rival = { y: H / 2 - 46 };
    const ball = { x: W / 2, y: H / 2, vx: 230, vy: 80 };
    let you = 0;
    let them = 0;
    let rally = 0;
    let last = performance.now();
    let raf = 0;
    let pulse = 0;
    const keys = new Set<string>();
    const particles: Particle[] = [];
    const floaters: Floater[] = [];
    const trail: { x: number; y: number }[] = [];

    const serve = (dir: number) => {
      ball.x = W / 2;
      ball.y = H / 2;
      const pace = 230 + rally * 6;
      ball.vx = pace * dir;
      ball.vy = (Math.random() - 0.5) * 180;
      rally = 0;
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
      player.y = Math.max(8, Math.min(H - 100, y - 46));
    };
    const onMove = (event: MouseEvent) => moveTo(event.clientY);
    const onTouch = (event: TouchEvent) => moveTo(event.touches[0].clientY);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("touchmove", onTouch, { passive: true });

    const drawPaddle = (x: number, y: number, color: string) => {
      const g = ctx.createLinearGradient(x, y, x + 16, y);
      g.addColorStop(0, "#fff4cc");
      g.addColorStop(1, color);
      glow(ctx, color, 16);
      ctx.fillStyle = g;
      roundRect(ctx, x, y, 18, 92, 9);
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const draw = (dt: number) => {
      drawArtBackdrop(ctx, art, W, H, 0.64);
      ctx.fillStyle = "rgba(8, 12, 22, 0.28)";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(240,180,41,0.35)";
      ctx.setLineDash([10, 12]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 12);
      ctx.lineTo(W / 2, H - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(240,180,41,0.28)";
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, W - 20, H - 20);

      trail.forEach((point, index) => {
        ctx.globalAlpha = index / trail.length;
        ctx.fillStyle = "#ffd978";
        ctx.beginPath();
        ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      drawPaddle(16, player.y, "#38bdf8");
      drawPaddle(W - 34, rival.y, "#f0b429");

      glow(ctx, "#ffd978", 22);
      const orb = ctx.createRadialGradient(ball.x - 2, ball.y - 2, 1, ball.x, ball.y, 10);
      orb.addColorStop(0, "#ffffff");
      orb.addColorStop(0.5, "#ffd978");
      orb.addColorStop(1, "#f0b429");
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 9 + Math.sin(pulse * 7) * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      drawParticles(ctx, particles);
      drawFloaters(ctx, floaters, dt);
      ctx.fillStyle = "#f7f0e2";
      ctx.font = "700 26px sans-serif";
      ctx.fillText(String(you), W / 2 - 48, 40);
      ctx.fillText(String(them), W / 2 + 28, 40);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      pulse += dt;
      if (playingRef.current && you < 7 && them < 7) {
        if (keys.has("arrowup") || keys.has("w")) player.y -= 320 * dt;
        if (keys.has("arrowdown") || keys.has("s")) player.y += 320 * dt;
        player.y = Math.max(8, Math.min(H - 100, player.y));
        const target = ball.y - 46;
        const ai = (difficulty === "easy" ? 150 : difficulty === "hard" ? 270 : 210) + you * 8;
        rival.y += Math.max(-ai * dt, Math.min(ai * dt, target - rival.y));
        rival.y = Math.max(8, Math.min(H - 100, rival.y));
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        trail.push({ x: ball.x, y: ball.y });
        if (trail.length > 12) trail.shift();
        if (ball.y < 18 || ball.y > H - 18) ball.vy *= -1;
        if (ball.x < 42 && ball.y > player.y && ball.y < player.y + 92 && ball.vx < 0) {
          ball.vx *= -1.05;
          ball.vy += (ball.y - (player.y + 46)) * 4;
          rally += 1;
          sfx.tap();
          burst(particles, ball.x, ball.y, "#38bdf8", 8);
        }
        if (ball.x > W - 42 && ball.y > rival.y && ball.y < rival.y + 92 && ball.vx > 0) {
          ball.vx *= -1.05;
          rally += 1;
          burst(particles, ball.x, ball.y, "#f0b429", 8);
        }
        if (ball.x < 0) {
          them += 1;
          burst(particles, 20, ball.y, "#fb7185", 14);
          serve(1);
        }
        if (ball.x > W) {
          you += 1;
          onScore(you);
          sfx.pickup();
          addFloater(floaters, W / 2, 70, "Point");
          burst(particles, W - 20, ball.y, "#ffd978", 14);
          serve(-1);
        }
        if (you >= 7 || them >= 7) {
          if (you >= 7) sfx.win();
          else sfx.lose();
          onGameOver(you);
        }
      }
      stepParticles(particles, dt);
      draw(dt);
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
