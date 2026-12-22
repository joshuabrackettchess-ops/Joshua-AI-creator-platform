"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

export function GardenPop({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const [live, setLive] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const scoreRef = useRef(0);
  const timeRef = useRef(30);
  const comboRef = useRef(0);
  const [combo, setCombo] = useState(0);

  useEffect(() => {
    setLive(null);
    setScore(0);
    scoreRef.current = 0;
    setTime(30);
    timeRef.current = 30;
    comboRef.current = 0;
    setCombo(0);
    onScore(0);
  }, [resetKey, onScore]);

  useEffect(() => {
    if (!playing) return;
    const spawn = window.setInterval(() => {
      if (!playingRef.current) return;
      setLive(Math.floor(Math.random() * 9));
    }, difficulty === "easy" ? 900 : difficulty === "hard" ? 520 : 700);
    const clock = window.setInterval(() => {
      if (!playingRef.current) return;
      const next = timeRef.current - 1;
      timeRef.current = Math.max(0, next);
      setTime(timeRef.current);
      if (next <= 0) {
        sfx.win();
        onGameOver(scoreRef.current);
      }
    }, 1000);
    return () => {
      window.clearInterval(spawn);
      window.clearInterval(clock);
    };
  }, [playing, resetKey, difficulty, onGameOver]);

  const pop = (index: number) => {
    if (!playing) return;
    if (live === index) {
      comboRef.current += 1;
      setCombo(comboRef.current);
      const next = scoreRef.current + 10 + Math.min(20, comboRef.current * 2);
      scoreRef.current = next;
      setScore(next);
      onScore(next);
      sfx.pickup();
      setLive(null);
    } else {
      comboRef.current = 0;
      setCombo(0);
      const next = Math.max(0, scoreRef.current - 2);
      scoreRef.current = next;
      setScore(next);
      onScore(next);
      sfx.hit();
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const n = Number(event.key);
      if (n >= 1 && n <= 9) pop(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="dom-game">
      <p className="muted">
        Time {time}s · Score {score} · Combo {combo}
      </p>
      <div className="pop-grid">
        {Array.from({ length: 9 }, (_, index) => (
          <button
            key={index}
            type="button"
            className={`pop-bed${live === index ? " live" : ""}`}
            onClick={() => pop(index)}
            aria-label={`Garden bed ${index + 1}`}
          >
            {live === index ? "🏮" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
