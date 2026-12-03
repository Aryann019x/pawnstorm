"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Chess,
  type Color,
  type PieceSymbol,
  type Square,
} from "chess.js";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  FileUp,
  FlipVertical2,
  Gauge,
  Loader2,
  RotateCcw,
  Sparkles,
  Square as StopIcon,
  X,
} from "lucide-react";
import { ChessBoard } from "@/components/chess-board";
import { ChessPiece } from "@/components/chess-piece";
import { TIME_CONTROLS } from "@/lib/chess-data";
import type { EngineLine } from "@/lib/engine";
import { EngineCancelled } from "@/lib/engine";
import {
  formatEval,
  scoreToWhiteCp,
  whiteWinProbability,
  cn,
} from "@/lib/format";
import {
  gameStatus,
  loadFen,
  moveAt,
  parsePgn,
  positionAt,
  pvToSan,
  sideToMove,
  uciToSquares,
} from "@/lib/pgn";
import { captureEventFromMove } from "@/lib/captures";
import { loadProfile, saveReview } from "@/lib/profile";
import { reviewGame, type ReviewResult } from "@/lib/review";
import type { CaptureEvent, GameRecord, ParsedPly } from "@/lib/types";
import { useStockfish } from "@/lib/use-stockfish";

type ImportMode = "pgn" | "fen";

type ReviewState =
  | { status: "idle" }
  | { status: "running"; done: number; total: number }
  | { status: "done"; result: ReviewResult }
  | { status: "error"; message: string };

const FULL_START = new Chess().fen();

function cnDate(record: GameRecord): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(record.playedAt));
}

function timeControlName(record: GameRecord): string {
  return (
    TIME_CONTROLS.find((control) => control.id === record.timeControlId)?.name ??
    record.timeControlId
  );
}

function noteGlyph(note: "inaccuracy" | "mistake" | "blunder"): string {
  if (note === "blunder") return "??";
  if (note === "mistake") return "?";
  return "?!";
}

function noteClass(note: "inaccuracy" | "mistake" | "blunder"): string {
  if (note === "blunder") return "move-blunder";
  if (note === "mistake") return "move-mistake";
  return "move-inaccuracy";
}

function EvalBar({
  whiteProbability,
  orientation,
}: {
  whiteProbability: number;
  orientation: Color;
}) {
  const percentage = Math.max(2, Math.min(98, whiteProbability * 100));

  return (
    <div
      className="relative hidden w-3.5 shrink-0 overflow-hidden rounded-full border border-ink/20 sm:block"
      style={{ backgroundColor: "var(--board-frame)" }}
      title="Evaluation bar"
    >
      <div
        className={cn(
          "absolute inset-x-0 transition-[height] duration-300",
          orientation === "w" ? "bottom-0" : "top-0",
        )}
        style={{ height: `${percentage}%`, backgroundColor: "var(--piece-light)" }}
      />
    </div>
  );
}

