"use client";

import { useEffect, useRef } from "react";
import { setupCanvas } from "@/games/canvas";
import { burst, drawParticles, glow, stepParticles, type Particle } from "@/games/fx";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const W = 640;
const H = 400;

type Rock = { x: number; y: number; vx: number; vy: number; r: number };
type Shot = { x: number; y: number; vx: number; vy: number; life: number };

export function OrbitDodge({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, W, H);
    if (!ctx) return;

    const ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 };
    const startCount = difficulty === "easy" ? 4 : difficulty === "hard" ? 7 : 5;
    let rocks: Rock[] = spawnRocks(startCount);
    let shots: Shot[] = [];
    const particles: Particle[] = [];
    let score = 0;
    let lives = difficulty === "easy" ? 4 : 3;
    let invuln = 0;
    let last = performance.now();
    let raf = 0;
    const keys = new Set<string>();
    let fireCool = 0;
    const stars = Array.from({ length: 50 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: Math.random() * 1.6 + 0.4,
    }));

    const wrap = (value: number, max: number) => (value + max) % max;

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      keys.add(key);
      if ([" ", "arrowleft", "arrowright", "arrowup", "a", "d", "w"].includes(event.key) || ["a", "d", "w"].includes(key)) {
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const onPad = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      if (action === "left") keys.add("arrowleft");
      if (action === "right") keys.add("arrowright");
      if (action === "thrust") keys.add("arrowup");
      if (action === "fire") keys.add(" ");
    };
    const onPadUp = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      if (action === "left") keys.delete("arrowleft");
      if (action === "right") keys.delete("arrowright");
      if (action === "thrust") keys.delete("arrowup");
      if (action === "fire") keys.delete(" ");
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("orbit-pad", onPad);
    window.addEventListener("orbit-pad-up", onPadUp);

    const draw = () => {
      ctx.fillStyle = "#070b16";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      stars.forEach((star) => ctx.fillRect(star.x, star.y, star.s, star.s));
      rocks.forEach((rock) => {
        glow(ctx, "#94a3b8", 8);
        ctx.beginPath();
        ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      ctx.shadowBlur = 0;
      glow(ctx, "#ffd978", 10);
      ctx.fillStyle = "#ffd978";
      shots.forEach((shot) => {
        ctx.beginPath();
        ctx.arc(shot.x, shot.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.a);
      glow(ctx, invuln > 0 ? "#5eead4" : "#f0b429", 14);
      ctx.strokeStyle = invuln > 0 ? "#5eead4" : "#f0b429";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, 8);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, -8);
      ctx.closePath();
      ctx.stroke();
      if (keys.has("arrowup") || keys.has("w")) {
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-18, 4);
        ctx.lineTo(-18, -4);
        ctx.fill();
      }
      ctx.restore();
      ctx.shadowBlur = 0;
      drawParticles(ctx, particles);
      ctx.fillStyle = "#b7ad98";
      ctx.font = "14px sans-serif";
      ctx.fillText(`Hull ${lives}`, 16, 22);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (playingRef.current && lives > 0) {
        if (keys.has("arrowleft") || keys.has("a")) ship.a -= 3.2 * dt;
        if (keys.has("arrowright") || keys.has("d")) ship.a += 3.2 * dt;
        if (keys.has("arrowup") || keys.has("w")) {
          ship.vx += Math.cos(ship.a) * 220 * dt;
          ship.vy += Math.sin(ship.a) * 220 * dt;
        }
        ship.vx *= 0.99;
        ship.vy *= 0.99;
        ship.x = wrap(ship.x + ship.vx * dt, W);
        ship.y = wrap(ship.y + ship.vy * dt, H);
        fireCool -= dt;
        if ((keys.has(" ") || keys.has("space")) && fireCool <= 0) {
          shots.push({
            x: ship.x,
            y: ship.y,
            vx: Math.cos(ship.a) * 360,
            vy: Math.sin(ship.a) * 360,
            life: 0.9,
          });
          fireCool = 0.22;
          sfx.tap();
        }
        shots = shots
          .map((shot) => ({
            ...shot,
            x: wrap(shot.x + shot.vx * dt, W),
            y: wrap(shot.y + shot.vy * dt, H),
            life: shot.life - dt,
          }))
          .filter((shot) => shot.life > 0);
        rocks = rocks.map((rock) => ({
          ...rock,
          x: wrap(rock.x + rock.vx * dt, W),
          y: wrap(rock.y + rock.vy * dt, H),
        }));
        const spawned: Rock[] = [];
        shots.forEach((shot) => {
          rocks.forEach((rock) => {
            if (rock.r <= 0) return;
            const dx = shot.x - rock.x;
            const dy = shot.y - rock.y;
            if (dx * dx + dy * dy < rock.r * rock.r) {
              shot.life = 0;
              burst(particles, rock.x, rock.y, "#cbd5e1", 12);
              sfx.hit();
              score += rock.r > 18 ? 20 : 35;
              onScore(score);
              if (rock.r > 18) {
                spawned.push(
                  { x: rock.x, y: rock.y, vx: rock.vx + 40, vy: rock.vy - 30, r: rock.r * 0.55 },
                  { x: rock.x, y: rock.y, vx: rock.vx - 35, vy: rock.vy + 28, r: rock.r * 0.55 },
                );
              }
              rock.r = 0;
            }
          });
        });
        rocks = rocks.filter((rock) => rock.r > 0).concat(spawned);
        if (rocks.length === 0) rocks = spawnRocks(startCount + 1);
        invuln = Math.max(0, invuln - dt);
        rocks.forEach((rock) => {
          const dx = ship.x - rock.x;
          const dy = ship.y - rock.y;
          if (invuln <= 0 && dx * dx + dy * dy < (rock.r + 10) ** 2) {
            lives -= 1;
            invuln = 1.4;
            sfx.hit();
            ship.x = W / 2;
            ship.y = H / 2;
            ship.vx = 0;
            ship.vy = 0;
            if (lives <= 0) {
              sfx.lose();
              onGameOver(score);
            }
          }
        });
      }
      stepParticles(particles, dt);
      draw();
      raf = requestAnimationFrame(tick);
    };

    onScore(0);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("orbit-pad", onPad);
      window.removeEventListener("orbit-pad-up", onPadUp);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Orbit Dodge playfield" />;
}

function spawnRocks(count: number): Rock[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 80,
    vy: (Math.random() - 0.5) * 80,
    r: 18 + Math.random() * 16,
  }));
}

export function OrbitPad() {
  const down = (action: string) =>
    window.dispatchEvent(new CustomEvent("orbit-pad", { detail: action }));
  const up = (action: string) =>
    window.dispatchEvent(new CustomEvent("orbit-pad-up", { detail: action }));
  const hold = (action: string, label: string) => (
    <button
      type="button"
      onPointerDown={() => down(action)}
      onPointerUp={() => up(action)}
      onPointerLeave={() => up(action)}
    >
      {label}
    </button>
  );
  return (
    <div className="touch-bar" aria-label="Orbit Dodge touch controls">
      {hold("left", "Rotate L")}
      {hold("right", "Rotate R")}
      {hold("thrust", "Thrust")}
      {hold("fire", "Fire")}
    </div>
  );
}
