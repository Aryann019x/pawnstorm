import type { Color, PieceSymbol, Square } from "chess.js";

export type GameMode = "ai" | "local" | "online";
export type RatedCategory = "bullet" | "blitz" | "rapid";
export type GameCategory = RatedCategory | "casual";
export type GameResult = "win" | "loss" | "draw";
export type Termination =
  | "checkmate"
  | "resignation"
  | "timeout"
  | "stalemate"
  | "repetition"
  | "insufficient"
  | "fifty-move"
  | "agreement";

export interface ReviewTally {
  inaccuracies: number;
  mistakes: number;
  blunders: number;
}

export interface GameReviewSummary {
  whiteAccuracy: number;
  blackAccuracy: number;
  white: ReviewTally;
  black: ReviewTally;
}

export interface GameRecord {
  id: string;
  playedAt: number;
  mode: GameMode;
  category: GameCategory;
  timeControlId: string;
  playerColor: Color;
  opponent: { label: string; rating: number } | null;
  result: GameResult;
  termination: Termination;
  moves: number;
  pgn: string;
  finalFen: string;
  ratingBefore: number | null;
  ratingAfter: number | null;
  ratingDelta: number | null;
  review?: GameReviewSummary;
}

export interface Profile {
  version: 1;
  name: string;
  joinedAt: number;
  ratings: Record<RatedCategory, number>;
  games: GameRecord[];
}

export interface ParsedPly {
  san: string;
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
  color: Color;
  fenAfter: string;
}

export interface ParsedGame {
  startFen: string;
  plies: ParsedPly[];
  headers: Record<string, string>;
}

export interface CaptureEvent {
  id: string;
  square: Square;
  to: Square;
  piece: PieceSymbol;
  color: Color;
}
