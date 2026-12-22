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

const W = 720;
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
    const art = loadArt("/art/kite-drift.jpg");

    const kite = { x: 180, y: H / 2, vy: 0 };
    let gates: Gate[] = [
      { x: 520, gap: 220, passed: false },
      { x: 780, gap: 280, passed: false },
    ];
    let score = 0;
    let alive = true;
    let last = performance.now();
    let raf = 0;
    let pulse = 0;
    const particles: Particle[] = [];
    const floaters: Floater[] = [];
    const clouds = Array.from({ length: 6 }, (_, i) => ({
      x: i * 90,
      y: 40 + (i % 3) * 50,
      w: 70 + (i % 3) * 20,
    }));
    const gapHalf = difficulty === "easy" ? 82 : difficulty === "hard" ? 58 : 70;

    const lift = () => {
      if (!playingRef.current || !alive) return;
      kite.vy = difficulty === "hard" ? -250 : -280;
      sfx.tap();
      burst(particles, kite.x - 10, kite.y + 10, "#fb7185", 6);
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

    const drawGate = (gate: Gate) => {
      const topH = gate.gap - gapHalf;
      const botY = gate.gap + gapHalf;
      const drawPillar = (y: number, h: number) => {
        const gold = ctx.createLinearGradient(gate.x, 0, gate.x + 62, 0);
        gold.addColorStop(0, "#6b4a12");
        gold.addColorStop(0.35, "#ffd978");
        gold.addColorStop(0.7, "#f0b429");
        gold.addColorStop(1, "#8a5a10");
        glow(ctx, "#f0b429", 12);
        ctx.fillStyle = gold;
        ctx.fillRect(gate.x, y, 62, h);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#3a2410";
        ctx.fillRect(gate.x + 10, y + 8, 8, Math.max(0, h - 16));
        ctx.fillRect(gate.x + 44, y + 8, 8, Math.max(0, h - 16));
        ctx.strokeStyle = "rgba(255, 244, 204, 0.55)";
        ctx.lineWidth = 1.5;
        for (let yy = y + 16; yy < y + h - 12; yy += 18) {
          ctx.beginPath();
          ctx.moveTo(gate.x + 20, yy);
          ctx.quadraticCurveTo(gate.x + 31, yy + 8, gate.x + 42, yy);
          ctx.stroke();
        }
      };
      drawPillar(0, topH);
      drawPillar(botY, H - botY);
      ctx.fillStyle = "#ffd978";
      ctx.beginPath();
      ctx.moveTo(gate.x - 8, topH);
      ctx.lineTo(gate.x + 31, topH - 22);
      ctx.lineTo(gate.x + 70, topH);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(gate.x - 10, topH - 8, 82, 10);
      ctx.beginPath();
      ctx.moveTo(gate.x - 8, botY);
      ctx.lineTo(gate.x + 31, botY + 22);
      ctx.lineTo(gate.x + 70, botY);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(gate.x - 10, botY, 82, 10);
    };

    const draw = (dt: number) => {
      drawArtBackdrop(ctx, art, W, H, 0.28);
      clouds.forEach((cloud) => {
        cloud.x -= 12 * dt;
        if (cloud.x < -cloud.w) cloud.x = W + 20;
        ctx.fillStyle = "rgba(255, 220, 200, 0.16)";
        ctx.beginPath();
        ctx.ellipse(cloud.x, cloud.y, cloud.w, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      gates.forEach(drawGate);

      ctx.save();
      ctx.translate(kite.x, kite.y);
      ctx.rotate(Math.max(-0.55, Math.min(0.65, kite.vy / 500)));
      ctx.strokeStyle = "rgba(251, 113, 133, 0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 10);
      for (let i = 1; i <= 6; i++) {
        ctx.lineTo(-8 - i * 8, 10 + Math.sin(pulse * 8 + i) * 6 + i * 4);
      }
      ctx.stroke();
      glow(ctx, "#fb7185", 18);
      ctx.fillStyle = "#be123c";
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(24, 0);
      ctx.lineTo(0, 22);
      ctx.lineTo(-24, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(24, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#9f1239";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 22);
      ctx.lineTo(-24, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#fecdd3";
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(0, 22);
      ctx.moveTo(-24, 0);
      ctx.lineTo(24, 0);
      ctx.stroke();
      ctx.restore();

      drawParticles(ctx, particles);
      drawFloaters(ctx, floaters, dt);
      ctx.fillStyle = "#fff4cc";
      ctx.font = "700 14px sans-serif";
      ctx.fillText(`Gates ${score}`, 16, 28);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      pulse += dt;
      if (playingRef.current && alive) {
        kite.vy += 780 * dt;
        kite.y += kite.vy * dt;
        const pace =
          (difficulty === "easy" ? 120 : difficulty === "hard" ? 190 : 150) + score * 4;
        gates = gates.map((gate) => ({ ...gate, x: gate.x - pace * dt }));
        if (gates[0] && gates[0].x < -60) {
          gates.shift();
          gates.push({
            x: (gates[gates.length - 1]?.x ?? 500) + 260,
            gap: 150 + Math.random() * 240,
            passed: false,
          });
        }
        gates.forEach((gate) => {
          const inX = kite.x + 18 > gate.x && kite.x - 18 < gate.x + 62;
          const inGap = kite.y > gate.gap - gapHalf && kite.y < gate.gap + gapHalf;
          if (inX && !inGap) {
            alive = false;
            sfx.lose();
            burst(particles, kite.x, kite.y, "#fb7185", 20);
            onGameOver(score);
          }
          if (!gate.passed && gate.x + 62 < kite.x) {
            gate.passed = true;
            score += 1;
            onScore(score);
            sfx.pickup();
            addFloater(floaters, kite.x, kite.y - 24, "+1");
            burst(particles, kite.x, kite.y, "#ffd978", 10);
          }
        });
        if (kite.y < 16 || kite.y > H - 16) {
          alive = false;
          sfx.lose();
          onGameOver(score);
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
      canvas.removeEventListener("pointerdown", onPointer);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Kite Drift playfield" />;
}
