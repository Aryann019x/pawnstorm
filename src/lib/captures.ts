import type { Move, Square } from "chess.js";
import type { CaptureEvent } from "./types";

export function captureEventFromMove(move: Move): CaptureEvent | null {
  if (!move.captured) return null;

  const square = (
    move.flags.includes("e")
      ? `${move.to[0]}${move.from[1]}`
      : move.to
  ) as Square;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    square,
    to: move.to,
    piece: move.captured,
    color: move.color === "w" ? "b" : "w",
  };
}
