"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import { ChessPiece } from "./chess-piece";
import { useTheme } from "./theme-provider";
import type { CaptureEvent } from "@/lib/types";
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
  captureEvent?: CaptureEvent | null;
  className?: string;
  showCoordinates?: boolean;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;
const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king",
};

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

const BLOOD_PARTICLES = ["#c1121f", "#8d0801", "#f04a4a", "#5a0308", "#ff6b5e"];

const CLEAN_PARTICLES = [
  { dx: -32, dy: -24, delay: 0, size: 5, rotation: 80 },
  { dx: 29, dy: -17, delay: 20, size: 4, rotation: 180 },
  { dx: -19, dy: 26, delay: 45, size: 6, rotation: 120 },
  { dx: 35, dy: 25, delay: 10, size: 3, rotation: 240 },
  { dx: -38, dy: 4, delay: 65, size: 4, rotation: 60 },
  { dx: 12, dy: -34, delay: 35, size: 5, rotation: 200 },
  { dx: 22, dy: 36, delay: 55, size: 3, rotation: 300 },
  { dx: -7, dy: 35, delay: 15, size: 4, rotation: 160 },
];

const BLOOD_PARTICLES_POSITIONS = [
  { dx: -34, dy: -22, delay: 0, size: 7 },
  { dx: 28, dy: -28, delay: 25, size: 4 },
  { dx: -17, dy: 30, delay: 45, size: 6 },
  { dx: 38, dy: 23, delay: 12, size: 5 },
  { dx: -42, dy: 5, delay: 60, size: 4 },
  { dx: 14, dy: -38, delay: 35, size: 8 },
  { dx: 29, dy: 38, delay: 50, size: 5 },
  { dx: -6, dy: 39, delay: 8, size: 4 },
  { dx: 42, dy: -4, delay: 70, size: 3 },
  { dx: -27, dy: -40, delay: 20, size: 5 },
];

