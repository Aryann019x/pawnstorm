"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import { ChessPiece } from "./chess-piece";
import { cn } from "@/lib/format";

interface BoardPiece {
  type: PieceSymbol;
  color: Color;
}

interface Arrow {
  from: Square;
  to: Square;
  tone?: "best" | "alt";
}

interface ChessBoardProps {
  fen: string;
  orientation?: Color;
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean | void;
  interactive?: boolean;
  lastMove?: { from: Square; to: Square } | null;
  arrows?: Arrow[];
  className?: string;
  showCoordinates?: boolean;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;
const LIGHT = "#e9dfc7";
const DARK = "#55745a";

function parseBoard(fen: string): Map<Square, BoardPiece> {
  const pieces = new Map<Square, BoardPiece>();
  const rows = fen.split(" ")[0]?.split("/") ?? [];

  rows.forEach((row, rowIndex) => {
    let fileIndex = 0;
    for (const char of row) {
      if (/\d/.test(char)) {
        fileIndex += Number(char);
        continue;
      }

      const square = `${FILES[fileIndex]}${8 - rowIndex}` as Square;
      pieces.set(square, {
        type: char.toLowerCase() as PieceSymbol,
        color: char === char.toUpperCase() ? "w" : "b",
      });
      fileIndex += 1;
    }
  });

  return pieces;
}

function centerOf(square: Square, orientation: Color): { x: number; y: number } {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return {
    x: orientation === "w" ? file + 0.5 : 7 - file + 0.5,
    y: orientation === "w" ? 7 - rank + 0.5 : rank + 0.5,
  };
}

function BoardArrows({
  arrows,
  orientation,
}: {
  arrows: Arrow[];
  orientation: Color;
}) {
  return (
    <svg
      viewBox="0 0 8 8"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      aria-hidden="true"
    >
      {arrows.slice(0, 2).map((arrow, index) => {
        const start = centerOf(arrow.from, orientation);
        const end = centerOf(arrow.to, orientation);
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);
        if (length < 0.2) return null;

        const ux = dx / length;
        const uy = dy / length;
        const sx = start.x + ux * 0.24;
        const sy = start.y + uy * 0.24;
        const tipX = end.x - ux * 0.18;
        const tipY = end.y - uy * 0.18;
        const lineEndX = tipX - ux * 0.28;
        const lineEndY = tipY - uy * 0.28;
        const px = -uy;
        const py = ux;
        const tone =
          arrow.tone === "alt"
            ? { core: "#f1a477", edge: "#45251a" }
            : { core: "#e1ee9b", edge: "#1b2b1e" };

        return (
          <g key={`${arrow.from}-${arrow.to}-${index}`} opacity={0.88}>
            <line
              x1={sx}
              y1={sy}
              x2={lineEndX}
              y2={lineEndY}
              stroke={tone.edge}
              strokeWidth={0.15}
              strokeLinecap="round"
            />
            <line
              x1={sx}
              y1={sy}
              x2={lineEndX}
              y2={lineEndY}
              stroke={tone.core}
              strokeWidth={0.085}
              strokeLinecap="round"
            />
            <polygon
              points={`${tipX},${tipY} ${tipX - ux * 0.34 + px * 0.2},${tipY - uy * 0.34 + py * 0.2} ${tipX - ux * 0.34 - px * 0.2},${tipY - uy * 0.34 - py * 0.2}`}
              fill={tone.edge}
              stroke={tone.edge}
              strokeWidth={0.035}
              strokeLinejoin="round"
            />
            <polygon
              points={`${tipX - ux * 0.04},${tipY - uy * 0.04} ${tipX - ux * 0.3 + px * 0.14},${tipY - uy * 0.3 + py * 0.14} ${tipX - ux * 0.3 - px * 0.14},${tipY - uy * 0.3 - py * 0.14}`}
              fill={tone.core}
            />
          </g>
        );
      })}
    </svg>
  );
}

