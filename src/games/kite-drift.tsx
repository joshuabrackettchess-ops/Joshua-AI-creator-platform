"use client";

import { useEffect, useRef } from "react";
import { setupCanvas } from "@/games/canvas";
import { glow } from "@/games/fx";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const W = 420;
const H = 560;

type Gate = { x: number; gap: number; passed: boolean };

export function KiteDrift({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, W, H);
    if (!ctx) return;

    const kite = { x: 120, y: H / 2, vy: 0 };
    let gates: Gate[] = [
      { x: 420, gap: 220, passed: false },
      { x: 640, gap: 280, passed: false },
    ];
    let score = 0;
    let alive = true;
    let last = performance.now();
    let raf = 0;

    const lift = () => {
      if (!playingRef.current || !alive) return;
        kite.vy = difficulty === "hard" ? -250 : -280;
      sfx.tap();
    };

    const onKey = (event: KeyboardEvent) => {
      if ([" ", "ArrowUp", "w", "W"].includes(event.key)) {
        event.preventDefault();
        lift();
      }
    };
    const onPointer = () => lift();

    window.addEventListener("keydown", onKey);
    canvas.addEventListener("pointerdown", onPointer);

    const draw = () => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#13203a");
      sky.addColorStop(1, "#0b1220");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      gates.forEach((gate) => {
        glow(ctx, "#f0b429", 12);
        ctx.fillStyle = "#f0b429";
        ctx.fillRect(gate.x, 0, 46, gate.gap - 70);
        ctx.fillRect(gate.x, gate.gap + 70, 46, H);
      });
      ctx.shadowBlur = 0;
      ctx.save();
      ctx.translate(kite.x, kite.y);
      ctx.rotate(Math.max(-0.5, Math.min(0.6, kite.vy / 500)));
      glow(ctx, "#fb7185", 16);
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (playingRef.current && alive) {
        kite.vy += 780 * dt;
        kite.y += kite.vy * dt;
        const pace = difficulty === "easy" ? 120 : difficulty === "hard" ? 190 : 150;
        gates = gates.map((gate) => ({ ...gate, x: gate.x - pace * dt }));
        if (gates[0] && gates[0].x < -50) {
          gates.shift();
          gates.push({
            x: (gates[gates.length - 1]?.x ?? 300) + 220,
            gap: 140 + Math.random() * 240,
            passed: false,
          });
        }
        gates.forEach((gate) => {
          const inX = kite.x + 16 > gate.x && kite.x - 16 < gate.x + 46;
          const inGap = kite.y > gate.gap - 70 && kite.y < gate.gap + 70;
          if (inX && !inGap) {
            alive = false;
            sfx.lose();
            onGameOver(score);
          }
          if (!gate.passed && gate.x + 46 < kite.x) {
            gate.passed = true;
            score += 1;
            onScore(score);
            sfx.pickup();
          }
        });
        if (kite.y < 12 || kite.y > H - 12) {
          alive = false;
          sfx.lose();
          onGameOver(score);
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
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Kite Drift playfield" />;
}
