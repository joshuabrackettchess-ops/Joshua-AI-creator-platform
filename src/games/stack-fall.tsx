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

const COLS = 10;
const ROWS = 18;
const CELL = 24;
const PAD = 28;
const W = COLS * CELL + PAD * 2;
const H = ROWS * CELL + PAD * 2;

const SHAPES = [
  [[1, 1, 1, 1]],
  [
    [1, 1],
    [1, 1],
  ],
  [
    [0, 1, 0],
    [1, 1, 1],
  ],
  [
    [1, 0, 0],
    [1, 1, 1],
  ],
  [
    [0, 0, 1],
    [1, 1, 1],
  ],
  [
    [0, 1, 1],
    [1, 1, 0],
  ],
  [
    [1, 1, 0],
    [0, 1, 1],
  ],
];

const COLORS = ["#5eead4", "#f0b429", "#c4b5fd", "#fb7185", "#38bdf8", "#86efac", "#fdba74"];

type Piece = { shape: number[][]; x: number; y: number; color: string };

export function StackFall({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, W, H);
    if (!ctx) return;
    const art = loadArt("/art/stack-fall.jpg");

    const board = Array.from({ length: ROWS }, () => Array<string | 0>(COLS).fill(0));
    let piece = spawn();
    let score = 0;
    let lines = 0;
    let level = 1;
    let acc = 0;
    let drop = difficulty === "easy" ? 0.9 : difficulty === "hard" ? 0.48 : 0.7;
    let alive = true;
    let last = performance.now();
    let raf = 0;
    const particles: Particle[] = [];
    const floaters: Floater[] = [];
    let flash = 0;

    const collides = (next: Piece) =>
      next.shape.some((row, y) =>
        row.some((cell, x) => {
          if (!cell) return false;
          const bx = next.x + x;
          const by = next.y + y;
          return bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && board[by][bx] !== 0);
        }),
      );

    const merge = () => {
      piece.shape.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (cell && piece.y + y >= 0) board[piece.y + y][piece.x + x] = piece.color;
        });
      });
      sfx.tap();
      burst(particles, PAD + (piece.x + 1) * CELL, PAD + (piece.y + 1) * CELL, piece.color, 8);
      let cleared = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every((cell) => cell !== 0)) {
          for (let x = 0; x < COLS; x++) {
            burst(particles, PAD + x * CELL + CELL / 2, PAD + y * CELL + CELL / 2, board[y][x] as string, 4);
          }
          board.splice(y, 1);
          board.unshift(Array<string | 0>(COLS).fill(0));
          cleared += 1;
          y += 1;
        }
      }
      if (cleared) {
        const gained = ([0, 100, 250, 450, 700][cleared] ?? 700) * level;
        score += gained;
        lines += cleared;
        level = 1 + Math.floor(lines / 6);
        onScore(score);
        sfx.clear();
        flash = 0.18;
        addFloater(floaters, W / 2, 40, `+${gained}`);
        drop = Math.max(0.16, drop - 0.03 * cleared);
      }
      piece = spawn();
      if (collides(piece)) {
        alive = false;
        sfx.lose();
        onGameOver(score);
      }
    };

    const rotate = () => {
      const rotated = piece.shape[0].map((_, i) => piece.shape.map((row) => row[i]).reverse());
      const next = { ...piece, shape: rotated };
      if (!collides(next)) piece = next;
    };

    const onKey = (event: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(event.key)) {
        event.preventDefault();
      }
      if (!playingRef.current || !alive) return;
      if (event.key === "ArrowLeft") {
        const next = { ...piece, x: piece.x - 1 };
        if (!collides(next)) piece = next;
      }
      if (event.key === "ArrowRight") {
        const next = { ...piece, x: piece.x + 1 };
        if (!collides(next)) piece = next;
      }
      if (event.key === "ArrowDown") {
        const next = { ...piece, y: piece.y + 1 };
        if (!collides(next)) piece = next;
        else merge();
      }
      if (event.key === "ArrowUp" || event.key.toLowerCase() === "x") rotate();
      if (event.key === " ") {
        event.preventDefault();
        while (!collides({ ...piece, y: piece.y + 1 })) piece = { ...piece, y: piece.y + 1 };
        merge();
      }
    };

    const onPad = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      const fake = { key: "", preventDefault() {} } as KeyboardEvent;
      if (action === "left") onKey({ ...fake, key: "ArrowLeft" });
      if (action === "right") onKey({ ...fake, key: "ArrowRight" });
      if (action === "rotate") onKey({ ...fake, key: "ArrowUp" });
      if (action === "drop") onKey({ ...fake, key: " " });
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("stack-pad", onPad);

    const drawGem = (x: number, y: number, color: string, ghost = false) => {
      const px = PAD + x * CELL + 2;
      const py = PAD + y * CELL + 2;
      if (ghost) {
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        roundRect(ctx, px, py, CELL - 4, CELL - 4, 5);
        ctx.stroke();
        return;
      }
      const g = ctx.createLinearGradient(px, py, px + CELL, py + CELL);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.2, color);
      g.addColorStop(1, "#120814");
      glow(ctx, color, 14);
      ctx.fillStyle = g;
      roundRect(ctx, px, py, CELL - 4, CELL - 4, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.moveTo(px + 3, py + 8);
      ctx.lineTo(px + (CELL - 4) / 2, py + 3);
      ctx.lineTo(px + CELL - 8, py + 8);
      ctx.lineTo(px + (CELL - 4) / 2, py + CELL - 8);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.moveTo(px + 5, py + 5);
      ctx.lineTo(px + 11, py + 5);
      ctx.lineTo(px + 5, py + 11);
      ctx.fill();
    };

    const draw = (dt: number) => {
      drawArtBackdrop(ctx, art, W, H, 0.58);
      ctx.fillStyle = "rgba(8, 10, 18, 0.52)";
      roundRect(ctx, 12, 12, W - 24, H - 24, 16);
      ctx.fill();
      ctx.strokeStyle = "rgba(240, 180, 41, 0.45)";
      ctx.lineWidth = 4;
      roundRect(ctx, 12, 12, W - 24, H - 24, 16);
      ctx.stroke();

      let ghostY = piece.y;
      while (!collides({ ...piece, y: ghostY + 1 })) ghostY += 1;
      board.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (!cell) return;
          drawGem(x, y, cell);
        });
      });
      piece.shape.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (!cell) return;
          drawGem(piece.x + x, ghostY + y, piece.color, true);
          drawGem(piece.x + x, piece.y + y, piece.color);
        });
      });
      if (flash > 0) {
        ctx.fillStyle = `rgba(255, 244, 204, ${flash})`;
        ctx.fillRect(PAD, PAD, COLS * CELL, ROWS * CELL);
        flash -= dt;
      }
      drawParticles(ctx, particles);
      drawFloaters(ctx, floaters, dt);
      ctx.fillStyle = "#fff4cc";
      ctx.font = "700 13px sans-serif";
      ctx.fillText(`Lv ${level}`, 20, 24);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playingRef.current && alive) {
        acc += dt;
        if (acc >= drop) {
          acc = 0;
          const next = { ...piece, y: piece.y + 1 };
          if (!collides(next)) piece = next;
          else merge();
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
      window.removeEventListener("stack-pad", onPad);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Stack Fall playfield" />;
}

function spawn(): Piece {
  const index = Math.floor(Math.random() * SHAPES.length);
  return {
    shape: SHAPES[index].map((row) => [...row]),
    x: 3,
    y: 0,
    color: COLORS[index],
  };
}

export function StackPad() {
  const send = (action: string) =>
    window.dispatchEvent(new CustomEvent("stack-pad", { detail: action }));
  return (
    <div className="touch-bar" aria-label="Stack Fall touch controls">
      <button type="button" onClick={() => send("left")}>
        Left
      </button>
      <button type="button" onClick={() => send("right")}>
        Right
      </button>
      <button type="button" onClick={() => send("rotate")}>
        Rotate
      </button>
      <button type="button" onClick={() => send("drop")}>
        Drop
      </button>
    </div>
  );
}
