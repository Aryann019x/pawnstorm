import { Chess, type Color, type Move } from "chess.js";
import type { ParsedGame, ParsedPly } from "./types";

export function parsePgn(pgn: string): ParsedGame {
  const parser = new Chess();
  parser.loadPgn(pgn, { strict: false });

  const headers = parser.getHeaders();
  const history = parser.history({ verbose: true }) as Move[];
  const startFen = headers.FEN || new Chess().fen();

  const replay = new Chess(startFen);
  const plies: ParsedPly[] = [];

  for (const move of history) {
    const applied = replay.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });

    if (!applied) {
      throw new Error(`Could not replay ${move.san}.`);
    }

    plies.push({
      san: applied.san,
      from: applied.from,
      to: applied.to,
      promotion: applied.promotion,
      color: applied.color,
      fenAfter: replay.fen(),
    });
  }

  return { startFen, plies, headers };
}

export function loadFen(fen: string): Chess {
  const game = new Chess();
  game.load(fen);
  return game;
}

export function positionAt(startFen: string, plies: ParsedPly[], ply: number): string {
  if (ply <= 0) return startFen;
  return plies[Math.min(ply, plies.length) - 1]?.fenAfter ?? startFen;
}

export function moveAt(plies: ParsedPly[], ply: number): ParsedPly | null {
  if (ply <= 0) return null;
  return plies[ply - 1] ?? null;
}

export function resultLabel(result: string): string {
  if (result === "1-0") return "White wins";
  if (result === "0-1") return "Black wins";
  if (result === "1/2-1/2") return "Draw";
  return "Unfinished";
}

export function uciToSquares(uci: string | null): { from: string; to: string } | null {
  if (!uci || uci.length < 4) return null;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4) };
}

export function pvToSan(fen: string, pv: string[], limit = 8): string[] {
  const game = new Chess(fen);
  const moves: string[] = [];

  for (const uci of pv.slice(0, limit)) {
    if (uci.length < 4) break;
    try {
      const move = game.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined,
      });
      if (!move) break;
      moves.push(move.san);
    } catch {
      break;
    }
  }

  return moves;
}

export function sideToMove(fen: string): Color {
  return fen.split(" ")[1] === "b" ? "b" : "w";
}

export function gameStatus(fen: string): string | null {
  const game = new Chess(fen);

  if (game.isCheckmate()) {
    return `${game.turn() === "w" ? "Black" : "White"} wins by checkmate`;
  }
  if (game.isStalemate()) return "Draw by stalemate";
  if (game.isInsufficientMaterial()) return "Draw by insufficient material";
  if (game.isThreefoldRepetition()) return "Draw by repetition";
  if (game.isDraw()) return "Draw";
  return null;
}
