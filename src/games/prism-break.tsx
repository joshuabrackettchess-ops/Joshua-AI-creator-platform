"use client";

import { useEffect, useRef } from "react";
import { roundRect, setupCanvas } from "@/games/canvas";
import { burst, drawParticles, glow, stepParticles, type Particle } from "@/games/fx";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const W = 640;
const H = 400;

type Brick = { x: number; y: number; alive: boolean; color: string };

export function PrismBreak({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas, W, H);
    if (!ctx) return;

    const paddle = { x: W / 2 - 48, y: H - 28, w: 96, h: 12 };
    const speed = difficulty === "easy" ? 0.82 : difficulty === "hard" ? 1.22 : 1;
    const ball = { x: W / 2, y: H - 48, vx: 180 * speed, vy: -220 * speed, r: 7 };
    const particles: Particle[] = [];
    const colors = ["#f0b429", "#5eead4", "#fb7185", "#c4b5fd", "#38bdf8"];
    const bricks: Brick[] = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 8; col++) {
        bricks.push({
          x: 28 + col * 74,
          y: 36 + row * 28,
          alive: true,
          color: colors[row],
        });
      }
    }
    let score = 0;
    let lives = 3;
    let last = performance.now();
    let raf = 0;
    const keys = new Set<string>();

    const movePaddle = (clientX: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * W;
      paddle.x = Math.max(0, Math.min(W - paddle.w, x - paddle.w / 2));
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
      ball.y = paddle.y - 16;
      ball.vx = 180 * (Math.random() > 0.5 ? 1 : -1);
      ball.vy = -220;
    };

    const draw = () => {
      ctx.fillStyle = "#08101c";
      ctx.fillRect(0, 0, W, H);
      bricks.forEach((brick) => {
        if (!brick.alive) return;
        glow(ctx, brick.color, 10);
        ctx.fillStyle = brick.color;
        roundRect(ctx, brick.x, brick.y, 68, 22, 6);
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      glow(ctx, "#ffd978", 12);
      ctx.fillStyle = "#ffd978";
      roundRect(ctx, paddle.x, paddle.y, paddle.w, paddle.h, 6);
      ctx.fill();
      glow(ctx, "#fff4cc", 16);
      ctx.fillStyle = "#fff4cc";
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      drawParticles(ctx, particles);
      ctx.fillStyle = "#b7ad98";
      ctx.font = "14px sans-serif";
      ctx.fillText(`Lives ${lives}`, 16, H - 10);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (playingRef.current && lives > 0) {
        if (keys.has("arrowleft") || keys.has("a")) paddle.x -= 320 * dt;
        if (keys.has("arrowright") || keys.has("d")) paddle.x += 320 * dt;
        paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.x < ball.r || ball.x > W - ball.r) ball.vx *= -1;
        if (ball.y < ball.r) ball.vy *= -1;
        if (
          ball.y + ball.r >= paddle.y &&
          ball.x >= paddle.x &&
          ball.x <= paddle.x + paddle.w &&
          ball.vy > 0
        ) {
          const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
          ball.vx = hit * 260;
          ball.vy = -Math.abs(ball.vy);
        }
        bricks.forEach((brick) => {
          if (!brick.alive) return;
          if (
            ball.x > brick.x &&
            ball.x < brick.x + 68 &&
            ball.y > brick.y &&
            ball.y < brick.y + 22
          ) {
            brick.alive = false;
            ball.vy *= -1;
            score += 15;
            onScore(score);
            sfx.hit();
            burst(particles, brick.x + 34, brick.y + 11, brick.color, 10);
          }
        });
        if (bricks.every((brick) => !brick.alive)) {
          onGameOver(score + 100);
          lives = 0;
        }
        if (ball.y > H + 10) {
          lives -= 1;
          if (lives <= 0) {
            sfx.lose();
            onGameOver(score);
          } else resetBall();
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
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("touchmove", onTouch);
    };
  }, [resetKey, difficulty, onScore, onGameOver]);

  return <canvas ref={canvasRef} width={W} height={H} aria-label="Prism Break playfield" />;
}
