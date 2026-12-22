"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { GameId } from "@/lib/catalog";
import {
  pushRecent,
  readFavorites,
  readRecent,
  readScores,
  toggleFavorite,
  writeScore,
  type ScoreMap,
} from "@/lib/library";

type LibraryContextValue = {
  ready: boolean;
  recent: GameId[];
  favorites: GameId[];
  scores: ScoreMap;
  markPlayed: (id: GameId) => void;
  toggleFav: (id: GameId) => void;
  recordScore: (id: GameId, score: number) => void;
  isFavorite: (id: GameId) => boolean;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [recent, setRecent] = useState<GameId[]>([]);
  const [favorites, setFavorites] = useState<GameId[]>([]);
  const [scores, setScores] = useState<ScoreMap>({});

  useEffect(() => {
    setRecent(readRecent());
    setFavorites(readFavorites());
    setScores(readScores());
    setReady(true);
  }, []);

  const markPlayed = useCallback((id: GameId) => {
    setRecent(pushRecent(id));
  }, []);

  const toggleFav = useCallback((id: GameId) => {
    setFavorites(toggleFavorite(id));
  }, []);

  const recordScore = useCallback((id: GameId, score: number) => {
    setScores(writeScore(id, score));
  }, []);

  const isFavorite = useCallback(
    (id: GameId) => favorites.includes(id),
    [favorites],
  );

  const value = useMemo(
    () => ({
      ready,
      recent,
      favorites,
      scores,
      markPlayed,
      toggleFav,
      recordScore,
      isFavorite,
    }),
    [
      ready,
      recent,
      favorites,
      scores,
      markPlayed,
      toggleFav,
      recordScore,
      isFavorite,
    ],
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) {
    throw new Error("useLibrary must be used within LibraryProvider");
  }
  return value;
}
