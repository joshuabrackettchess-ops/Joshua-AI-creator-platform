"use client";

import { useEffect, useRef } from "react";
import { setupCanvas } from "@/games/canvas";
import { burst, drawParticles, glow, stepParticles, type Particle } from "@/games/fx";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const COLS = 24;
const ROWS = 16;
const CELL = 24;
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

    let snake: Point[] = [
      { x: 8, y: 8 },
      { x: 7, y: 8 },
      { x: 6, y: 8 },
    ];
    let dir: Point = { x: 1, y: 0 };
    let queued: Point = dir;
    let food: Point = spawnFood(snake);
    let score = 0;
    let acc = 0;
    let step = difficulty === "easy" ? 0.18 : difficulty === "hard" ? 0.1 : 0.14;
    const particles: Particle[] = [];
    let alive = true;
    let last = performance.now();
    let raf = 0;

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

    const draw = () => {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#10182a");
      bg.addColorStop(1, "#070b14");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(240,180,41,0.07)";
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, H);
        ctx.stroke();
      }
      glow(ctx, "#fb7185", 18);
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      snake.forEach((part, index) => {
        glow(ctx, index === 0 ? "#ffd978" : "#f0b429", index === 0 ? 16 : 8);
        ctx.fillStyle = index === 0 ? "#ffd978" : "#f0b429";
        ctx.beginPath();
        ctx.roundRect(part.x * CELL + 3, part.y * CELL + 3, CELL - 6, CELL - 6, 7);
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      drawParticles(ctx, particles);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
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
            sfx.lose();
            onGameOver(score);
            break;
          }
          snake = [head, ...snake];
          if (head.x === food.x && head.y === food.y) {
            score += 10;
            onScore(score);
            sfx.pickup();
            burst(particles, head.x * CELL + CELL / 2, head.y * CELL + CELL / 2, "#fb7185", 12);
            food = spawnFood(snake);
            step = Math.max(0.06, step - 0.004);
          } else {
            snake.pop();
          }
        }
      }
      stepParticles(particles, dt);
      draw();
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

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      aria-label="Trailblaze playfield"
    />
  );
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
      <button type="button" onClick={() => send("left")}>
        Left
      </button>
      <button type="button" onClick={() => send("up")}>
        Up
      </button>
      <button type="button" onClick={() => send("down")}>
        Down
      </button>
      <button type="button" onClick={() => send("right")}>
        Right
      </button>
    </div>
  );
}
