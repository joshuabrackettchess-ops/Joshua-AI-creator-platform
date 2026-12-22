export const COURT_LENGTH = 28.65;
export const COURT_WIDTH = 15.24;
export const HALF_LENGTH = COURT_LENGTH / 2;
export const HALF_WIDTH = COURT_WIDTH / 2;
export const HOOP_INSET = 1.575;
export const RIM_HEIGHT = 3.05;
export const RIM_RADIUS = 0.2286;
export const BALL_RADIUS = 0.121;
export const THREE_RADIUS = 7.24;
export const KEY_WIDTH = 4.88;
export const KEY_DEPTH = 5.8;
export const PLAYER_RADIUS = 0.38;
export const GRAVITY = -18.5;
export const QUARTER_SECONDS = 60;
export const QUARTERS = 4;
export const SHOT_CLOCK = 24;
export const CORNER_THREE_X = HALF_WIDTH - 0.9;

export const HOME = {
  id: "home" as const,
  name: "Northline",
  short: "NTH",
  primary: 0x1f8a84,
  secondary: 0xf0e2c8,
  css: "#1f8a84",
};

export const AWAY = {
  id: "away" as const,
  name: "Redstone",
  short: "RDG",
  primary: 0xc4492c,
  secondary: 0x1b1b1b,
  css: "#c4492c",
};

export type TeamId = typeof HOME.id | typeof AWAY.id;
