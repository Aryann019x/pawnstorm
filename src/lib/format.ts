import type { Color } from "chess.js";
import type { EngineScore } from "./engine";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatClock(milliseconds: number): string {
  const ms = Math.max(0, milliseconds);
  const totalSeconds = ms / 1000;

  if (totalSeconds < 20) {
    return totalSeconds.toFixed(1);
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatRating(rating: number): string {
  return Math.round(rating).toLocaleString("en-US");
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function formatDateShort(timestamp: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(new Date(timestamp));
}

export function scoreToWhiteCp(score: EngineScore, turn: Color): number {
  const raw =
    score.type === "mate"
      ? score.value > 0
        ? 12000 - Math.abs(score.value) * 100
        : -12000 - score.value * 100
      : score.value;

  return turn === "w" ? raw : -raw;
}

export function whiteWinProbability(cp: number): number {
  return 1 / (1 + 10 ** (-cp / 400));
}

export function formatEval(score: EngineScore | null, turn: Color = "w"): string {
  if (!score) return "0.0";

  if (score.type === "mate") {
    const mateForWhite =
      turn === "w" ? score.value > 0 : score.value < 0;
    const distance = Math.abs(score.value);
    return `${mateForWhite ? "+" : "-"}M${distance}`;
  }

  const cp = scoreToWhiteCp(score, turn);
  const pawns = cp / 100;
  return `${pawns >= 0 ? "+" : ""}${pawns.toFixed(1)}`;
}

export function winPercent(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}


