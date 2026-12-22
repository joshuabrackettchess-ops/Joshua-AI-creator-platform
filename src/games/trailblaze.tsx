"use client";

import { useEffect, useRef } from "react";
import { drawArtBackdrop, loadArt } from "@/games/backdrop";
import { setupCanvas } from "@/games/canvas";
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

const COLS = 22;
const ROWS = 14;
const CELL = 28;
const W = COLS * CELL;
const H = ROWS * CELL;

type Point = { x: number; y: number };

export function Trailblaze({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, W, H);
    if (!ctx) return;
    const art = loadArt("/art/trailblaze.jpg");

    let snake: Point[] = [
      { x: 8, y: 7 },
      { x: 7, y: 7 },
      { x: 6, y: 7 },
      { x: 5, y: 7 },
    ];
    let dir: Point = { x: 1, y: 0 };
    let queued: Point = dir;
    let food: Point = spawnFood(snake);
    let score = 0;
    let eaten = 0;
    let level = 1;
    let acc = 0;
    let step = difficulty === "easy" ? 0.17 : difficulty === "hard" ? 0.1 : 0.13;
    const particles: Particle[] = [];
    const floaters: Floater[] = [];
    const petals = Array.from({ length: 18 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: 1 + Math.random() * 2,
      v: 8 + Math.random() * 16,
    }));
    let alive = true;
    let shake = 0;
    let last = performance.now();
    let raf = 0;
    let pulse = 0;

    const setDir = (next: Point) => {
      if (next.x === -dir.x && next.y === -dir.y) return;
      queued = next;
    };

    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
        event.preventDefault();
      }
      if (["arrowup", "w"].includes(key)) setDir({ x: 0, y: -1 });
      if (["arrowdown", "s"].includes(key)) setDir({ x: 0, y: 1 });
      if (["arrowleft", "a"].includes(key)) setDir({ x: -1, y: 0 });
      if (["arrowright", "d"].includes(key)) setDir({ x: 1, y: 0 });
    };

    let touchStart: Point | null = null;
    const onTouchStart = (event: TouchEvent) => {
      const t = event.changedTouches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (!touchStart) return;
      const t = event.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) setDir({ x: dx > 0 ? 1 : -1, y: 0 });
      else setDir({ x: 0, y: dy > 0 ? 1 : -1 });
    };
    const onPad = (event: Event) => {
      const dirName = (event as CustomEvent<string>).detail;
      if (dirName === "up") setDir({ x: 0, y: -1 });
      if (dirName === "down") setDir({ x: 0, y: 1 });
      if (dirName === "left") setDir({ x: -1, y: 0 });
      if (dirName === "right") setDir({ x: 1, y: 0 });
    };

    window.addEventListener("keydown", onKey);
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchend", onTouchEnd);
    window.addEventListener("trailblaze-dir", onPad);

    const drawLantern = (x: number, y: number, t: number) => {
      const bob = Math.sin(t * 4) * 2;
      glow(ctx, "#fb7185", 22);
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffd978";
      ctx.fillRect(x - 3, y - 14 + bob, 6, 4);
      ctx.fillStyle = "#fff4cc";
      ctx.beginPath();
      ctx.arc(x, y + bob, 3, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = (dt: number) => {
      ctx.save();
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
        shake -= dt;
      }
      drawArtBackdrop(ctx, art, W, H, 0.68);
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const px = x * CELL;
          const py = y * CELL;
          ctx.fillStyle = (x + y) % 2 === 0 ? "rgba(28, 42, 32, 0.42)" : "rgba(18, 28, 22, 0.5)";
          ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
          ctx.strokeStyle = "rgba(240, 180, 41, 0.08)";
          ctx.strokeRect(px + 1.5, py + 1.5, CELL - 3, CELL - 3);
        }
      }
      ctx.strokeStyle = "rgba(240, 180, 41, 0.55)";
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, W - 12, H - 12);

      petals.forEach((petal) => {
        petal.y += petal.v * dt;
        if (petal.y > H) petal.y = -4;
        ctx.fillStyle = "rgba(251, 113, 133, 0.45)";
        ctx.beginPath();
        ctx.ellipse(petal.x, petal.y, petal.s, petal.s * 1.6, 0.6, 0, Math.PI * 2);
        ctx.fill();
      });

      drawLantern(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, pulse);

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      snake.forEach((part, index) => {
        const x = part.x * CELL + CELL / 2;
        const y = part.y * CELL + CELL / 2;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      glow(ctx, "#f0b429", 20);
      ctx.strokeStyle = "#c98412";
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#ffd978";
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 244, 204, 0.85)";
      ctx.lineWidth = 3;
      ctx.stroke();

      snake.forEach((part, index) => {
        if (index === 0 || index % 2 === 1) return;
        const x = part.x * CELL + CELL / 2;
        const y = part.y * CELL + CELL / 2;
        ctx.fillStyle = "rgba(180, 40, 70, 0.55)";
        ctx.beginPath();
        ctx.ellipse(x, y, 3.2, 5.2, 0.4, 0, Math.PI * 2);
        ctx.fill();
      });

      const head = snake[0];
      const hx = head.x * CELL + CELL / 2;
      const hy = head.y * CELL + CELL / 2;
      glow(ctx, "#ffd978", 22);
      ctx.fillStyle = "#fff4cc";
      ctx.beginPath();
      ctx.ellipse(hx + dir.x * 3, hy + dir.y * 3, 12, 10, Math.atan2(dir.y, dir.x), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#1a1408";
      ctx.beginPath();
      ctx.arc(hx + dir.x * 5 - dir.y * 3.4, hy + dir.y * 5 + dir.x * 3.4, 2, 0, Math.PI * 2);
      ctx.arc(hx + dir.x * 5 + dir.y * 3.4, hy + dir.y * 5 - dir.x * 3.4, 2, 0, Math.PI * 2);
      ctx.fill();

      drawParticles(ctx, particles);
      drawFloaters(ctx, floaters, dt);
      ctx.fillStyle = "rgba(255, 244, 204, 0.9)";
      ctx.font = "700 14px sans-serif";
      ctx.fillText(`Garden ${level}`, 20, 30);
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pulse += dt;
      if (playingRef.current && alive) {
        acc += dt;
        while (acc >= step) {
          acc -= step;
          dir = queued;
          const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
          const hitWall = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS;
          const hitSelf = snake.some((part) => part.x === head.x && part.y === head.y);
          if (hitWall || hitSelf) {
            alive = false;
            shake = 0.35;
            sfx.lose();
            burst(particles, snake[0].x * CELL + CELL / 2, snake[0].y * CELL + CELL / 2, "#fb7185", 22);
            onGameOver(score);
            break;
          }
          snake = [head, ...snake];
          if (head.x === food.x && head.y === food.y) {
            eaten += 1;
            score += 10 * level;
            onScore(score);
            sfx.pickup();
            burst(particles, head.x * CELL + CELL / 2, head.y * CELL + CELL / 2, "#fb7185", 16);
            addFloater(floaters, head.x * CELL + CELL / 2, head.y * CELL, `+${10 * level}`);
            food = spawnFood(snake);
            if (eaten % 4 === 0) {
              level += 1;
              step = Math.max(0.055, step - 0.012);
              sfx.clear();
              addFloater(floaters, W / 2, 48, `Garden ${level}`);
            }
          } else {
            snake.pop();
          }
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
      window.removeEventListener("keydown", onKey);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("trailblaze-dir", onPad);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Trailblaze playfield" />;
}

function spawnFood(snake: Point[]): Point {
  while (true) {
    const food = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
    if (!snake.some((part) => part.x === food.x && part.y === food.y)) return food;
  }
}

export function TrailblazePad() {
  const send = (dir: string) =>
    window.dispatchEvent(new CustomEvent("trailblaze-dir", { detail: dir }));
  return (
    <div className="touch-bar" aria-label="Trailblaze touch controls">
      <button type="button" onClick={() => send("left")}>Left</button>
      <button type="button" onClick={() => send("up")}>Up</button>
      <button type="button" onClick={() => send("down")}>Down</button>
      <button type="button" onClick={() => send("right")}>Right</button>
    </div>
  );
}
