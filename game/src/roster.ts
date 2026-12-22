import type { TeamId } from "./constants";

export type Position = "PG" | "SG" | "SF" | "PF" | "C";

export type Ratings = {
  speed: number;
  handle: number;
  shoot: number;
  finish: number;
  pass: number;
  defense: number;
  strength: number;
  vertical: number;
};

export type RosterSpot = {
  name: string;
  last: string;
  number: number;
  pos: Position;
  height: number;
  skin: number;
  hair: number;
  ratings: Ratings;
};

export type BoxLine = {
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  fgm: number;
  fga: number;
  tpm: number;
  tpa: number;
  ftm: number;
  fta: number;
  fouls: number;
};

export function emptyLine(): BoxLine {
  return { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, fouls: 0 };
}

const SKIN = [0xf1c7a1, 0xc68642, 0x8d5524, 0xe0ac69, 0x5c3a21, 0xa86b3c];
const HAIR = [0x1a120c, 0x2a1a10, 0x0d0d0d, 0x3b2416, 0x1c140e];

export const ROSTERS: Record<TeamId, RosterSpot[]> = {
  home: [
    { name: "Jalen Voss", last: "VOSS", number: 3, pos: "PG", height: 1.88, skin: SKIN[1], hair: HAIR[0], ratings: { speed: 90, handle: 92, shoot: 84, finish: 78, pass: 91, defense: 74, strength: 62, vertical: 80 } },
    { name: "Micah Trent", last: "TRENT", number: 8, pos: "SG", height: 1.96, skin: SKIN[0], hair: HAIR[3], ratings: { speed: 84, handle: 80, shoot: 90, finish: 76, pass: 74, defense: 72, strength: 66, vertical: 78 } },
    { name: "Andre Pell", last: "PELL", number: 11, pos: "SF", height: 2.01, skin: SKIN[2], hair: HAIR[2], ratings: { speed: 82, handle: 76, shoot: 80, finish: 84, pass: 72, defense: 80, strength: 74, vertical: 82 } },
    { name: "Cole Harlan", last: "HARLAN", number: 21, pos: "PF", height: 2.06, skin: SKIN[3], hair: HAIR[1], ratings: { speed: 72, handle: 64, shoot: 70, finish: 86, pass: 66, defense: 82, strength: 86, vertical: 76 } },
    { name: "Owen Briggs", last: "BRIGGS", number: 34, pos: "C", height: 2.13, skin: SKIN[4], hair: HAIR[4], ratings: { speed: 64, handle: 52, shoot: 58, finish: 88, pass: 60, defense: 86, strength: 92, vertical: 74 } },
  ],
  away: [
    { name: "Nico Alvarez", last: "ALVAREZ", number: 2, pos: "PG", height: 1.85, skin: SKIN[0], hair: HAIR[1], ratings: { speed: 92, handle: 88, shoot: 82, finish: 74, pass: 86, defense: 70, strength: 58, vertical: 84 } },
    { name: "Darius Quinn", last: "QUINN", number: 5, pos: "SG", height: 1.93, skin: SKIN[2], hair: HAIR[0], ratings: { speed: 86, handle: 82, shoot: 86, finish: 80, pass: 70, defense: 76, strength: 68, vertical: 80 } },
    { name: "Remy Cole", last: "COLE", number: 10, pos: "SF", height: 1.98, skin: SKIN[5], hair: HAIR[2], ratings: { speed: 80, handle: 74, shoot: 78, finish: 82, pass: 76, defense: 78, strength: 72, vertical: 78 } },
    { name: "Malik Shore", last: "SHORE", number: 15, pos: "PF", height: 2.08, skin: SKIN[1], hair: HAIR[4], ratings: { speed: 70, handle: 60, shoot: 68, finish: 84, pass: 64, defense: 84, strength: 88, vertical: 80 } },
    { name: "Henrik Vale", last: "VALE", number: 32, pos: "C", height: 2.16, skin: SKIN[3], hair: HAIR[3], ratings: { speed: 62, handle: 50, shoot: 55, finish: 86, pass: 58, defense: 88, strength: 94, vertical: 72 } },
  ],
};