function CaptureBurst({
  event,
  brutal,
}: {
  event: CaptureEvent;
  brutal: boolean;
}) {
  const dustColor = "var(--color-ink)";

  return (
    <span
      key={event.id}
      className="pointer-events-none absolute inset-0 z-40 overflow-visible"
      aria-hidden="true"
    >
      {brutal ? (
        <>
          <span className="capture-stain" />
          <span className="capture-flash" />
          <span className="capture-shockwave" />
          <span className="capture-slash" />
        </>
      ) : (
        <span className="capture-ring" />
      )}

      <span className="capture-ghost absolute inset-[4%]">
        <span className="piece-plane block h-full w-full">
          <ChessPiece piece={event.piece} color={event.color} />
        </span>
      </span>

      {brutal
        ? BLOOD_PARTICLES_POSITIONS.map((particle, index) => (
            <span
              key={index}
              className="capture-particle capture-blood"
              style={
                {
                  "--dx": `${particle.dx}px`,
                  "--dy": `${particle.dy}px`,
                  "--delay": `${particle.delay}ms`,
                  "--size": `${particle.size}px`,
                  backgroundColor: BLOOD_PARTICLES[index % BLOOD_PARTICLES.length],
                } as CSSProperties
              }
            />
          ))
        : CLEAN_PARTICLES.map((particle, index) => (
            <span
              key={index}
              className="capture-particle capture-dust"
              style={
                {
                  "--dx": `${particle.dx}px`,
                  "--dy": `${particle.dy}px`,
                  "--delay": `${particle.delay}ms`,
                  "--size": `${particle.size}px`,
                  "--rotation": `${particle.rotation}deg`,
                  backgroundColor: dustColor,
                } as CSSProperties
              }
            />
          ))}
    </span>
  );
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
        const coreClass =
          arrow.tone === "alt" ? "board-arrow-alt" : "board-arrow-core";

        return (
          <g key={`${arrow.from}-${arrow.to}-${index}`} opacity={0.9}>
            <line
              x1={sx}
              y1={sy}
              x2={lineEndX}
              y2={lineEndY}
              stroke="var(--board-arrow-edge)"
              strokeWidth={0.16}
              strokeLinecap="round"
            />
            <line
              className={coreClass}
              x1={sx}
              y1={sy}
              x2={lineEndX}
              y2={lineEndY}
              strokeWidth={0.085}
              strokeLinecap="round"
            />
            <polygon
              points={`${tipX},${tipY} ${tipX - ux * 0.34 + px * 0.2},${tipY - uy * 0.34 + py * 0.2} ${tipX - ux * 0.34 - px * 0.2},${tipY - uy * 0.34 - py * 0.2}`}
              fill="var(--board-arrow-edge)"
              stroke="var(--board-arrow-edge)"
              strokeWidth={0.035}
              strokeLinejoin="round"
            />
            <polygon
              className={coreClass}
              strokeWidth={0}
              points={`${tipX - ux * 0.04},${tipY - uy * 0.04} ${tipX - ux * 0.3 + px * 0.14},${tipY - uy * 0.3 + py * 0.14} ${tipX - ux * 0.3 - px * 0.14},${tipY - uy * 0.3 - py * 0.14}`}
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
  captureEvent = null,
  className,
  showCoordinates = true,
}: ChessBoardProps) {
  const { theme } = useTheme();
  const boardRef = useRef<HTMLDivElement>(null);
  const promotionRef = useRef<HTMLDivElement>(null);
  const dragSource = useRef<Square | null>(null);
  const [focusSquare, setFocusSquare] = useState<Square>("e2");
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
    dragSource.current = null;
  }, [fen]);

  useEffect(() => {
    if (!promotion) return;
    const returnFocus = boardRef.current?.querySelector<HTMLButtonElement>(
      `[data-square="${promotion.to}"]`,
    );
    promotionRef.current?.querySelector("button")?.focus({ preventScroll: true });
    return () => returnFocus?.focus({ preventScroll: true });
  }, [promotion]);

  useEffect(() => {
    if (!captureEvent || theme.captures !== "brutal") return;
    const board = boardRef.current;
    if (!board || typeof board.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    board.animate(
      [
        { transform: "translate(0, 0) rotate(0deg)" },
        { transform: "translate(-2px, 1px) rotate(-0.15deg)" },
        { transform: "translate(2px, -1px) rotate(0.15deg)" },
        { transform: "translate(-1px, 0) rotate(0deg)" },
        { transform: "translate(0, 0) rotate(0deg)" },
      ],
      { duration: 150, easing: "ease-out" },
    );
  }, [captureEvent, theme.captures]);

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

  function focusBoardSquare(square: Square) {
    boardRef.current?.querySelector<HTMLButtonElement>(
      `[data-square="${square}"]`,
    )?.focus({ preventScroll: true });
  }

  return (
    <div
      ref={boardRef}
      className={cn(
        "board-shell board-shadow relative w-full rounded-[13px] p-1.5 sm:p-2",
        className,
      )}
    >
      <div className="board-inner relative aspect-square w-full overflow-hidden rounded-[7px]">
        <div
          role="group"
          aria-label="Chess board"
          className="grid h-full w-full grid-cols-8 grid-rows-8"
        >
          {rows.map((rank) =>
            FILES.map((_, fileIndex) => {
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
                  data-square={square}
                  aria-label={`${square}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}` : ", empty"}${isChecked ? ", in check" : ""}${isTarget ? ", legal move" : ""}`}
                  aria-pressed={onMove ? isSelected : undefined}
                  aria-disabled={!interactive}
                  disabled={!onMove && !interactive}
                  tabIndex={onMove && focusSquare === square ? 0 : -1}
                  onFocus={() => setFocusSquare(square)}
                  onClick={() => chooseSquare(square)}
                  onKeyDown={(event) => {
                    const direction = orientation === "w" ? 1 : -1;
                    let nextFile = actualFileIndex;
                    let nextRank: number = rank;
                    switch (event.key) {
                      case "ArrowLeft": nextFile -= direction; break;
                      case "ArrowRight": nextFile += direction; break;
                      case "ArrowUp": nextRank += direction; break;
                      case "ArrowDown": nextRank -= direction; break;
                      case "Escape":
                        setSelected(null);
                        return;
                      default: return;
                    }
                    event.preventDefault();
                    if (nextFile >= 0 && nextFile < 8 && nextRank >= 1 && nextRank <= 8) {
                      focusBoardSquare(`${FILES[nextFile]}${nextRank}` as Square);
                    }
                  }}
                  onDragStart={(event) => {
                    if (!canDrag) {
                      event.preventDefault();
                      return;
                    }
                    dragSource.current = square;
                    setSelected(square);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", square);
                  }}
                  onDragOver={(event) => {
                    if (interactive && dragSource.current === selected && selected && isTarget) {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }
                  }}
                  onDrop={(event) => {
                    if (!dragSource.current || dragSource.current !== selected || !isTarget) return;
                    event.preventDefault();
                    chooseSquare(square);
                  }}
                  onDragEnd={() => {
                    dragSource.current = null;
                  }}
                  draggable={canDrag}
                  className={cn(
                    "board-square relative flex touch-manipulation select-none items-center justify-center p-0",
                    dark ? "board-square-dark" : "board-square-light",
                    canDrag && "cursor-grab active:cursor-grabbing",
                    interactive && isTarget && "cursor-pointer",
                    !interactive && "cursor-default",
                  )}
                >
                  {isLastMove ? (
                    <span className="board-last-move pointer-events-none absolute inset-0 z-0" />
                  ) : null}

                  {isSelected ? (
                    <span className="board-selected pointer-events-none absolute inset-0 z-0" />
                  ) : null}

                  {isChecked ? (
                    <span className="board-check pointer-events-none absolute inset-0 z-0" />
                  ) : null}

                  {showCoordinates ? (
                    <>
                      {fileIndex === 0 ? (
                        <span
                          className="board-coord pointer-events-none absolute left-[5px] top-[3px] z-20"
                          style={{
                            color: dark
                              ? "var(--board-coord-dark)"
                              : "var(--board-coord-light)",
                          }}
                        >
                          {rank}
                        </span>
                      ) : null}
                      {rank ===
                      (orientation === "w" ? 1 : 8) ? (
                        <span
                          className="board-coord pointer-events-none absolute bottom-[2px] right-[4px] z-20"
                          style={{
                            color: dark
                              ? "var(--board-coord-dark)"
                              : "var(--board-coord-light)",
                          }}
                        >
                          {FILES[actualFileIndex]}
                        </span>
                      ) : null}
                    </>
                  ) : null}

                  {piece ? (
                    <span className="piece-slot pointer-events-none relative z-10 block h-[92%] w-[92%]">
                      <span className="piece-plane block h-full w-full">
                        <ChessPiece piece={piece.type} color={piece.color} />
                      </span>
                    </span>
                  ) : null}

                  {isTarget && !isCapture ? (
                    <span className="board-dot pointer-events-none absolute left-1/2 top-1/2 z-10 h-[20%] w-[20%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
                  ) : null}

                  {isCapture ? (
                    <span className="board-capture pointer-events-none absolute inset-[5%] z-10 rounded-full" />
                  ) : null}

                  {captureEvent && captureEvent.square === square ? (
                    <CaptureBurst
                      key={captureEvent.id}
                      event={captureEvent}
                      brutal={theme.captures === "brutal"}
                    />
                  ) : null}
                </button>
              );
            }),
          )}
        </div>

        <BoardArrows arrows={arrows} orientation={orientation} />

        {captureEvent && theme.captures === "brutal" ? (
          <span
            key={captureEvent.id}
            className="capture-vignette"
            aria-hidden="true"
          />
        ) : null}

        {promotion ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#17231b]/60 p-4 backdrop-blur-[2px]">
            <div
              ref={promotionRef}
              role="dialog"
              aria-modal="true"
              aria-label="Choose a promotion piece"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setPromotion(null);
                }
                if (event.key !== "Tab") return;
                const buttons = event.currentTarget.querySelectorAll("button");
                const first = buttons[0];
                const last = buttons[buttons.length - 1];
                const edge = event.shiftKey ? first : last;
                if (event.target === edge) {
                  event.preventDefault();
                  (event.shiftKey ? last : first)?.focus();
                }
              }}
              className="w-full max-w-[280px] rounded-xl border border-ink/20 bg-card p-4 shadow-2xl"
            >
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
                    aria-label={`Promote to ${PIECE_NAMES[pieceType]}`}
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
