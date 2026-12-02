import type { GameCategory, RatedCategory } from "./types";

export interface TimeControl {
  id: string;
  name: string;
  minutes: number;
  increment: number;
  category: GameCategory;
  blurb: string;
}

export const TIME_CONTROLS: TimeControl[] = [
  {
    id: "1+0",
    name: "1 + 0",
    minutes: 1,
    increment: 0,
    category: "bullet",
    blurb: "Bullet",
  },
  {
    id: "3+2",
    name: "3 + 2",
    minutes: 3,
    increment: 2,
    category: "blitz",
    blurb: "Blitz",
  },
  {
    id: "5+0",
    name: "5 + 0",
    minutes: 5,
    increment: 0,
    category: "blitz",
    blurb: "Blitz",
  },
  {
    id: "10+0",
    name: "10 + 0",
    minutes: 10,
    increment: 0,
    category: "rapid",
    blurb: "Rapid",
  },
  {
    id: "15+10",
    name: "15 + 10",
    minutes: 15,
    increment: 10,
    category: "rapid",
    blurb: "Rapid",
  },
  {
    id: "casual",
    name: "No clock",
    minutes: 0,
    increment: 0,
    category: "casual",
    blurb: "Take your time. Unrated.",
  },
];

export interface OpponentLevel {
  id: string;
  name: string;
  rating: number;
  skill: number;
  depth: number;
  movetime: number;
  randomChance: number;
  blurb: string;
}

export const OPPONENTS: OpponentLevel[] = [
  {
    id: "beginner",
    name: "Beginner",
    rating: 600,
    skill: 0,
    depth: 1,
    movetime: 120,
    randomChance: 0.32,
    blurb: "Learning the ropes. Misses tactics.",
  },
  {
    id: "casual",
    name: "Casual",
    rating: 900,
    skill: 2,
    depth: 2,
    movetime: 180,
    randomChance: 0.14,
    blurb: "Knows the opening. Hangs a piece sometimes.",
  },
  {
    id: "club",
    name: "Club",
    rating: 1200,
    skill: 5,
    depth: 3,
    movetime: 250,
    randomChance: 0.04,
    blurb: "Punishes loose pieces and weak kings.",
  },
  {
    id: "tournament",
    name: "Tournament",
    rating: 1600,
    skill: 10,
    depth: 5,
    movetime: 500,
    randomChance: 0,
    blurb: "Solid tactics. You will need a plan.",
  },
  {
    id: "master",
    name: "Master",
    rating: 2000,
    skill: 15,
    depth: 8,
    movetime: 900,
    randomChance: 0,
    blurb: "Deep calculation and very few gifts.",
  },
  {
    id: "full",
    name: "Full strength",
    rating: 2600,
    skill: 20,
    depth: 12,
    movetime: 1800,
    randomChance: 0,
    blurb: "Stockfish with the gloves off.",
  },
];

export const RATED_CATEGORIES: RatedCategory[] = ["bullet", "blitz", "rapid"];

export const CATEGORY_LABELS: Record<GameCategory, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Rapid",
  casual: "Casual",
};
