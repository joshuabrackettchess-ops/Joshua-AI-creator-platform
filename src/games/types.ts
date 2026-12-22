export type Difficulty = "easy" | "normal" | "hard";

export type GameStatus = "idle" | "playing" | "paused" | "over";

export type PlayProps = {
  playing: boolean;
  resetKey: number;
  difficulty: Difficulty;
  onScore: (score: number) => void;
  onGameOver: (score: number) => void;
};