function EvalGraph({ points }: { points: { ply: number; cp: number }[] }) {
  if (points.length < 2) return null;

  const width = 380;
  const height = 88;
  const clamped = points.map((point) => ({
    ply: point.ply,
    cp: Math.max(-1000, Math.min(1000, point.cp)),
  }));
  const x = (index: number) => (index / (clamped.length - 1)) * width;
  const y = (cp: number) => 44 - (cp / 1000) * 34;
  const line = clamped.map((point, index) => `${x(index)},${y(point.cp)}`).join(" ");
  const area = `M 0,${height} L ${clamped
    .map((point, index) => `${x(index)},${y(point.cp)}`)
    .join(" L ")} L ${width},${height} Z`;

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-ink/10 bg-paper p-3">
      <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-ink-soft">
        <span>Evaluation</span>
        <span>White advantage up</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 h-auto w-full">
        <defs>
          <linearGradient id="review-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-pine)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--color-pine)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line
          x1="0"
          y1="44"
          x2={width}
          y2="44"
          stroke="var(--color-ink)"
          strokeOpacity="0.15"
          strokeDasharray="3 4"
        />
        <path d={area} fill="url(#review-area)" />
        <polyline
          points={line}
          fill="none"
          stroke="var(--color-pine)"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function ReviewCard({
  review,
  onStart,
  onCancel,
  onReviewAgain,
  canReview,
  engineReady,
  saved,
}: {
  review: ReviewState;
  onStart: () => void;
  onCancel: () => void;
  onReviewAgain: () => void;
  canReview: boolean;
  engineReady: boolean;
  saved: boolean;
}) {
  if (review.status === "idle") {
    if (!canReview) return null;

    return (
      <div className="card-surface rounded-2xl p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-ink-soft">Game review</p>
            <h3 className="mt-1 text-base font-semibold">Find the turning points</h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-soft">
              Engine-check every move for accuracy, mistakes, and blunders. A
              full game usually takes under a minute.
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper-deep">
            <Sparkles className="h-4 w-4 text-pine" />
          </span>
        </div>
        <button
          type="button"
          onClick={onStart}
          disabled={!engineReady}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-pine px-4 py-2.5 text-xs font-semibold text-paper transition-colors hover:bg-pine-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {engineReady ? "Review this game" : "Waiting for engine"}
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        {saved ? (
          <p className="mt-2 text-center text-[10px] text-ink-soft">
            This game already has a saved review. Running it again will replace
            the saved numbers.
          </p>
        ) : null}
      </div>
    );
  }

  if (review.status === "running") {
    const progress = Math.round((review.done / review.total) * 100);
    return (
      <div className="rounded-2xl border border-pine/25 bg-pine/[0.06] p-5">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-pine" />
          <p className="text-sm font-semibold">Reviewing every move</p>
        </div>
        <p className="mt-1.5 text-xs text-ink-soft">
          Evaluating position {review.done} of {review.total}.
        </p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-paper-deep">
          <div
            className="h-full rounded-full bg-pine transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-[10px] text-ink-soft">{progress}%</span>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-clay hover:underline"
          >
            <StopIcon className="h-3 w-3 fill-current" />
            Stop
          </button>
        </div>
      </div>
    );
  }

  if (review.status === "error") {
    return (
      <div className="rounded-2xl border border-clay/25 bg-clay/[0.05] p-5">
        <p className="text-sm font-semibold text-clay">The review stopped</p>
        <p className="mt-1.5 text-xs text-ink-soft">{review.message}</p>
        <button
          type="button"
          onClick={onReviewAgain}
          className="mt-3 text-xs font-semibold text-pine hover:text-clay"
        >
          Try again
        </button>
      </div>
    );
  }

  const result = review.result;
  const summary = result.summary;

  return (
    <div className="card-surface rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-ink-soft">Game review</p>
          <h3 className="mt-1 text-base font-semibold">The numbers</h3>
        </div>
        <button
          type="button"
          onClick={onReviewAgain}
          className="text-[11px] font-semibold text-ink-soft hover:text-ink"
        >
          Run again
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {[
          { label: "White", value: summary.whiteAccuracy, tally: summary.white, color: "w" as Color },
          { label: "Black", value: summary.blackAccuracy, tally: summary.black, color: "b" as Color },
        ].map((side) => (
          <div key={side.label} className="rounded-xl bg-paper p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-sm p-0.5"
                  style={{
                    backgroundColor:
                      side.color === "w" ? "var(--board-dark)" : "var(--board-light)",
                  }}
                >
                  <ChessPiece piece="k" color={side.color} />
                </span>
                {side.label}
              </span>
              <span className="font-mono text-sm font-semibold">
                {side.value.toFixed(1)}%
              </span>
            </div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full rounded-full bg-pine"
                style={{ width: `${side.value}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-[9px] text-ink-soft">
              <span>{side.tally.blunders} blunder{side.tally.blunders === 1 ? "" : "s"}</span>
              <span>{side.tally.mistakes} mistake{side.tally.mistakes === 1 ? "" : "s"}</span>
              <span>{side.tally.inaccuracies} inacc.</span>
            </div>
          </div>
        ))}
      </div>

      <EvalGraph points={result.evalPoints} />

      <p className="mt-3 text-[10px] leading-relaxed text-ink-soft">
        Evaluated at depth {result.depth}. Move symbols (?! ? ??) are shown in
        the move list.
      </p>
    </div>
  );
}

export function AnalysisClient() {
  const searchParams = useSearchParams();
  const { engine, status: engineStatus, error: engineError } = useStockfish(true);

  const [startFen, setStartFen] = useState(FULL_START);
  const [plies, setPlies] = useState<ParsedPly[]>([]);
  const [currentPly, setCurrentPly] = useState(0);
  const [orientation, setOrientation] = useState<Color>("w");
  const [lines, setLines] = useState<EngineLine[]>([]);
  const [depth, setDepth] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [engineOn, setEngineOn] = useState(true);
  const [selectedLine, setSelectedLine] = useState(0);
  const [activeGame, setActiveGame] = useState<GameRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>("pgn");
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [review, setReview] = useState<ReviewState>({ status: "idle" });
  const [copied, setCopied] = useState(false);
  const [loadedFromUrl, setLoadedFromUrl] = useState(false);
  const [captureEvent, setCaptureEvent] = useState<CaptureEvent | null>(null);

  const analysisRun = useRef(0);
  const abortReview = useRef<AbortController | null>(null);
  const moveListRef = useRef<HTMLDivElement>(null);

  const currentFen = positionAt(startFen, plies, currentPly);
  const turn = sideToMove(currentFen);
  const lastMove = moveAt(plies, currentPly);
  const terminal = gameStatus(currentFen);
  const currentLine = lines[selectedLine] ?? lines[0] ?? null;
  const arrow = currentLine ? uciToSquares(currentLine.pv[0]) : null;
  const evalLabel = currentLine ? formatEval(currentLine.score, turn) : "0.0";
  const whiteProb = currentLine
    ? whiteWinProbability(scoreToWhiteCp(currentLine.score, turn))
    : 0.5;

  const currentMoveLabel = useMemo(() => {
    if (currentPly === 0) return "Starting position";
    const ply = plies[currentPly - 1];
    const moveNumber = Math.ceil(currentPly / 2);
    return `${moveNumber}${ply.color === "w" ? "." : "..."} ${ply.san}`;
  }, [currentPly, plies]);

  const reviewRunning = review.status === "running";
  const canReview = plies.length > 0;

  useEffect(() => {
    if (loadedFromUrl) return;
    setLoadedFromUrl(true);

    const gameId = searchParams.get("game");
    if (!gameId) return;

    const profile = loadProfile();
    const record = profile.games.find((game) => game.id === gameId);
    if (!record) return;

    try {
      const parsed = parsePgn(record.pgn);
      setStartFen(parsed.startFen);
      setPlies(parsed.plies);
      setCurrentPly(0);
      setOrientation(record.playerColor);
      setActiveGame(record);
    } catch {
      // A malformed saved game should not block the analysis board.
    }
  }, [loadedFromUrl, searchParams]);

  useEffect(() => {
    if (!engineOn || reviewRunning || terminal) {
      setAnalyzing(false);
      return;
    }

    const run = analysisRun.current + 1;
    analysisRun.current = run;
    setAnalyzing(true);

    const timer = window.setTimeout(async () => {
      if (analysisRun.current !== run) return;

      try {
        const snapshot = await engine.analyse(currentFen, {
          multiPv: 3,
          depth: 18,
          movetime: 1700,
          onUpdate: (update) => {
            if (analysisRun.current !== run) return;
            setLines(update.lines);
            setDepth(update.depth);
          },
        });

        if (analysisRun.current !== run) return;
        setLines(snapshot.lines);
        setDepth(snapshot.depth);
        setAnalyzing(false);
      } catch (error) {
        if (error instanceof EngineCancelled) return;
        if (analysisRun.current === run) setAnalyzing(false);
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      analysisRun.current += 1;
    };
  }, [currentFen, engine, engineOn, reviewRunning, terminal]);

  useEffect(() => {
    setSelectedLine(0);
  }, [currentFen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setCurrentPly((value) => Math.max(0, value - 1));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setCurrentPly((value) => Math.min(plies.length, value + 1));
      } else if (event.key === "Home") {
        event.preventDefault();
        setCurrentPly(0);
      } else if (event.key === "End") {
        event.preventDefault();
        setCurrentPly(plies.length);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [plies.length]);

  useEffect(() => {
    const list = moveListRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>("[data-active-move='true']");
    if (active) active.scrollIntoView({ block: "nearest" });
  }, [currentPly]);

  useEffect(() => {
    return () => {
      abortReview.current?.abort();
      abortReview.current = null;
    };
  }, []);

  const resetReview = useCallback(() => {
    setReview({ status: "idle" });
  }, []);

  const onBoardMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      if (reviewRunning) return;
      const game = new Chess(currentFen);
      let move;
      try {
        move = game.move({ from, to, promotion });
      } catch {
        return;
      }
      if (!move) return;

      const capture = captureEventFromMove(move);
      if (capture) {
        setCaptureEvent(capture);
        window.setTimeout(() => {
          setCaptureEvent((current) =>
            current?.id === capture.id ? null : current,
          );
        }, 680);
      }

      const nextPly: ParsedPly = {
        san: move.san,
        from: move.from,
        to: move.to,
        promotion: move.promotion,
        color: move.color,
        fenAfter: game.fen(),
      };

      setPlies((previous) => [...previous.slice(0, currentPly), nextPly]);
      setCurrentPly((value) => Math.min(value, currentPly) + 1);
      setActiveGame(null);
      resetReview();
    },
    [currentFen, currentPly, resetReview, reviewRunning],
  );

  const startReview = useCallback(async () => {
    if (plies.length === 0 || reviewRunning) return;

    engine.cancel();
    analysisRun.current += 1;
    setAnalyzing(false);
    setReview({ status: "running", done: 0, total: plies.length + 1 });

    const controller = new AbortController();
    abortReview.current = controller;

    try {
      const result = await reviewGame(engine, startFen, plies, {
        signal: controller.signal,
        onProgress: (done, total) => {
          if (controller.signal.aborted) return;
          setReview({ status: "running", done, total });
        },
      });

      if (controller.signal.aborted) return;
      setReview({ status: "done", result });

      if (activeGame) {
        const profile = loadProfile();
        const updated = saveReview(profile, activeGame.id, result.summary);
        const refreshed = updated.games.find((game) => game.id === activeGame.id);
        if (refreshed) setActiveGame(refreshed);
      }
    } catch (error) {
      if (controller.signal.aborted || error instanceof EngineCancelled) {
        setReview({ status: "idle" });
        return;
      }
      setReview({
        status: "error",
        message:
          error instanceof Error ? error.message : "The engine stopped unexpectedly.",
      });
    } finally {
      if (abortReview.current === controller) abortReview.current = null;
    }
  }, [activeGame, engine, plies, reviewRunning, startFen]);

  function cancelReview() {
    abortReview.current?.abort();
    abortReview.current = null;
    engine.cancel();
    setReview({ status: "idle" });
  }

  function openImport(mode: ImportMode = "pgn") {
    setImportMode(mode);
    setImportError(null);
    setImportText("");
    setImportOpen(true);
  }

  function runImport() {
    const text = importText.trim();
    if (!text) {
      setImportError("Paste a PGN or FEN first.");
      return;
    }

    try {
      if (importMode === "fen") {
        const game = loadFen(text);
        setStartFen(game.fen());
        setPlies([]);
        setCurrentPly(0);
        setOrientation("w");
        setActiveGame(null);
        resetReview();
      } else {
        const parsed = parsePgn(text);
        setStartFen(parsed.startFen);
        setPlies(parsed.plies);
        setCurrentPly(0);
        setOrientation("w");
        setActiveGame(null);
        resetReview();
      }

      setImportOpen(false);
      setImportError(null);
    } catch {
      setImportError(
        importMode === "fen"
          ? "That FEN doesn't look valid. Check the position string."
          : "That PGN couldn't be read. Check the moves and try again.",
      );
    }
  }

  function resetBoard() {
    if (reviewRunning) return;
    setStartFen(FULL_START);
    setPlies([]);
    setCurrentPly(0);
    setOrientation("w");
    setActiveGame(null);
    setEngineOn(true);
    resetReview();
  }

  async function copyFen() {
    try {
      await navigator.clipboard.writeText(currentFen);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  const moveRows = useMemo(() => {
    const rows: {
      number: number;
      white?: { ply: number; san: string };
      black?: { ply: number; san: string };
    }[] = [];

    plies.forEach((ply, index) => {
      const rowIndex = Math.floor(index / 2);
      if (!rows[rowIndex]) rows[rowIndex] = { number: rowIndex + 1 };
      const entry = { ply: index + 1, san: ply.san };
      if (ply.color === "w") rows[rowIndex].white = entry;
      else rows[rowIndex].black = entry;
    });

    return rows;
  }, [plies]);

  const annotations = useMemo(() => {
    if (review.status !== "done") return new Map<number, "inaccuracy" | "mistake" | "blunder">();
    return new Map(
      review.result.moves
        .filter((move) => move.note)
        .map((move) => [move.ply, move.note as "inaccuracy" | "mistake" | "blunder"]),
    );
  }, [review]);

  return (
    <div className="shell pb-10 pt-8 sm:pt-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-ink-soft">Analysis board</p>
          <h1 className="display mt-2 text-4xl leading-[0.98] tracking-[-0.035em] sm:text-5xl">
            See what was
            <span className="italic text-pine"> really </span>
            there.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            Paste a game or a position, step through every move, and let
            Stockfish show you the line you missed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openImport("pgn")}
            disabled={reviewRunning}
            className="inline-flex items-center gap-2 rounded-full bg-pine px-4 py-2.5 text-xs font-semibold text-paper transition-colors hover:bg-pine-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileUp className="h-3.5 w-3.5" />
            Import PGN
          </button>
          <button
            type="button"
            onClick={() => openImport("fen")}
            disabled={reviewRunning}
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold transition-colors hover:border-ink/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            FEN
          </button>
          <button
            type="button"
            onClick={resetBoard}
            disabled={reviewRunning}
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold transition-colors hover:border-ink/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {activeGame ? (
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-pine/20 bg-pine/[0.055] px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="font-semibold">
              {activeGame.mode === "ai"
                ? `You vs ${activeGame.opponent?.label ?? "Stockfish"}`
                : "Saved game"}
            </span>
            <span className="text-ink-soft">
              {activeGame.result === "win"
                ? "Win"
                : activeGame.result === "loss"
                  ? "Loss"
                  : "Draw"}{" "}
              · {activeGame.ratingDelta !== null
                ? `${activeGame.ratingDelta >= 0 ? "+" : ""}${activeGame.ratingDelta}`
                : "Casual"}{" "}
              · {timeControlName(activeGame)} · {cnDate(activeGame)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/stats"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft hover:text-ink"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to stats
            </Link>
            {activeGame.review ? (
              <span className="rounded-full bg-paper px-2.5 py-1 font-mono text-[10px]">
                Saved review · W {activeGame.review.whiteAccuracy.toFixed(1)} · B{" "}
                {activeGame.review.blackAccuracy.toFixed(1)}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <div className="analysis-board mx-auto w-full lg:sticky lg:top-[94px]">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-medium">{currentMoveLabel}</p>
              <p className="mt-0.5 text-[10px] text-ink-soft">
                {terminal ?? `${turn === "w" ? "White" : "Black"} to move`}
              </p>
            </div>
            <span
              className={cn(
                "rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold",
                evalLabel.startsWith("-")
                  ? "border-ink/15 bg-card"
                  : "border-pine/20 bg-pine/[0.07] text-pine",
              )}
            >
              {evalLabel}
            </span>
          </div>

          <div className="flex items-stretch gap-2">
            <EvalBar
              whiteProbability={whiteProb}
              orientation={orientation}
            />
            <div className="min-w-0 flex-1">
              <ChessBoard
                fen={currentFen}
                orientation={orientation}
                onMove={onBoardMove}
                interactive={!reviewRunning}
                lastMove={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
                captureEvent={captureEvent}
                arrows={
                  arrow && !terminal
                    ? [{ from: arrow.from as Square, to: arrow.to as Square, tone: "best" }]
                    : []
                }
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <NavButton
                label="Start"
                onClick={() => setCurrentPly(0)}
                disabled={currentPly === 0}
              >
                <ChevronsLeft className="h-4 w-4" />
              </NavButton>
              <NavButton
                label="Previous move"
                onClick={() => setCurrentPly((value) => Math.max(0, value - 1))}
                disabled={currentPly === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </NavButton>
              <NavButton
                label="Next move"
                onClick={() =>
                  setCurrentPly((value) => Math.min(plies.length, value + 1))
                }
                disabled={currentPly >= plies.length}
              >
                <ChevronRight className="h-4 w-4" />
              </NavButton>
              <NavButton
                label="End"
                onClick={() => setCurrentPly(plies.length)}
                disabled={currentPly >= plies.length}
              >
                <ChevronsRight className="h-4 w-4" />
              </NavButton>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOrientation((value) => (value === "w" ? "b" : "w"))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 py-2 text-[11px] font-medium text-ink-soft hover:border-ink/30 hover:text-ink"
                title="Flip board"
              >
                <FlipVertical2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Flip</span>
              </button>
              <button
                type="button"
                onClick={copyFen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-ink/15 px-2.5 py-2 text-[11px] font-medium text-ink-soft hover:border-ink/30 hover:text-ink"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{copied ? "Copied" : "FEN"}</span>
              </button>
            </div>
          </div>

          <p className="mt-2 text-center text-[10px] text-ink-soft sm:text-left">
            Use ← → keys to move through the game. Drag a piece to explore a
            different line.
          </p>
        </div>

        <div className="space-y-4">
          <div className="card-surface overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-pine" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em]">
                  Engine
                </h2>
                {analyzing ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-clay soft-pulse" />
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-ink-soft">
                  {engineStatus === "error"
                    ? "offline"
                    : depth > 0
                      ? `depth ${depth}`
                      : engineStatus === "loading"
                        ? "loading"
                        : "ready"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={engineOn}
                  onClick={() => {
                    if (engineOn) {
                      engine.cancel();
                      analysisRun.current += 1;
                      setAnalyzing(false);
                    }
                    setEngineOn(!engineOn);
                  }}
                  className={cn(
                    "relative h-5 w-9 rounded-full transition-colors",
                    engineOn ? "bg-pine" : "bg-ink/20",
                  )}
                  aria-label="Toggle engine analysis"
                >
                  <span
                    className={cn(
                      "absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-paper transition-transform",
                      engineOn ? "translate-x-[16px]" : "translate-x-0",
                    )}
                  />
                </button>
              </div>
            </div>

            <div className="p-4">
              {engineStatus === "error" ? (
                <div className="rounded-xl border border-clay/25 bg-clay/[0.05] p-3 text-xs leading-relaxed text-ink-soft">
                  {engineError ?? "The engine could not load."} Try a modern
                  browser with WebAssembly enabled.
                </div>
              ) : !engineOn ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center text-center">
                  <Gauge className="h-5 w-5 text-ink-soft/50" />
                  <p className="mt-2 text-xs font-medium">Engine paused</p>
                  <p className="mt-1 max-w-[220px] text-[10px] text-ink-soft">
                    Turn it back on to get the best move in this position.
                  </p>
                </div>
              ) : terminal ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper-deep p-2">
                    <ChessPiece piece="k" color={turn === "w" ? "b" : "w"} />
                  </span>
                  <p className="mt-2 text-xs font-semibold">{terminal}</p>
                  <p className="mt-1 text-[10px] text-ink-soft">
                    Step back to keep analysing.
                  </p>
                </div>
              ) : lines.length === 0 ? (
                <div className="space-y-2.5">
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 rounded-lg border border-ink/10 px-3 py-3"
                    >
                      <span className="h-5 w-5 animate-pulse rounded bg-paper-deep" />
                      <span className="h-3 flex-1 animate-pulse rounded bg-paper-deep" />
                    </div>
                  ))}
                  <p className="pt-1 text-center text-[10px] text-ink-soft">
                    {engineStatus === "loading" ? "Starting Stockfish..." : "Thinking..."}
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {lines.map((line, index) => {
                    const selected = selectedLine === index;
                    const sanLine = pvToSan(currentFen, line.pv, 7).join(" ");

                    return (
                      <button
                        key={`${line.rank}-${line.pv[0]}`}
                        type="button"
                        onClick={() => setSelectedLine(index)}
                        className={cn(
                          "flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2.5 text-left transition-colors",
                          selected
                            ? "border-pine/25 bg-pine/[0.06]"
                            : "border-transparent hover:bg-paper-deep/40",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10px]",
                            selected
                              ? "bg-pine text-paper"
                              : "bg-paper-deep text-ink-soft",
                          )}
                        >
                          {line.rank}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold">
                              {formatEval(line.score, turn)}
                            </span>
                            <span className="font-mono text-[9px] text-ink-soft">
                              d{line.depth}
                            </span>
                          </span>
                          <span className="mt-1 block truncate font-mono text-[11px] leading-relaxed text-ink-soft">
                            {sanLine}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-ink/10 px-4 py-2.5 text-[10px] text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    engineOn && engineStatus === "ready" ? "bg-pine" : "bg-ink/20",
                  )}
                />
                Local Stockfish
              </span>
              <span>No limit</span>
            </div>
          </div>

          <ReviewCard
            review={review}
            onStart={() => void startReview()}
            onCancel={cancelReview}
            onReviewAgain={() => void startReview()}
            canReview={canReview}
            engineReady={engineStatus === "ready"}
            saved={Boolean(activeGame?.review)}
          />

          <div className="card-surface overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em]">
                Moves
              </h2>
              <span className="font-mono text-[10px] text-ink-soft">
                {plies.length} ply
              </span>
            </div>

            <div
              ref={moveListRef}
              className="no-scrollbar max-h-[320px] overflow-y-auto p-2.5"
            >
              {plies.length === 0 ? (
                <p className="px-2 py-6 text-center text-[11px] text-ink-soft">
                  No moves yet. Play a move on the board, or import a game.
                </p>
              ) : (
                <div className="grid grid-cols-[30px_1fr_1fr] gap-y-0.5 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setCurrentPly(0)}
                    className={cn(
                      "col-span-3 rounded px-2 py-1.5 text-left text-[10px]",
                      currentPly === 0
                        ? "bg-pine/[0.08] text-pine"
                        : "text-ink-soft hover:bg-paper-deep/40",
                    )}
                  >
                    Starting position
                  </button>
                  {moveRows.map((row) => (
                    <div key={row.number} className="contents">
                      <span className="px-1 py-1.5 text-[10px] text-ink-soft">
                        {row.number}.
                      </span>
                      {[row.white, row.black].map((entry, sideIndex) => {
                        if (!entry) {
                          return <span key={`empty-${row.number}-${sideIndex}`} />;
                        }
                        const inactive =
                          currentPly !== entry.ply &&
                          !(entry.ply === plies.length && currentPly === plies.length);
                        const note = annotations.get(entry.ply);
                        return (
                          <button
                            key={entry.ply}
                            type="button"
                            data-active-move={currentPly === entry.ply}
                            onClick={() => setCurrentPly(entry.ply)}
                            className={cn(
                              "rounded px-2 py-1.5 text-left font-medium transition-colors",
                              currentPly === entry.ply
                                ? "bg-pine text-paper"
                                : inactive
                                  ? "hover:bg-paper-deep/50"
                                  : "bg-pine/[0.07] text-pine",
                            )}
                          >
                            {entry.san}
                            {note ? (
                              <span
                                className={cn(
                                  "ml-1 font-semibold",
                                  currentPly === entry.ply ? "text-lime" : noteClass(note),
                                )}
                              >
                                {noteGlyph(note)}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-ink/10 px-4 py-2.5">
              <p className="truncate font-mono text-[9px] text-ink-soft" title={currentFen}>
                {currentFen}
              </p>
            </div>
          </div>
        </div>
      </div>

      {importOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Import a game"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setImportOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-ink/20 bg-card p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow text-ink-soft">Bring your own game</p>
                <h2 className="mt-1 text-xl font-semibold">Import a position</h2>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 text-ink-soft hover:text-ink"
                aria-label="Close import"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex gap-1 rounded-full bg-paper p-1">
              {(["pgn", "fen"] as ImportMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setImportMode(mode);
                    setImportError(null);
                  }}
                  className={cn(
                    "flex-1 rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.1em] transition-colors",
                    importMode === mode
                      ? "bg-ink text-paper"
                      : "text-ink-soft hover:text-ink",
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>

            <textarea
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder={
                importMode === "pgn"
                  ? '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6\n\nor paste a full PGN with headers'
                  : "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 3"
              }
              rows={importMode === "pgn" ? 9 : 4}
              className="mt-4 w-full resize-y rounded-xl border border-ink/20 bg-paper px-3.5 py-3 font-mono text-xs leading-relaxed outline-none placeholder:text-ink-soft/50 focus:border-pine"
            />

            {importError ? (
              <p className="mt-2 text-xs text-clay">{importError}</p>
            ) : null}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-full px-4 py-2.5 text-xs font-semibold text-ink-soft hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={runImport}
                className="inline-flex items-center gap-2 rounded-full bg-pine px-4 py-2.5 text-xs font-semibold text-paper hover:bg-pine-dark"
              >
                <FileUp className="h-3.5 w-3.5" />
                Load {importMode.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function NavButton({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/15 text-ink-soft transition-colors hover:border-ink/30 hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  );
}
