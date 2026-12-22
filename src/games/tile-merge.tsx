"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

type Board = number[][];

function empty(): Board {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function spawn(board: Board, hard = false): Board {
  const spots: [number, number][] = [];
  board.forEach((row, y) =>
    row.forEach((cell, x) => {
      if (!cell) spots.push([y, x]);
    }),
  );
  if (!spots.length) return board;
  const [y, x] = spots[Math.floor(Math.random() * spots.length)];
  const next = board.map((row) => [...row]);
  next[y][x] = Math.random() < (hard ? 0.7 : 0.9) ? 2 : 4;
  return next;
}

function slide(row: number[]): { row: number[]; gained: number } {
  const compact = row.filter(Boolean);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < compact.length; i++) {
    if (compact[i] === compact[i + 1]) {
      const merged = compact[i] * 2;
      out.push(merged);
      gained += merged;
      i += 1;
    } else {
      out.push(compact[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained };
}

function rotate(board: Board): Board {
  return board[0].map((_, x) => board.map((row) => row[x]).reverse());
}

function move(board: Board, dir: "left" | "right" | "up" | "down") {
  let work = board.map((row) => [...row]);
  const turns = { left: 0, up: 1, right: 2, down: 3 }[dir];
  for (let i = 0; i < turns; i++) work = rotate(work);
  let gained = 0;
  work = work.map((row) => {
    const result = slide(row);
    gained += result.gained;
    return result.row;
  });
  for (let i = 0; i < (4 - turns) % 4; i++) work = rotate(work);
  const changed = JSON.stringify(work) !== JSON.stringify(board);
  return { board: work, gained, changed };
}

function stuck(board: Board) {
  return (["left", "right", "up", "down"] as const).every(
    (dir) => !move(board, dir).changed,
  );
}

function highest(board: Board) {
  return board.flat().reduce((max, cell) => Math.max(max, cell), 0);
}

export function TileMerge({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const [board, setBoard] = useState<Board>(() => empty());
  const [flash, setFlash] = useState(false);
  const [goal, setGoal] = useState(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const boardRef = useRef(board);
  boardRef.current = board;
  const scoreRef = useRef(0);
  const goalRef = useRef(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const target = difficulty === "easy" ? 1024 : 2048;

  useEffect(() => {
    const hard = difficulty === "hard";
    const start = spawn(spawn(empty(), hard), hard);
    boardRef.current = start;
    setBoard(start);
    scoreRef.current = 0;
    goalRef.current = false;
    setGoal(false);
    setFlash(false);
    onScore(0);
  }, [resetKey, difficulty, onScore]);

  const apply = (dir: "left" | "right" | "up" | "down") => {
    if (!playingRef.current) return;
    const result = move(boardRef.current, dir);
    if (!result.changed) return;
    const next = spawn(result.board, difficulty === "hard");
    const total = scoreRef.current + result.gained;
    if (result.gained) {
      sfx.pickup();
      setFlash(true);
      window.setTimeout(() => setFlash(false), 180);
    } else sfx.tap();
    boardRef.current = next;
    scoreRef.current = total;
    setBoard(next);
    onScore(total);
    if (!goalRef.current && highest(next) >= target) {
      goalRef.current = true;
      setGoal(true);
      sfx.win();
    }
    if (stuck(next)) {
      sfx.lose();
      onGameOver(total);
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const map: Record<string, "left" | "right" | "up" | "down"> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
        a: "left",
        d: "right",
        w: "up",
        s: "down",
      };
      const dir = map[event.key] ?? map[event.key.toLowerCase()];
      if (!dir) return;
      event.preventDefault();
      apply(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className={`dom-game merge-board${flash ? " flash" : ""}`}
      onTouchStart={(event) => {
        const t = event.changedTouches[0];
        touch.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(event) => {
        if (!touch.current) return;
        const t = event.changedTouches[0];
        const dx = t.clientX - touch.current.x;
        const dy = t.clientY - touch.current.y;
        if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) apply(dx > 0 ? "right" : "left");
        else apply(dy > 0 ? "down" : "up");
      }}
    >
      <p className="board-hud">
        Highest {highest(board) || 0} · Goal {target}
        {goal ? " · Lantern lit" : ""}
      </p>
      <div className="merge-grid" aria-label="Tile Merge board">
        {board.flat().map((cell, index) => (
          <div key={index} className="merge-cell" data-v={cell || undefined}>
            {cell || ""}
          </div>
        ))}
      </div>
    </div>
  );
}
