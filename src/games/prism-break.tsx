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

const W = 640;
const H = 420;

type Brick = { x: number; y: number; alive: boolean; color: string; hp: number };

const COLORS = ["#38bdf8", "#818cf8", "#c4b5fd", "#fb7185", "#f0b429", "#5eead4"];

export function PrismBreak({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, W, H);
    if (!ctx) return;
    const art = loadArt("/art/prism-break.jpg");

    const paddle = { x: W / 2 - 54, y: H - 36, w: 108, h: 16 };
    const speed = difficulty === "easy" ? 0.82 : difficulty === "hard" ? 1.22 : 1;
    const ball = { x: W / 2, y: H - 56, vx: 180 * speed, vy: -230 * speed, r: 8 };
    const particles: Particle[] = [];
    const floaters: Floater[] = [];
    let bricks: Brick[] = [];
    let score = 0;
    let lives = difficulty === "easy" ? 4 : 3;
    let wave = 1;
    let last = performance.now();
    let raf = 0;
    let pulse = 0;
    const keys = new Set<string>();
    const sparks = Array.from({ length: 24 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      v: 10 + Math.random() * 18,
    }));

    const fillBricks = (level: number) => {
      const rows = Math.min(6, 4 + Math.floor((level - 1) / 2));
      bricks = [];
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 8; col++) {
          bricks.push({
            x: 28 + col * 74,
            y: 48 + row * 30,
            alive: true,
            color: COLORS[(row + level) % COLORS.length],
            hp: level >= 3 && row === 0 ? 2 : 1,
          });
        }
      }
    };
    fillBricks(1);

    const movePaddle = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      paddle.x = Math.max(8, Math.min(W - paddle.w - 8, x - paddle.w / 2));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", "a", "d"].includes(key)) event.preventDefault();
      keys.add(key);
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const onMove = (event: MouseEvent) => movePaddle(event.clientX);
    const onTouch = (event: TouchEvent) => {
      movePaddle(event.touches[0].clientX);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("touchmove", onTouch, { passive: true });

    const resetBall = () => {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = paddle.y - 18;
      ball.vx = 190 * speed * (Math.random() > 0.5 ? 1 : -1);
      ball.vy = -240 * speed;
    };

    const drawBrick = (brick: Brick) => {
      const g = ctx.createLinearGradient(brick.x, brick.y, brick.x, brick.y + 24);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.18, brick.color);
      g.addColorStop(1, "#0b1220");
      glow(ctx, brick.color, 14);
      ctx.fillStyle = g;
      roundRect(ctx, brick.x, brick.y, 68, 24, 5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1;
      roundRect(ctx, brick.x + 1, brick.y + 1, 66, 22, 4);
      ctx.stroke();
      if (brick.hp > 1) {
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillRect(brick.x + 28, brick.y + 10, 12, 3);
      }
    };

    const draw = (dt: number) => {
      drawArtBackdrop(ctx, art, W, H, 0.72);
      const court = ctx.createLinearGradient(0, H - 120, 0, H);
      court.addColorStop(0, "rgba(6, 10, 18, 0)");
      court.addColorStop(0.35, "rgba(8, 10, 18, 0.82)");
      court.addColorStop(1, "rgba(10, 8, 6, 0.96)");
      ctx.fillStyle = court;
      ctx.fillRect(0, H - 120, W, 120);
      ctx.strokeStyle = "rgba(240, 180, 41, 0.4)";
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, W - 16, H - 16);

      sparks.forEach((spark) => {
        spark.y += spark.v * dt;
        if (spark.y > H) spark.y = 0;
        ctx.fillStyle = "rgba(255, 217, 120, 0.35)";
        ctx.fillRect(spark.x, spark.y, 2, 2);
      });

      bricks.forEach((brick) => {
        if (brick.alive) drawBrick(brick);
      });

      const gold = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x, paddle.y + paddle.h);
      gold.addColorStop(0, "#fff4cc");
      gold.addColorStop(0.45, "#f0b429");
      gold.addColorStop(1, "#8a5a10");
      glow(ctx, "#ffd978", 16);
      ctx.fillStyle = gold;
      roundRect(ctx, paddle.x, paddle.y, paddle.w, paddle.h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;

      glow(ctx, "#fff4cc", 22);
      const orb = ctx.createRadialGradient(ball.x - 2, ball.y - 2, 1, ball.x, ball.y, ball.r);
      orb.addColorStop(0, "#ffffff");
      orb.addColorStop(0.45, "#ffd978");
      orb.addColorStop(1, "#f0b429");
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r + Math.sin(pulse * 8) * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      drawParticles(ctx, particles);
      drawFloaters(ctx, floaters, dt);
      ctx.fillStyle = "#f7f0e2";
      ctx.font = "700 14px sans-serif";
      ctx.fillText(`Wave ${wave}`, 20, 28);
      ctx.fillText(`Lives ${lives}`, W - 84, 28);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      pulse += dt;
      if (playingRef.current && lives > 0) {
        if (keys.has("arrowleft") || keys.has("a")) paddle.x -= 360 * dt;
        if (keys.has("arrowright") || keys.has("d")) paddle.x += 360 * dt;
        paddle.x = Math.max(8, Math.min(W - paddle.w - 8, paddle.x));
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.x < ball.r + 8 || ball.x > W - ball.r - 8) ball.vx *= -1;
        if (ball.y < ball.r + 8) ball.vy *= -1;
        if (
          ball.y + ball.r >= paddle.y &&
          ball.x >= paddle.x &&
          ball.x <= paddle.x + paddle.w &&
          ball.vy > 0
        ) {
          const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
          ball.vx = hit * 280;
          ball.vy = -Math.abs(ball.vy);
          sfx.tap();
          burst(particles, ball.x, paddle.y, "#ffd978", 8);
        }
        bricks.forEach((brick) => {
          if (!brick.alive) return;
          if (
            ball.x > brick.x &&
            ball.x < brick.x + 68 &&
            ball.y > brick.y &&
            ball.y < brick.y + 24
          ) {
            brick.hp -= 1;
            ball.vy *= -1;
            if (brick.hp <= 0) {
              brick.alive = false;
              score += 15 * wave;
              onScore(score);
              addFloater(floaters, brick.x + 34, brick.y, `+${15 * wave}`);
            }
            sfx.hit();
            burst(particles, brick.x + 34, brick.y + 12, brick.color, 14);
          }
        });
        if (bricks.every((brick) => !brick.alive)) {
          wave += 1;
          score += 80 * wave;
          onScore(score);
          sfx.clear();
          addFloater(floaters, W / 2, 80, `Wave ${wave}`);
          fillBricks(wave);
          ball.vx *= 1.06;
          ball.vy *= 1.06;
          resetBall();
        }
        if (ball.y > H + 10) {
          lives -= 1;
          burst(particles, ball.x, H - 12, "#fb7185", 16);
          if (lives <= 0) {
            sfx.lose();
            onGameOver(score);
          } else resetBall();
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
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("touchmove", onTouch);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Prism Break playfield" />;
}
