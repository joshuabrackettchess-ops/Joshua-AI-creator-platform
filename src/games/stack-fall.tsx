"use client";

import { useEffect, useRef } from "react";
import { setupCanvas } from "@/games/canvas";
import { glow } from "@/games/fx";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const COLS = 10;
const ROWS = 18;
const CELL = 22;
const W = COLS * CELL;
const H = ROWS * CELL;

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

    const board = Array.from({ length: ROWS }, () => Array<string | 0>(COLS).fill(0));
    let piece = spawn();
    let score = 0;
    let acc = 0;
    let drop = difficulty === "easy" ? 0.9 : difficulty === "hard" ? 0.48 : 0.7;
    let alive = true;
    let last = performance.now();
    let raf = 0;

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
      let cleared = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every((cell) => cell !== 0)) {
          board.splice(y, 1);
          board.unshift(Array<string | 0>(COLS).fill(0));
          cleared += 1;
          y += 1;
        }
      }
      if (cleared) {
        score += [0, 100, 250, 450, 700][cleared] ?? 700;
        onScore(score);
        sfx.clear();
        drop = Math.max(0.18, drop - 0.03 * cleared);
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

    const draw = () => {
      ctx.fillStyle = "#08101c";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, H);
        ctx.stroke();
      }
      let ghostY = piece.y;
      while (!collides({ ...piece, y: ghostY + 1 })) ghostY += 1;
      board.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (!cell) return;
          glow(ctx, cell, 8);
          ctx.fillStyle = cell;
          ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
        });
      });
      ctx.shadowBlur = 0;
      piece.shape.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (!cell) return;
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fillRect((piece.x + x) * CELL + 1, (ghostY + y) * CELL + 1, CELL - 2, CELL - 2);
          glow(ctx, piece.color, 10);
          ctx.fillStyle = piece.color;
          ctx.fillRect((piece.x + x) * CELL + 1, (piece.y + y) * CELL + 1, CELL - 2, CELL - 2);
        });
      });
      ctx.shadowBlur = 0;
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
      draw();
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
