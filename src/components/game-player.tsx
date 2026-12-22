"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MuteToggle } from "@/components/mute-toggle";
import { GardenPop } from "@/games/garden-pop";
import { KiteDrift } from "@/games/kite-drift";
import { LanternSweep } from "@/games/lantern-sweep";
import { MemoryGrove } from "@/games/memory-grove";
import { OrbitDodge, OrbitPad } from "@/games/orbit-dodge";
import { PrismBreak } from "@/games/prism-break";
import { StackFall, StackPad } from "@/games/stack-fall";
import { TileMerge } from "@/games/tile-merge";
import { Trailblaze, TrailblazePad } from "@/games/trailblaze";
import { TwinCourt } from "@/games/twin-court";
import type { Difficulty, GameStatus, PlayProps } from "@/games/types";
import { useLibrary } from "@/components/library-provider";
import { getGame, type GameId } from "@/lib/catalog";

const SPACE_USED_BY_GAME = new Set<GameId>([
  "kite-drift",
  "orbit-dodge",
  "stack-fall",
]);

const PLAYERS: Record<GameId, (props: PlayProps) => ReactNode> = {
  trailblaze: Trailblaze,
  "prism-break": PrismBreak,
  "memory-grove": MemoryGrove,
  "kite-drift": KiteDrift,
  "tile-merge": TileMerge,
  "orbit-dodge": OrbitDodge,
  "garden-pop": GardenPop,
  "twin-court": TwinCourt,
  "lantern-sweep": LanternSweep,
  "stack-fall": StackFall,
};

export function GamePlayer({ gameId, title }: { gameId: GameId; title: string }) {
  const { markPlayed, recordScore, scores, toggleFav, isFavorite } = useLibrary();
  const [status, setStatus] = useState<GameStatus>("idle");
  const [score, setScore] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [fullscreen, setFullscreen] = useState(false);
  const Player = PLAYERS[gameId];
  const meta = getGame(gameId);
  const statusRef = useRef(status);
  statusRef.current = status;
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    markPlayed(gameId);
  }, [gameId, markPlayed]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const pauseKey =
        event.key === "p" ||
        event.key === "P" ||
        (event.key === " " && !SPACE_USED_BY_GAME.has(gameId));
      if (event.key === "f" && event.shiftKey) {
        event.preventDefault();
        setFullscreen((value) => !value);
        return;
      }
      if (!pauseKey) return;
      if (event.key === " ") event.preventDefault();
      const current = statusRef.current;
      if (current === "playing") setStatus("paused");
      else if (current === "paused" || current === "idle") setStatus("playing");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gameId]);

  useEffect(() => {
    document.body.style.overflow = fullscreen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [fullscreen]);

  const onScore = useCallback((value: number) => setScore(value), []);
  const onGameOver = useCallback(
    (value: number) => {
      setScore(value);
      setStatus("over");
      recordScore(gameId, value);
    },
    [gameId, recordScore],
  );

  const start = () => setStatus("playing");
  const pause = () => setStatus((current) => (current === "playing" ? "paused" : current));
  const resume = () => setStatus("playing");
  const restart = () => {
    setScore(0);
    setResetKey((value) => value + 1);
    setStatus("playing");
  };

  const overlay = useMemo(() => {
    if (status === "playing") return null;
    if (status === "idle") {
      return { title: `Play ${title}`, body: "Choose a pace, then start.", action: "Start", onClick: start };
    }
    if (status === "paused") {
      return { title: "Paused", body: "The lantern is waiting.", action: "Resume", onClick: resume };
    }
    const best = scores[gameId] ?? 0;
    return {
      title: score >= best && score > 0 ? "New best" : "Round over",
      body: `Score ${score} · Best ${Math.max(best, score)}`,
      action: "Play again",
      onClick: restart,
    };
  }, [status, title, score, scores, gameId]);

  return (
    <div className={`player-frame cabinet${fullscreen ? " fullscreen" : ""}`} ref={frameRef}>
      <div className="cabinet-marquee">
        <span>Lantern Arcade</span>
        <strong>{title}</strong>
        <span>{meta?.category ?? "arcade"}</span>
      </div>
      <div className="player-toolbar">
        <div className="score-pills">
          <span className="pill">Score {score}</span>
          <span className="pill">Best {scores[gameId] ?? 0}</span>
        </div>
        <div className="score-pills">
          <label className="sr-only" htmlFor="difficulty">
            Difficulty
          </label>
          <select
            id="difficulty"
            className="sort-select"
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as Difficulty)}
          >
            <option value="easy">Easy</option>
            <option value="normal">Normal</option>
            <option value="hard">Hard</option>
          </select>
          <button className="ghost-btn" type="button" onClick={start} disabled={status === "playing"}>
            Start
          </button>
          <button className="ghost-btn" type="button" onClick={pause} disabled={status !== "playing"}>
            Pause
          </button>
          <button className="ghost-btn" type="button" onClick={restart}>
            Restart
          </button>
          <button
            className="ghost-btn"
            type="button"
            onClick={() => toggleFav(gameId)}
            aria-pressed={isFavorite(gameId)}
          >
            {isFavorite(gameId) ? "Favorited" : "Favorite"}
          </button>
          <button
            className="ghost-btn"
            type="button"
            onClick={() => setFullscreen((value) => !value)}
          >
            {fullscreen ? "Exit full screen" : "Full screen"}
          </button>
          <MuteToggle />
        </div>
      </div>
      <div className="stage cabinet-screen">
        <Player
          playing={status === "playing"}
          resetKey={resetKey}
          difficulty={difficulty}
          onScore={onScore}
          onGameOver={onGameOver}
        />
        {overlay ? (
          <div className="overlay">
            <div className="overlay-card">
              <h2>{overlay.title}</h2>
              <p className="muted">{overlay.body}</p>
              <button className="primary-btn" type="button" onClick={overlay.onClick}>
                {overlay.action}
              </button>
            </div>
          </div>
        ) : null}
      </div>
      {gameId === "trailblaze" ? <TrailblazePad /> : null}
      {gameId === "orbit-dodge" ? <OrbitPad /> : null}
      {gameId === "stack-fall" ? <StackPad /> : null}
    </div>
  );
}