export function ChessBoard({
  fen,
  orientation = "w",
  onMove,
  interactive = true,
  lastMove = null,
  arrows = [],
  className,
  showCoordinates = true,
}: ChessBoardProps) {
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{
    from: Square;
    to: Square;
    color: Color;
  } | null>(null);

  const game = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const pieces = useMemo(() => parseBoard(fen), [fen]);

  const legalMoves = useMemo(() => {
    if (!selected) return [];
    try {
      return game.moves({ square: selected, verbose: true });
    } catch {
      return [];
    }
  }, [game, selected]);

  const legalTargets = useMemo(() => {
    const targets = new Map<Square, Move[]>();
    for (const move of legalMoves) {
      const existing = targets.get(move.to) ?? [];
      existing.push(move);
      targets.set(move.to, existing);
    }
    return targets;
  }, [legalMoves]);

  const checkedKing = useMemo(() => {
    if (!game.isCheck()) return null;
    const kingColor = game.turn();
    for (const [square, piece] of pieces.entries()) {
      if (piece.type === "k" && piece.color === kingColor) return square;
    }
    return null;
  }, [game, pieces]);

  useEffect(() => {
    setSelected(null);
    setPromotion(null);
  }, [fen]);

  useEffect(() => {
    if (!promotion) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPromotion(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [promotion]);

  function chooseSquare(square: Square) {
    if (!interactive || !onMove) return;

    if (selected) {
      const options = legalTargets.get(square);
      if (options && options.length > 0) {
        if (options.some((move) => move.promotion)) {
          setPromotion({
            from: selected,
            to: square,
            color: pieces.get(selected)?.color ?? game.turn(),
          });
          return;
        }

        setSelected(null);
        onMove(selected, square);
        return;
      }
    }

    const piece = pieces.get(square);
    if (piece && piece.color === game.turn()) {
      setSelected(square);
    } else {
      setSelected(null);
    }
  }

  function completePromotion(piece: PieceSymbol) {
    if (!promotion || !onMove) return;
    const { from, to } = promotion;
    setPromotion(null);
    setSelected(null);
    onMove(from, to, piece);
  }

  const rows = orientation === "w" ? RANKS : [...RANKS].reverse();

  return (
    <div
      className={cn(
        "board-shadow relative w-full rounded-[13px] border border-[#1d3125] bg-[#21392a] p-1.5 sm:p-2",
        className,
      )}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[7px]">
        <div
          role="grid"
          aria-label="Chess board"
          className="grid h-full w-full grid-cols-8 grid-rows-8"
        >
          {rows.map((rank) =>
            FILES.map((file, fileIndex) => {
              const actualFileIndex =
                orientation === "w" ? fileIndex : 7 - fileIndex;
              const square = `${FILES[actualFileIndex]}${rank}` as Square;
              const piece = pieces.get(square);
              const dark = (actualFileIndex + (rank - 1)) % 2 === 0;
              const isSelected = selected === square;
              const isLastMove =
                lastMove?.from === square || lastMove?.to === square;
              const isTarget = legalTargets.has(square);
              const isCapture = isTarget && Boolean(piece);
              const isChecked = checkedKing === square;
              const canDrag =
                interactive &&
                piece !== undefined &&
                piece.color === game.turn() &&
                Boolean(onMove);

              return (
                <button
                  key={square}
                  type="button"
                  role="gridcell"
                  aria-label={`${square}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${piece.type}` : ", empty"}`}
                  aria-pressed={isSelected}
                  disabled={!interactive}
                  onClick={() => chooseSquare(square)}
                  onDragStart={(event) => {
                    if (!canDrag) {
                      event.preventDefault();
                      return;
                    }
                    setSelected(square);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", square);
                  }}
                  onDragOver={(event) => {
                    if (selected && isTarget) {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    chooseSquare(square);
                  }}
                  draggable={canDrag}
                  className={cn(
                    "relative flex touch-manipulation select-none items-center justify-center p-0",
                    interactive && piece ? "cursor-grab active:cursor-grabbing" : "",
                    !interactive && "cursor-default",
                  )}
                  style={{ backgroundColor: dark ? DARK : LIGHT }}
                >
                  {isLastMove ? (
                    <span className="pointer-events-none absolute inset-0 z-0 bg-[#e7d27b]/35" />
                  ) : null}

                  {isSelected ? (
                    <span className="pointer-events-none absolute inset-0 z-0 bg-[#ddeb9c]/40 shadow-[inset_0_0_0_3px_rgba(27,43,30,0.28)]" />
                  ) : null}

                  {isChecked ? (
                    <span className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle,rgba(184,54,38,0.62),rgba(184,54,38,0.08)_68%)]" />
                  ) : null}

                  {showCoordinates ? (
                    <>
                      {fileIndex === 0 ? (
                        <span
                          className="pointer-events-none absolute left-[5px] top-[3px] z-20 font-mono text-[8px] font-medium sm:text-[9px]"
                          style={{
                            color: dark
                              ? "rgba(243,238,226,0.62)"
                              : "rgba(34,58,42,0.6)",
                            textShadow: dark
                              ? "0 1px 1px rgba(0,0,0,0.35)"
                              : "0 1px 1px rgba(255,255,255,0.2)",
                          }}
                        >
                          {rank}
                        </span>
                      ) : null}
                      {rank ===
                      (orientation === "w" ? 1 : 8) ? (
                        <span
                          className="pointer-events-none absolute bottom-[2px] right-[4px] z-20 font-mono text-[8px] font-medium sm:text-[9px]"
                          style={{
                            color: dark
                              ? "rgba(243,238,226,0.62)"
                              : "rgba(34,58,42,0.6)",
                            textShadow: dark
                              ? "0 1px 1px rgba(0,0,0,0.35)"
                              : "0 1px 1px rgba(255,255,255,0.2)",
                          }}
                        >
                          {FILES[actualFileIndex]}
                        </span>
                      ) : null}
                    </>
                  ) : null}

                  {piece ? (
                    <span className="pointer-events-none relative z-10 block h-[92%] w-[92%]">
                      <ChessPiece piece={piece.type} color={piece.color} />
                    </span>
                  ) : null}

                  {isTarget && !isCapture ? (
                    <span className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-[20%] w-[20%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e5efab]/80 shadow-[0_0_0_1px_rgba(22,35,25,0.22)]" />
                  ) : null}

                  {isCapture ? (
                    <span className="pointer-events-none absolute inset-[5%] z-10 rounded-full border-[3px] border-[#e5efab]/85 shadow-[inset_0_0_0_1px_rgba(22,35,25,0.15)]" />
                  ) : null}
                </button>
              );
            }),
          )}
        </div>

        <BoardArrows arrows={arrows} orientation={orientation} />

        {promotion ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#17231b]/60 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-[280px] rounded-xl border border-ink/20 bg-card p-4 shadow-2xl">
              <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">
                Promote to
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {(["q", "r", "b", "n"] as PieceSymbol[]).map((pieceType) => (
                  <button
                    key={pieceType}
                    type="button"
                    onClick={() => completePromotion(pieceType)}
                    className="flex aspect-square items-center justify-center rounded-lg border border-ink/15 bg-paper p-1.5 transition-colors hover:border-pine hover:bg-paper-deep"
                    aria-label={`Promote to ${pieceType}`}
                  >
                    <ChessPiece piece={pieceType} color={promotion.color} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPromotion(null)}
                className="mt-3 w-full rounded-lg py-1.5 text-xs font-semibold text-ink-soft hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
