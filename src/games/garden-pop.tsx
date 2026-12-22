"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

export function GardenPop({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const [live, setLive] = useState<number | null>(null);
  const [time, setTime] = useState(30);
  const [pops, setPops] = useState<number[]>([]);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const scoreRef = useRef(0);
  const timeRef = useRef(30);
  const comboRef = useRef(0);
  const hitsRef = useRef(0);
  const [combo, setCombo] = useState(0);
  const [wave, setWave] = useState(1);

  useEffect(() => {
    setLive(null);
    scoreRef.current = 0;
    setTime(30);
    timeRef.current = 30;
    comboRef.current = 0;
    hitsRef.current = 0;
    setCombo(0);
    setWave(1);
    setPops([]);
    onScore(0);
  }, [resetKey, onScore]);

  useEffect(() => {
    if (!playing) return;
    const base = difficulty === "easy" ? 900 : difficulty === "hard" ? 520 : 700;
    let spawnMs = base;
    let spawn = window.setInterval(() => {
      if (!playingRef.current) return;
      setLive(Math.floor(Math.random() * 9));
    }, spawnMs);
    const clock = window.setInterval(() => {
      if (!playingRef.current) return;
      const next = timeRef.current - 1;
      timeRef.current = Math.max(0, next);
      setTime(timeRef.current);
      if (next === 20 || next === 10) {
        spawnMs = Math.max(280, spawnMs - 140);
        window.clearInterval(spawn);
        spawn = window.setInterval(() => {
          if (!playingRef.current) return;
          setLive(Math.floor(Math.random() * 9));
        }, spawnMs);
        setWave((value) => value + 1);
        sfx.clear();
      }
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
      hitsRef.current += 1;
      setCombo(comboRef.current);
      const next = scoreRef.current + 10 + Math.min(20, comboRef.current * 2);
      scoreRef.current = next;
      onScore(next);
      sfx.pickup();
      setPops((current) => [...current, index]);
      window.setTimeout(() => setPops((current) => current.filter((item) => item !== index)), 220);
      setLive(null);
    } else {
      comboRef.current = 0;
      setCombo(0);
      const next = Math.max(0, scoreRef.current - 2);
      scoreRef.current = next;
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
    <div className="dom-game garden-board">
      <p className="board-hud">
        Wave {wave} · Time {time}s · Combo {combo}
      </p>
      <div className="pop-grid">
        {Array.from({ length: 9 }, (_, index) => (
          <button
            key={index}
            type="button"
            className={`pop-bed${live === index ? " live" : ""}${pops.includes(index) ? " burst" : ""}`}
            onClick={() => pop(index)}
            aria-label={`Garden bed ${index + 1}`}
          >
            <span className="moss" />
            {live === index ? <span className="garden-lantern" aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
