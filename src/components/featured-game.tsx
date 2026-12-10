"use client";

import { useState } from "react";
import { Chess, type Move } from "chess.js";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ChessBoard } from "./chess-board";

const START = "r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5";
const LINE = ["Nxe5", "Bxd1", "Bxf7+", "Ke7", "Nd5#"];
const START_MOVE = { from: "c8", to: "g4" } as const;

function buildReplay() {
  const game = new Chess(START);
  return LINE.map((san) => game.move(san));
}

const replay = buildReplay();
const controlClass = "grid size-10 place-items-center rounded-sm border border-ink/20 bg-paper hover:bg-paper-deep disabled:opacity-35 disabled:hover:bg-paper";

function moveLabel(move: Move, index: number) {
  return `${5 + Math.floor(index / 2)}${move.color === "w" ? "." : "..."} ${move.san}`;
}

export function FeaturedGame() {
  const [ply, setPly] = useState(0);
  const move = replay[ply - 1];

  return (
    <figure className="mx-auto w-full max-w-[480px]">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
        <span className="text-sm font-bold">Légal&apos;s mate</span>
        <span className="text-xs text-ink-soft">Légal vs. Saint Brie</span>
      </figcaption>
      <ChessBoard fen={move?.after ?? START} lastMove={move ?? START_MOVE} interactive={false} />
      <div className="mt-3 border border-ink/20 bg-card p-3">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm font-semibold" aria-live="polite">
            {move ? moveLabel(move, ply - 1) : "White to move"}
            {ply === replay.length && <span className="ml-2 text-xs text-ink-soft">Checkmate</span>}
          </p>
          <div className="flex shrink-0 gap-2">
            <button type="button" className={controlClass} disabled={ply === 0} aria-label="Previous position" onClick={() => setPly(ply - 1)}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" className={controlClass} disabled={ply === replay.length} aria-label="Next position" onClick={() => setPly(ply + 1)}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Featured game moves">
          {replay.map((entry, index) => (
            <button
              key={entry.san}
              type="button"
              aria-pressed={ply === index + 1}
              onClick={() => setPly(index + 1)}
              className="min-h-8 rounded-sm px-2 font-mono text-xs text-ink-soft hover:bg-paper-deep aria-pressed:bg-pine aria-pressed:text-paper"
            >
              {moveLabel(entry, index)}
            </button>
          ))}
        </div>
      </div>
    </figure>
  );
}
