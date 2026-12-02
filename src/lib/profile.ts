import { START_RATING, clampRating, ratingChange } from "./elo";
import type {
  GameRecord,
  GameReviewSummary,
  Profile,
  RatedCategory,
  Termination,
  GameCategory,
  GameResult,
  GameMode,
} from "./types";
import type { Color } from "chess.js";

const STORAGE_KEY = "pawnstorm.profile.v1";
const MAX_GAMES = 250;

export interface NewGameInput {
  mode: GameMode;
  category: GameCategory;
  timeControlId: string;
  playerColor: Color;
  opponent: { label: string; rating: number } | null;
  result: GameResult;
  termination: Termination;
  pgn: string;
  finalFen: string;
  moves: number;
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createProfile(): Profile {
  return {
    version: 1,
    name: "Guest",
    joinedAt: Date.now(),
    ratings: {
      bullet: START_RATING,
      blitz: START_RATING,
      rapid: START_RATING,
    },
    games: [],
  };
}

export function loadProfile(): Profile {
  if (typeof window === "undefined") return createProfile();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createProfile();

    const parsed = JSON.parse(raw) as Profile;
    if (
      parsed.version !== 1 ||
      typeof parsed.name !== "string" ||
      !parsed.ratings ||
      !Array.isArray(parsed.games)
    ) {
      return createProfile();
    }

    return parsed;
  } catch {
    return createProfile();
  }
}

export function saveProfile(profile: Profile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

export function renameProfile(profile: Profile, name: string): Profile {
  const trimmed = name.trim().slice(0, 24);
  const next = { ...profile, name: trimmed || "Guest" };
  saveProfile(next);
  return next;
}

export function addGame(
  profile: Profile,
  input: NewGameInput,
): { profile: Profile; game: GameRecord } {
  const isRated =
    input.mode === "ai" &&
    input.category !== "casual" &&
    input.opponent !== null;

  let ratingBefore: number | null = null;
  let ratingAfter: number | null = null;
  let ratingDelta: number | null = null;
  const ratings = { ...profile.ratings };

  if (isRated && input.category !== "casual") {
    const category = input.category as RatedCategory;
    const ratedGames = profile.games.filter(
      (game) => game.mode === "ai" && game.category === category,
    ).length;
    const before = ratings[category];
    const score = input.result === "win" ? 1 : input.result === "draw" ? 0.5 : 0;
    const delta = ratingChange(before, input.opponent!.rating, score, ratedGames);

    ratingBefore = before;
    ratingDelta = delta;
    ratingAfter = clampRating(before + delta);
    ratings[category] = ratingAfter;
  }

  const game: GameRecord = {
    id: newId(),
    playedAt: Date.now(),
    mode: input.mode,
    category: input.category,
    timeControlId: input.timeControlId,
    playerColor: input.playerColor,
    opponent: input.opponent,
    result: input.result,
    termination: input.termination,
    moves: input.moves,
    pgn: input.pgn,
    finalFen: input.finalFen,
    ratingBefore,
    ratingAfter,
    ratingDelta,
  };

  const next: Profile = {
    ...profile,
    ratings,
    games: [game, ...profile.games].slice(0, MAX_GAMES),
  };

  saveProfile(next);
  return { profile: next, game };
}

export function saveReview(
  profile: Profile,
  gameId: string,
  review: GameReviewSummary,
): Profile {
  const next: Profile = {
    ...profile,
    games: profile.games.map((game) =>
      game.id === gameId ? { ...game, review } : game,
    ),
  };
  saveProfile(next);
  return next;
}

export function categoryGames(profile: Profile, category: GameCategory): GameRecord[] {
  return profile.games.filter((game) => game.category === category);
}

export function categoryRecord(
  profile: Profile,
  category?: GameCategory,
): { wins: number; losses: number; draws: number; total: number } {
  const games = category
    ? profile.games.filter((game) => game.category === category)
    : profile.games;

  return {
    wins: games.filter((game) => game.result === "win").length,
    losses: games.filter((game) => game.result === "loss").length,
    draws: games.filter((game) => game.result === "draw").length,
    total: games.length,
  };
}

export function currentStreak(profile: Profile): number {
  let streak = 0;
  for (const game of profile.games) {
    if (game.result !== "win") break;
    streak += 1;
  }
  return streak;
}

export function ratingHistory(
  profile: Profile,
  category: RatedCategory,
): { playedAt: number; rating: number; delta: number }[] {
  return profile.games
    .filter(
      (game) =>
        game.category === category &&
        game.ratingAfter !== null &&
        game.ratingDelta !== null,
    )
    .slice()
    .reverse()
    .map((game) => ({
      playedAt: game.playedAt,
      rating: game.ratingAfter as number,
      delta: game.ratingDelta as number,
    }));
}

export function averageAccuracy(profile: Profile): number | null {
  const reviewed = profile.games.filter((game) => game.review);
  if (reviewed.length === 0) return null;

  const total = reviewed.reduce((sum, game) => {
    const review = game.review as GameReviewSummary;
    return (
      sum +
      (game.playerColor === "w"
        ? review.whiteAccuracy
        : review.blackAccuracy)
    );
  }, 0);

  return total / reviewed.length;
}

export function resetProfile(): Profile {
  const fresh = createProfile();
  saveProfile(fresh);
  return fresh;
}

export { STORAGE_KEY };
