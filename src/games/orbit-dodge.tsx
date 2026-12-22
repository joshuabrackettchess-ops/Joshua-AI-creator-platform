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

const W = 640;
const H = 400;

type Rock = { x: number; y: number; vx: number; vy: number; r: number; spin: number; rot: number };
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
    const art = loadArt("/art/orbit-dodge.jpg");

    const ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 };
    const startCount = difficulty === "easy" ? 4 : difficulty === "hard" ? 7 : 5;
    let rocks: Rock[] = spawnRocks(startCount);
    let shots: Shot[] = [];
    const particles: Particle[] = [];
    const floaters: Floater[] = [];
    let score = 0;
    let wave = 1;
    let lives = difficulty === "easy" ? 4 : 3;
    let invuln = 0;
    let last = performance.now();
    let raf = 0;
    const keys = new Set<string>();
    let fireCool = 0;
    const stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: Math.random() * 1.8 + 0.4,
      tw: Math.random() * Math.PI * 2,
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

    const drawRock = (rock: Rock) => {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.rot);
      const shade = ctx.createRadialGradient(-rock.r * 0.3, -rock.r * 0.3, 2, 0, 0, rock.r);
      shade.addColorStop(0, "#94a3b8");
      shade.addColorStop(0.55, "#475569");
      shade.addColorStop(1, "#1e293b");
      ctx.fillStyle = shade;
      ctx.beginPath();
      const bumps = 8;
      for (let i = 0; i < bumps; i++) {
        const a = (Math.PI * 2 * i) / bumps;
        const rr = rock.r * (0.78 + ((i * 17) % 5) * 0.05);
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(203, 213, 225, 0.35)";
      ctx.stroke();
      ctx.restore();
    };

    const draw = (dt: number) => {
      drawArtBackdrop(ctx, art, W, H, 0.7);
      stars.forEach((star) => {
        star.tw += dt * 3;
        ctx.globalAlpha = 0.35 + Math.sin(star.tw) * 0.25;
        ctx.fillStyle = "#fff";
        ctx.fillRect(star.x, star.y, star.s, star.s);
      });
      ctx.globalAlpha = 1;
      rocks.forEach(drawRock);
      glow(ctx, "#ffd978", 12);
      ctx.fillStyle = "#ffd978";
      shots.forEach((shot) => {
        ctx.beginPath();
        ctx.arc(shot.x, shot.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.a);
      ctx.scale(2.15, 2.15);
      const hull = ctx.createLinearGradient(-14, 0, 20, 0);
      hull.addColorStop(0, "#8a5a10");
      hull.addColorStop(0.45, invuln > 0 ? "#5eead4" : "#f0b429");
      hull.addColorStop(1, "#fff4cc");
      glow(ctx, invuln > 0 ? "#5eead4" : "#f0b429", 16);
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(4, 7);
      ctx.lineTo(-8, 14);
      ctx.lineTo(-4, 4);
      ctx.lineTo(-14, 6);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, -6);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-8, -14);
      ctx.lineTo(4, -7);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,244,204,0.7)";
      ctx.stroke();
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.ellipse(4, 0, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (keys.has("arrowup") || keys.has("w")) {
        glow(ctx, "#fb7185", 16);
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-26 - Math.random() * 6, 5);
        ctx.lineTo(-26 - Math.random() * 6, -5);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
      drawParticles(ctx, particles);
      drawFloaters(ctx, floaters, dt);
      ctx.fillStyle = "#f7f0e2";
      ctx.font = "700 14px sans-serif";
      ctx.fillText(`Hull ${lives}`, 16, 24);
      ctx.fillText(`Wave ${wave}`, W - 78, 24);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (playingRef.current && lives > 0) {
        if (keys.has("arrowleft") || keys.has("a")) ship.a -= 3.4 * dt;
        if (keys.has("arrowright") || keys.has("d")) ship.a += 3.4 * dt;
        if (keys.has("arrowup") || keys.has("w")) {
          ship.vx += Math.cos(ship.a) * 240 * dt;
          ship.vy += Math.sin(ship.a) * 240 * dt;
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
            vx: Math.cos(ship.a) * 380,
            vy: Math.sin(ship.a) * 380,
            life: 0.9,
          });
          fireCool = 0.2;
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
          rot: rock.rot + rock.spin * dt,
        }));
        const spawned: Rock[] = [];
        shots.forEach((shot) => {
          rocks.forEach((rock) => {
            if (rock.r <= 0) return;
            const dx = shot.x - rock.x;
            const dy = shot.y - rock.y;
            if (dx * dx + dy * dy < rock.r * rock.r) {
              shot.life = 0;
              burst(particles, rock.x, rock.y, "#cbd5e1", 14);
              sfx.hit();
              const gained = rock.r > 18 ? 20 : 35;
              score += gained;
              onScore(score);
              addFloater(floaters, rock.x, rock.y, `+${gained}`);
              if (rock.r > 18) {
                spawned.push(
                  { x: rock.x, y: rock.y, vx: rock.vx + 40, vy: rock.vy - 30, r: rock.r * 0.55, spin: 1.4, rot: 0 },
                  { x: rock.x, y: rock.y, vx: rock.vx - 35, vy: rock.vy + 28, r: rock.r * 0.55, spin: -1.2, rot: 1 },
                );
              }
              rock.r = 0;
            }
          });
        });
        rocks = rocks.filter((rock) => rock.r > 0).concat(spawned);
        if (rocks.length === 0) {
          wave += 1;
          score += 50;
          onScore(score);
          sfx.clear();
          addFloater(floaters, W / 2, 60, `Wave ${wave}`);
          rocks = spawnRocks(startCount + wave);
        }
        invuln = Math.max(0, invuln - dt);
        rocks.forEach((rock) => {
          const dx = ship.x - rock.x;
          const dy = ship.y - rock.y;
          if (invuln <= 0 && dx * dx + dy * dy < (rock.r + 10) ** 2) {
            lives -= 1;
            invuln = 1.4;
            sfx.hit();
            burst(particles, ship.x, ship.y, "#fb7185", 18);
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
      draw(dt);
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
    vx: (Math.random() - 0.5) * 90,
    vy: (Math.random() - 0.5) * 90,
    r: 18 + Math.random() * 16,
    spin: (Math.random() - 0.5) * 2,
    rot: Math.random() * Math.PI,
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
