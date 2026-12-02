import { Chess } from "chess.js";
import type { BestMove, EngineScore, StockfishEngine } from "./engine";
import { EngineCancelled } from "./engine";
import { scoreToWhiteCp, winPercent } from "./format";
import type { GameReviewSummary, ParsedPly, ReviewTally } from "./types";

export type MoveNote = "inaccuracy" | "mistake" | "blunder";

export interface ReviewMove {
  ply: number;
  color: "w" | "b";
  san: string;
  loss: number;
  drop: number;
  note: MoveNote | null;
  accuracy: number;
}

export interface ReviewResult {
  summary: GameReviewSummary;
  moves: ReviewMove[];
  evalPoints: { ply: number; cp: number }[];
  depth: number;
}

interface PositionEval {
  whiteCp: number;
  bestMove: BestMove | null;
}

function terminalEval(fen: string): number | null {
  const game = new Chess(fen);

  if (game.isCheckmate()) {
    return game.turn() === "w" ? -12000 : 12000;
  }
  if (
    game.isStalemate() ||
    game.isInsufficientMaterial() ||
    game.isThreefoldRepetition() ||
    game.isDraw()
  ) {
    return 0;
  }

  return null;
}

function evalScore(score: EngineScore | null, turn: "w" | "b"): number {
  if (!score) return 0;
  return scoreToWhiteCp(score, turn);
}

async function evaluatePosition(
  engine: StockfishEngine,
  fen: string,
  signal?: AbortSignal,
): Promise<PositionEval> {
  const fixed = terminalEval(fen);
  if (fixed !== null) return { whiteCp: fixed, bestMove: null };

  if (signal?.aborted) throw new EngineCancelled();

  const snapshot = await engine.analyse(fen, {
    multiPv: 1,
    depth: 12,
    movetime: 420,
  });

  if (signal?.aborted) throw new EngineCancelled();

  const turn = fen.split(" ")[1] === "b" ? "b" : "w";
  const line = snapshot.lines[0];

  return {
    whiteCp: evalScore(line?.score ?? null, turn),
    bestMove: snapshot.bestMove
      ? {
          uci: snapshot.bestMove,
          from: snapshot.bestMove.slice(0, 2),
          to: snapshot.bestMove.slice(2, 4),
          promotion: snapshot.bestMove[4],
          score: line?.score ?? null,
          depth: snapshot.depth,
        }
      : null,
  };
}

function emptyTally(): ReviewTally {
  return { inaccuracies: 0, mistakes: 0, blunders: 0 };
}

function accuracyForMove(winBefore: number, winAfter: number): number {
  const drop = Math.max(0, winBefore - winAfter);
  const value = 103.1668 * Math.exp(-0.04354 * drop) - 3.1669;
  return Math.max(0, Math.min(100, value));
}

export async function reviewGame(
  engine: StockfishEngine,
  startFen: string,
  plies: ParsedPly[],
  options: {
    onProgress?: (done: number, total: number) => void;
    signal?: AbortSignal;
  } = {},
): Promise<ReviewResult> {
  const fens = [startFen, ...plies.map((ply) => ply.fenAfter)];
  const evaluations: PositionEval[] = [];
  const total = fens.length;

  for (let index = 0; index < total; index += 1) {
    if (options.signal?.aborted) throw new EngineCancelled();
    const result = await evaluatePosition(engine, fens[index], options.signal);
    evaluations.push(result);
    options.onProgress?.(index + 1, total);
  }

  const moves: ReviewMove[] = [];
  const tallies: Record<"w" | "b", ReviewTally> = {
    w: emptyTally(),
    b: emptyTally(),
  };
  const accuracySums: Record<"w" | "b", number> = { w: 0, b: 0 };
  const accuracyCounts: Record<"w" | "b", number> = { w: 0, b: 0 };
  const evalPoints = evaluations.map((evaluation, index) => ({
    ply: index,
    cp: Math.max(-1200, Math.min(1200, evaluation.whiteCp)),
  }));

  for (let index = 0; index < plies.length; index += 1) {
    const ply = plies[index];
    const color = ply.color;
    const sign = color === "w" ? 1 : -1;
    const bestForMover = evaluations[index].whiteCp * sign;
    const playedForMover = evaluations[index + 1].whiteCp * sign;
    const loss = Math.max(0, (bestForMover - playedForMover) / 100);

    const winBefore = winPercent(bestForMover);
    const winAfter = winPercent(Math.min(playedForMover, bestForMover));
    const drop = Math.max(0, winBefore - winAfter);

    let note: MoveNote | null = null;
    if (drop >= 28) note = "blunder";
    else if (drop >= 18) note = "mistake";
    else if (drop >= 9) note = "inaccuracy";

    if (note === "blunder") tallies[color].blunders += 1;
    if (note === "mistake") tallies[color].mistakes += 1;
    if (note === "inaccuracy") tallies[color].inaccuracies += 1;

    const accuracy = accuracyForMove(winBefore, winAfter);
    accuracySums[color] += accuracy;
    accuracyCounts[color] += 1;

    moves.push({
      ply: index + 1,
      color,
      san: ply.san,
      loss,
      drop,
      note,
      accuracy,
    });
  }

  const whiteAccuracy =
    accuracyCounts.w > 0 ? accuracySums.w / accuracyCounts.w : 0;
  const blackAccuracy =
    accuracyCounts.b > 0 ? accuracySums.b / accuracyCounts.b : 0;

  return {
    summary: {
      whiteAccuracy: Math.round(whiteAccuracy * 10) / 10,
      blackAccuracy: Math.round(blackAccuracy * 10) / 10,
      white: tallies.w,
      black: tallies.b,
    },
    moves,
    evalPoints,
    depth: 12,
  };
}
