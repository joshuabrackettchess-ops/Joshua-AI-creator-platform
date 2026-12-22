"use client";

import { useEffect, useMemo, useState } from "react";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const SIZE = 9;

type Cell = {
  mine: boolean;
  open: boolean;
  flag: boolean;
  near: number;
};

function neighbors(index: number) {
  const x = index % SIZE;
  const y = Math.floor(index / SIZE);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) out.push(ny * SIZE + nx);
    }
  }
  return out;
}

function plant(safe: number, mines: number): Cell[] {
  const cells: Cell[] = Array.from({ length: SIZE * SIZE }, () => ({
    mine: false,
    open: false,
    flag: false,
    near: 0,
  }));
  let placed = 0;
  while (placed < mines) {
    const index = Math.floor(Math.random() * cells.length);
    if (index === safe || cells[index].mine) continue;
    cells[index].mine = true;
    placed += 1;
  }
  cells.forEach((cell, index) => {
    cell.near = neighbors(index).filter((n) => cells[n].mine).length;
  });
  return cells;
}

export function LanternSweep({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const mines = difficulty === "easy" ? 8 : difficulty === "hard" ? 14 : 10;
  const [cells, setCells] = useState<Cell[] | null>(null);
  const [flagMode, setFlagMode] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [flash, setFlash] = useState<number | null>(null);

  useEffect(() => {
    setCells(null);
    setFlagMode(false);
    setStartedAt(null);
    setFlash(null);
    onScore(0);
  }, [resetKey, onScore]);

  const remaining = useMemo(() => {
    if (!cells) return mines;
    return mines - cells.filter((cell) => cell.flag).length;
  }, [cells, mines]);

  const reveal = (index: number, current: Cell[]) => {
    const next = current.map((cell) => ({ ...cell }));
    const stack = [index];
    while (stack.length) {
      const i = stack.pop()!;
      const cell = next[i];
      if (cell.open || cell.flag) continue;
      cell.open = true;
      if (!cell.mine && cell.near === 0) stack.push(...neighbors(i));
    }
    return next;
  };

  const finishScore = () => {
    const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
    return Math.max(50, 400 - elapsed * 4 + mines * 8);
  };

  const openCell = (index: number) => {
    if (!playing) return;
    let current = cells;
    if (!current) {
      current = plant(index, mines);
      setStartedAt(Date.now());
    }
    if (flagMode) {
      if (current[index].open) return;
      const next = current.map((cell, i) =>
        i === index ? { ...cell, flag: !cell.flag } : cell,
      );
      setCells(next);
      sfx.tap();
      return;
    }
    if (current[index].flag || current[index].open) return;
    if (current[index].mine) {
      const next = current.map((cell) => ({ ...cell, open: cell.open || cell.mine }));
      setCells(next);
      sfx.lose();
      onGameOver(0);
      return;
    }
    const next = reveal(index, current);
    setCells(next);
    setFlash(index);
    window.setTimeout(() => setFlash(null), 180);
    const opened = next.filter((cell) => cell.open && !cell.mine).length;
    onScore(opened * 5);
    sfx.tap();
    if (opened === SIZE * SIZE - mines) {
      sfx.win();
      onGameOver(finishScore());
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "f") return;
      setFlagMode((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const flagCell = (index: number) => {
    if (!playing) return;
    const current = cells ?? plant(-1, mines);
    if (current[index].open) return;
    setCells(
      current.map((cell, i) => (i === index ? { ...cell, flag: !cell.flag } : cell)),
    );
    sfx.tap();
  };

  return (
    <div className="dom-game sweep-board">
      <div className="touch-bar">
        <button type="button" onClick={() => setFlagMode((value) => !value)}>
          {flagMode ? "Flag mode on" : "Flag mode off"}
        </button>
        <span className="board-hud">Sparks left {remaining}</span>
      </div>
      <div className="sweep-grid" role="grid" aria-label="Lantern Sweep board">
        {(cells ?? Array.from({ length: SIZE * SIZE }, () => null)).map((cell, index) => (
          <button
            key={index}
            type="button"
            className={`sweep-cell${cell?.open ? " open" : ""}${cell?.flag ? " flagged" : ""}${flash === index ? " lit" : ""}`}
            onClick={() => openCell(index)}
            onContextMenu={(event) => {
              event.preventDefault();
              flagCell(index);
            }}
          >
            {cell?.flag
              ? "⚑"
              : cell?.open
                ? cell.mine
                  ? "✸"
                  : cell.near || ""
                : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
