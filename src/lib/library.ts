import type { GameId } from "@/lib/catalog";

const RECENT_KEY = "lantern-arcade:recent";
const FAVORITES_KEY = "lantern-arcade:favorites";
const SCORES_KEY = "lantern-arcade:scores";
const MAX_RECENT = 12;

export type ScoreMap = Partial<Record<GameId, number>>;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function readRecent(): GameId[] {
  const value = readJson<unknown>(RECENT_KEY, []);
  return Array.isArray(value) ? (value.filter(Boolean) as GameId[]) : [];
}

export function pushRecent(id: GameId): GameId[] {
  const next = [id, ...readRecent().filter((item) => item !== id)].slice(
    0,
    MAX_RECENT,
  );
  writeJson(RECENT_KEY, next);
  return next;
}

export function readFavorites(): GameId[] {
  const value = readJson<unknown>(FAVORITES_KEY, []);
  return Array.isArray(value) ? (value.filter(Boolean) as GameId[]) : [];
}

export function toggleFavorite(id: GameId): GameId[] {
  const current = readFavorites();
  const next = current.includes(id)
    ? current.filter((item) => item !== id)
    : [id, ...current];
  writeJson(FAVORITES_KEY, next);
  return next;
}

export function readScores(): ScoreMap {
  const value = readJson<unknown>(SCORES_KEY, {});
  return value && typeof value === "object" ? (value as ScoreMap) : {};
}

export function writeScore(id: GameId, score: number): ScoreMap {
  const scores = readScores();
  const best = Math.max(scores[id] ?? 0, score);
  const next = { ...scores, [id]: best };
  writeJson(SCORES_KEY, next);
  return next;
}
