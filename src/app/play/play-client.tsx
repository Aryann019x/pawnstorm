"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Chess,
  type Color,
  type Move,
  type PieceSymbol,
  type Square,
} from "chess.js";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  Copy,
  Flag,
  RefreshCw,
  Repeat2,
  RotateCcw,
  Sparkles,
  Swords,
} from "lucide-react";
import { ChessBoard } from "@/components/chess-board";
import { ChessPiece } from "@/components/chess-piece";
import {
  CATEGORY_LABELS,
  OPPONENTS,
  TIME_CONTROLS,
  type OpponentLevel,
  type TimeControl,
} from "@/lib/chess-data";
import {
  addGame,
  loadProfile,
  type NewGameInput,
} from "@/lib/profile";
import { captureEventFromMove } from "@/lib/captures";
import { useStockfish } from "@/lib/use-stockfish";
import type { CaptureEvent, Profile, Termination } from "@/lib/types";
import {
  cn,
  formatClock,
  formatRating,
} from "@/lib/format";

type Stage = "setup" | "playing" | "over";
type SideChoice = Color | "random";

interface Outcome {
  result: "win" | "loss" | "draw";
  termination: Termination;
  winner: Color | "draw";
}

interface GameConfig {
  playerColor: Color;
  level: OpponentLevel;
  timeControl: TimeControl;
}

const TERMINATION_LABEL: Record<Termination, string> = {
  checkmate: "Checkmate",
  resignation: "Resignation",
  timeout: "Time out",
  stalemate: "Stalemate",
  repetition: "Threefold repetition",
  insufficient: "Insufficient material",
  "fifty-move": "Fifty-move rule",
  agreement: "Agreement",
};

const RESULT_COPY: Record<Outcome["result"], string> = {
  win: "You won.",
  loss: "You lost.",
  draw: "Draw.",
};

function otherColor(color: Color): Color {
  return color === "w" ? "b" : "w";
}

function pgnResult(playerColor: Color, result: Outcome["result"]): string {
  if (result === "draw") return "1/2-1/2";
  const playerWon = result === "win";
  if (playerColor === "w") return playerWon ? "1-0" : "0-1";
  return playerWon ? "0-1" : "1-0";
}

function buildPgn(
  game: Chess,
  config: GameConfig,
  name: string,
  termination: Termination,
  result: "win" | "loss" | "draw",
): string {
  const resultTag = pgnResult(config.playerColor, result);
  const opponentName = `${config.level.name} (Stockfish)`;
  const date = new Date();
  const dateTag = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;

  game.setHeader("Event", "Pawnstorm game");
  game.setHeader("Site", "Pawnstorm");
  game.setHeader("Date", dateTag);
  game.setHeader("White", config.playerColor === "w" ? name : opponentName);
  game.setHeader("Black", config.playerColor === "b" ? name : opponentName);
  game.setHeader("Result", resultTag);
  game.setHeader("Termination", termination);
  game.setHeader(
    "TimeControl",
    config.timeControl.category === "casual"
      ? "-"
      : `${config.timeControl.minutes * 60}+${config.timeControl.increment}`,
  );

  const raw = game.pgn({ maxWidth: 78, newline: "\n" });
  return raw
    .replace(/\[Result "[^"]*"\]/, `[Result "${resultTag}"]`)
    .replace(/(\*|1-0|0-1|1\/2-1\/2)\s*$/, resultTag);
}

export function PlayClient() {
  const router = useRouter();
  const { engine, status: engineStatus, error: engineError } = useStockfish(true);

  const gameRef = useRef(new Chess());
  const finalizedRef = useRef(false);
  const generationRef = useRef(0);
  const configRef = useRef<GameConfig>({
    playerColor: "w",
    level: OPPONENTS[2],
    timeControl: TIME_CONTROLS[3],
  });

  const [stage, setStage] = useState<Stage>("setup");
  const [sideChoice, setSideChoice] = useState<SideChoice>("w");
  const [timeControlId, setTimeControlId] = useState("10+0");
  const [opponentId, setOpponentId] = useState("club");
  const [playerColor, setPlayerColor] = useState<Color>("w");
  const [orientation, setOrientation] = useState<Color>("w");
  const [clocks, setClocks] = useState<{ w: number; b: number } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [startRating, setStartRating] = useState<number | null>(null);
  const [ratingResult, setRatingResult] = useState<{
    before: number;
    after: number;
    delta: number;
  } | null>(null);
  const [savedGameId, setSavedGameId] = useState<string | null>(null);
  const [finalPgn, setFinalPgn] = useState("");
  const [copied, setCopied] = useState(false);
  const [engineWarning, setEngineWarning] = useState<string | null>(null);
  const [captureEvent, setCaptureEvent] = useState<CaptureEvent | null>(null);
  const [revision, setRevision] = useState(0);
  const moveListRef = useRef<HTMLDivElement>(null);

  const selectedTimeControl =
    TIME_CONTROLS.find((control) => control.id === timeControlId) ??
    TIME_CONTROLS[3];
  const selectedLevel =
    OPPONENTS.find((level) => level.id === opponentId) ?? OPPONENTS[2];

  useEffect(() => {
    setProfile(loadProfile());
  }, []);

  const game = gameRef.current;
  const fen = game.fen();
  const history = game.history({ verbose: true }) as Move[];
  const lastMove =
    history.length > 0
      ? { from: history[history.length - 1].from, to: history[history.length - 1].to }
      : null;

  const playerName = profile?.name ?? "Guest";
  const ratingCategory =
    configRef.current.timeControl.category === "casual"
      ? "rapid"
      : configRef.current.timeControl.category;

  const refresh = useCallback(() => {
    setRevision((value) => value + 1);
  }, []);

  const finishGame = useCallback(
    (termination: Termination, timeoutWinner?: Color) => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;
      engine.cancel();

      const current = gameRef.current;
      const config = configRef.current;
      let winner: Color | "draw";

      if (termination === "timeout" && timeoutWinner) {
        winner = timeoutWinner;
      } else if (termination === "resignation") {
        winner = otherColor(config.playerColor);
      } else if (termination === "checkmate") {
        winner = current.turn() === "w" ? "b" : "w";
      } else {
        winner = "draw";
      }

      const result: Outcome["result"] =
        winner === "draw"
          ? "draw"
          : winner === config.playerColor
            ? "win"
            : "loss";

      setStage("over");
      setThinking(false);
      setClocks((previous) => (previous ? { ...previous } : previous));
      setOutcome({ result, termination, winner });

      const currentProfile = loadProfile();
      const name = currentProfile.name;
      const pgn = buildPgn(current, config, name, termination, result);
      setFinalPgn(pgn);

      const input: NewGameInput = {
        mode: "ai",
        category: config.timeControl.category,
        timeControlId: config.timeControl.id,
        playerColor: config.playerColor,
        opponent: {
          label: config.level.name,
          rating: config.level.rating,
        },
        result,
        termination,
        pgn,
        finalFen: current.fen(),
        moves: current.history().length,
      };

      const { profile: updated, game: record } = addGame(currentProfile, input);
      setProfile(updated);
      setSavedGameId(record.id);

      if (
        record.ratingBefore !== null &&
        record.ratingAfter !== null &&
        record.ratingDelta !== null
      ) {
        setRatingResult({
          before: record.ratingBefore,
          after: record.ratingAfter,
          delta: record.ratingDelta,
        });
      } else {
        setRatingResult(null);
      }
    },
    [engine],
  );

  const applyMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      if (stage !== "playing" || finalizedRef.current) return false;

      let move: Move;
      try {
        move = gameRef.current.move({ from, to, promotion });
      } catch {
        return false;
      }

      if (!move) return false;

      const capture = captureEventFromMove(move);
      if (capture) {
        setCaptureEvent(capture);
        window.setTimeout(() => {
          setCaptureEvent((current) =>
            current?.id === capture.id ? null : current,
          );
        }, 680);
      }

      const config = configRef.current;
      const increment = config.timeControl.increment * 1000;

      setClocks((previous) => {
        if (!previous) return previous;
        return {
          ...previous,
          [move.color]: previous[move.color] + increment,
        };
      });
      setThinking(false);
      refresh();

      const current = gameRef.current;
      if (current.isGameOver()) {
        if (current.isCheckmate()) finishGame("checkmate");
        else if (current.isStalemate()) finishGame("stalemate");
        else if (current.isThreefoldRepetition()) finishGame("repetition");
        else if (current.isInsufficientMaterial()) finishGame("insufficient");
        else finishGame("fifty-move");
      }

      return true;
    },
    [finishGame, refresh, stage],
  );

  const startGame = useCallback(() => {
    generationRef.current += 1;
    engine.cancel();
    gameRef.current = new Chess();
    finalizedRef.current = false;

    const config: GameConfig = {
      playerColor:
        sideChoice === "random"
          ? Math.random() < 0.5
            ? "w"
            : "b"
          : sideChoice,
      level: selectedLevel,
      timeControl: selectedTimeControl,
    };
    configRef.current = config;

    const profileNow = loadProfile();
    setProfile(profileNow);
    setPlayerColor(config.playerColor);
    setOrientation(config.playerColor);
    setClocks(
      config.timeControl.category === "casual"
        ? null
        : {
            w: config.timeControl.minutes * 60 * 1000,
            b: config.timeControl.minutes * 60 * 1000,
          },
    );
    setThinking(false);
    setOutcome(null);
    setRatingResult(null);
    setEngineWarning(null);
    setSavedGameId(null);
    setFinalPgn("");
    setCopied(false);
    setCaptureEvent(null);
    setStartRating(
      config.timeControl.category === "casual"
        ? null
        : profileNow.ratings[config.timeControl.category],
    );
    setStage("playing");
    refresh();
  }, [engine, refresh, selectedLevel, selectedTimeControl, sideChoice]);

  const backToSetup = useCallback(() => {
    generationRef.current += 1;
    engine.cancel();
    gameRef.current = new Chess();
    finalizedRef.current = false;
    setOrientation("w");
    setStage("setup");
    setOutcome(null);
    setThinking(false);
    setClocks(null);
    setRatingResult(null);
    setSavedGameId(null);
    setFinalPgn("");
    setCaptureEvent(null);
    refresh();
  }, [engine, refresh]);

  useEffect(() => {
    if (stage !== "playing" || !clocks) return;

    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      const turn = gameRef.current.turn();

      setClocks((previous) => {
        if (!previous) return previous;
        const next = Math.max(0, previous[turn] - delta);
        if (next === previous[turn]) return previous;
        return { ...previous, [turn]: next };
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [clocks !== null, stage]);

  useEffect(() => {
    if (stage !== "playing" || !clocks) return;
    if (clocks.w <= 0) finishGame("timeout", "b");
    else if (clocks.b <= 0) finishGame("timeout", "w");
  }, [clocks, finishGame, stage]);

  useEffect(() => {
    if (stage !== "playing" || finalizedRef.current) return;
    if (gameRef.current.turn() === playerColor) return;

    const generation = generationRef.current;
    let cancelled = false;
    let fallbackUsed = false;
    const requestedFen = gameRef.current.fen();
    const level = configRef.current.level;

    setThinking(true);

    const run = async () => {
      const startedAt = performance.now();
      let chosen: { from: string; to: string; promotion?: string } | null = null;

      try {
        if (Math.random() < level.randomChance) {
          fallbackUsed = true;
          const legal = gameRef.current.moves({ verbose: true }) as Move[];
          const pick = legal[Math.floor(Math.random() * legal.length)];
          if (pick) {
            chosen = { from: pick.from, to: pick.to, promotion: pick.promotion };
          }
        } else {
          const best = await engine.findBestMove(requestedFen, {
            skill: level.skill,
            depth: level.depth,
            movetime: level.movetime,
          });
          chosen = { from: best.from, to: best.to, promotion: best.promotion };
        }
      } catch {
        if (!cancelled && generation === generationRef.current) {
          fallbackUsed = true;
          const legal = gameRef.current.moves({ verbose: true }) as Move[];
          const pick = legal[Math.floor(Math.random() * legal.length)];
          if (pick) {
            chosen = { from: pick.from, to: pick.to, promotion: pick.promotion };
          }
          setEngineWarning(
            "The engine didn't respond, so this move came from the fallback.",
          );
        }
      }

      if (!chosen) {
        if (!cancelled && generation === generationRef.current) setThinking(false);
        return;
      }

      const elapsed = performance.now() - startedAt;
      const minimumThink = fallbackUsed ? 420 : 520;
      if (elapsed < minimumThink) {
        await new Promise((resolve) =>
          setTimeout(resolve, minimumThink - elapsed),
        );
      }

      if (cancelled || generation !== generationRef.current) return;
      applyMove(chosen.from, chosen.to, chosen.promotion);
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [applyMove, engine, playerColor, revision, stage]);

  useEffect(() => {
    const list = moveListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [history.length]);

  useEffect(() => {
    return () => {
      generationRef.current += 1;
      engine.cancel();
    };
  }, [engine]);

  function onBoardMove(from: Square, to: Square, promotion?: PieceSymbol) {
    if (stage !== "playing" || thinking || finalizedRef.current) return;
    if (gameRef.current.turn() !== playerColor) return;
    applyMove(from, to, promotion);
  }

  function resign() {
    if (stage !== "playing" || finalizedRef.current) return;
    if (!window.confirm("Resign this game?")) return;
    generationRef.current += 1;
    engine.cancel();
    finishGame("resignation");
  }

  async function copyPgn() {
    const pgn =
      stage === "over" && finalPgn
        ? finalPgn
        : gameRef.current.pgn({ maxWidth: 78, newline: "\n" });
    try {
      await navigator.clipboard.writeText(pgn);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const isPlayerTurn = game.turn() === playerColor;
  const boardInteractive =
    stage === "playing" && !thinking && isPlayerTurn && !finalizedRef.current;
  const displayRating =
    ratingResult?.after ?? startRating ?? profile?.ratings[ratingCategory];

  const moveRows = useMemo(() => {
    const rows: { number: number; white?: Move; black?: Move }[] = [];
    history.forEach((move, index) => {
      const rowIndex = Math.floor(index / 2);
      if (!rows[rowIndex]) rows[rowIndex] = { number: rowIndex + 1 };
      if (move.color === "w") rows[rowIndex].white = move;
      else rows[rowIndex].black = move;
    });
    return rows;
  }, [history]);

  if (stage === "setup") {
    const category = selectedTimeControl.category;
    const setupRating =
      category === "casual" ? null : (profile?.ratings[category] ?? 800);

    return (
      <div className="shell pb-10 pt-10 sm:pt-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-ink-soft">New game</p>
            <h1 className="display mt-3 text-[clamp(2.8rem,5vw,4.4rem)] leading-[0.95] tracking-[-0.04em]">
              Pick a side.
              <br />
              <span className="italic text-pine">Pick a fight.</span>
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-ink-soft">
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full border border-ink/15 bg-card px-3 py-1.5 font-medium",
                engineStatus === "error" && "border-clay/40 text-clay",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  engineStatus === "ready"
                    ? "bg-pine"
                    : engineStatus === "error"
                      ? "bg-clay"
                      : "bg-moss soft-pulse",
                )}
              />
              {engineStatus === "ready"
                ? "Engine ready"
                : engineStatus === "error"
                  ? "Engine offline"
                  : "Warming up the engine"}
            </span>
            <span className="hidden sm:inline">Stockfish · local</span>
          </div>
        </div>

        {engineStatus === "error" ? (
          <p className="mt-4 rounded-xl border border-clay/25 bg-clay/[0.06] px-4 py-3 text-sm text-ink-soft">
            {engineError ?? "The engine could not load."} You can still start a
            game, but the opponent will fall back to much weaker moves.
          </p>
        ) : null}

        <div className="mt-9 grid gap-6 lg:grid-cols-[1fr_340px] lg:gap-8">
          <div className="space-y-6">
            <section className="card-surface rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-sm font-semibold">Your side</h2>
                <span className="text-xs text-ink-soft">You play the bottom of the board</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {[
                  { value: "w" as SideChoice, label: "White", piece: "k" as const, color: "w" as const },
                  { value: "random" as SideChoice, label: "Random", icon: true },
                  { value: "b" as SideChoice, label: "Black", piece: "k" as const, color: "b" as const },
                ].map((option) => {
                  const selected = sideChoice === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSideChoice(option.value)}
                      className={cn(
                        "flex flex-col items-center justify-center gap-2 rounded-xl border px-3 py-4 transition-colors",
                        selected
                          ? "border-pine bg-pine/[0.07] shadow-[inset_0_0_0_1px_rgba(34,74,55,0.25)]"
                          : "border-ink/15 bg-paper/30 hover:border-ink/30",
                      )}
                    >
                      {option.icon ? (
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper-deep">
                          <Repeat2 className="h-5 w-5 text-ink-soft" />
                        </span>
                      ) : (
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-md p-1"
                          style={{
                            backgroundColor:
                              option.color === "w"
                                ? "var(--board-dark)"
                                : "var(--board-light)",
                          }}
                        >
                          <ChessPiece piece={option.piece!} color={option.color!} />
                        </span>
                      )}
                      <span className="text-sm font-semibold">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="card-surface rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-sm font-semibold">Time control</h2>
                <span className="text-xs text-ink-soft">
                  {category === "casual" ? "Unrated" : `Rated ${CATEGORY_LABELS[category]}`}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {TIME_CONTROLS.map((control) => {
                  const selected = timeControlId === control.id;
                  return (
                    <button
                      key={control.id}
                      type="button"
                      onClick={() => setTimeControlId(control.id)}
                      className={cn(
                        "rounded-xl border px-4 py-3.5 text-left transition-colors",
                        selected
                          ? "border-pine bg-pine/[0.07] shadow-[inset_0_0_0_1px_rgba(34,74,55,0.25)]"
                          : "border-ink/15 bg-paper/30 hover:border-ink/30",
                      )}
                    >
                      <span className="flex items-center gap-1.5 font-mono text-sm font-medium">
                        <Clock3 className="h-3.5 w-3.5 text-ink-soft" />
                        {control.name}
                      </span>
                      <span className="mt-1 block text-[11px] text-ink-soft">
                        {control.category === "casual"
                          ? "No clock"
                          : `${CATEGORY_LABELS[control.category]}${control.increment ? ` · +${control.increment}s` : ""}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="card-surface rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-sm font-semibold">Opponent</h2>
                <span className="text-xs text-ink-soft">All levels use the same engine</span>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {OPPONENTS.map((level) => {
                  const selected = opponentId === level.id;
                  return (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => setOpponentId(level.id)}
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors",
                        selected
                          ? "border-pine bg-pine/[0.07] shadow-[inset_0_0_0_1px_rgba(34,74,55,0.25)]"
                          : "border-ink/15 bg-paper/30 hover:border-ink/30",
                      )}
                    >
                      <span>
                        <span className="block text-sm font-semibold">{level.name}</span>
                        <span className="mt-1 block text-[11px] leading-relaxed text-ink-soft">
                          {level.blurb}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-paper-deep px-2 py-1 font-mono text-[10px] font-medium">
                        {formatRating(level.rating)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-[98px] lg:self-start">
            <div className="card-surface rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-ink-soft">Game card</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold",
                    category === "casual"
                      ? "bg-paper-deep text-ink-soft"
                      : "bg-lime/70 text-[color:var(--color-lime-ink)]",
                  )}
                >
                  {category === "casual" ? "Casual" : "Rated"}
                </span>
              </div>

              <div className="mt-6 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 bg-paper font-semibold">
                    {(profile?.name ?? "G").charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{playerName}</p>
                    <p className="text-[11px] text-ink-soft">
                      {category === "casual" ? "Unrated" : `${CATEGORY_LABELS[category]} · ${formatRating(setupRating ?? 800)}`}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-ink-soft">vs</span>
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <p className="text-sm font-semibold">{selectedLevel.name}</p>
                    <p className="text-[11px] text-ink-soft">
                      {formatRating(selectedLevel.rating)} · Stockfish
                    </p>
                  </div>
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 p-2"
                    style={{ backgroundColor: "var(--board-light)" }}
                  >
                    <ChessPiece piece="n" color="b" />
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-ink/10 pt-5 text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-ink-soft">Clock</span>
                  <span className="font-medium">{selectedTimeControl.name}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-soft">Side</span>
                  <span className="font-medium">
                    {sideChoice === "random" ? "Random" : sideChoice === "w" ? "White" : "Black"}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-ink-soft">Rating</span>
                  <span className="font-medium">
                    {category === "casual"
                      ? "Not affected"
                      : `Rated · ${formatRating(setupRating ?? 800)}`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={startGame}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-pine px-5 py-3.5 text-sm font-semibold text-paper transition-colors hover:bg-pine-dark"
              >
                <Swords className="h-4 w-4" />
                Start game
              </button>

              <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-soft">
                {category === "casual"
                  ? "No clock, no rating change."
                  : "Rated. Resigning or timing out counts as a loss."}
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-dashed border-ink/20 p-4 text-xs leading-relaxed text-ink-soft">
              <p className="font-semibold text-ink">A note on the engine</p>
              <p className="mt-1">
                Lower levels are the same Stockfish with less thinking time and a
                small chance of a human-style slip. No fake opponents.
              </p>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const bottomColor = orientation;
  const topColor = otherColor(orientation);
  const opponentLevel = configRef.current.level;
  const tc = configRef.current.timeControl;
  const isActive = (color: Color) =>
    stage === "playing" && game.turn() === color && !finalizedRef.current;

  const topClock = clocks ? clocks[topColor] : null;
  const bottomClock = clocks ? clocks[bottomColor] : null;
  const watchColor = (color: Color) =>
    color === playerColor ? playerName : opponentLevel.name;

  return (
    <div className="shell pb-10 pt-6 sm:pt-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (stage === "playing" && !window.confirm("Leave this game? It won't be saved.")) {
              return;
            }
            generationRef.current += 1;
            backToSetup();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          New game
        </button>
        <div className="flex items-center gap-2.5 text-xs text-ink-soft">
          <span className="rounded-full border border-ink/15 bg-card px-3 py-1.5 font-mono">
            {tc.name} · {tc.category === "casual" ? "casual" : CATEGORY_LABELS[tc.category]}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5",
              engineWarning
                ? "text-clay"
                : engineStatus === "ready"
                  ? "text-pine"
                  : "text-ink-soft",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                engineStatus === "ready" ? "bg-pine" : "bg-moss",
                thinking && "soft-pulse",
              )}
            />
            {thinking ? "Thinking" : engineStatus === "ready" ? "Engine ready" : "Engine loading"}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-8">
        <div className="play-board mx-auto w-full">
          <PlayerBar
            name={watchColor(topColor)}
            detail={
              topColor === playerColor
                ? tc.category === "casual"
                  ? "Casual game"
                  : `${CATEGORY_LABELS[tc.category]} · ${formatRating(displayRating ?? 800)}`
                : `Stockfish · ${formatRating(opponentLevel.rating)}`
            }
            clock={topClock}
            active={isActive(topColor)}
            isOpponent={topColor !== playerColor}
          />

          <div className="my-2.5">
            <ChessBoard
              fen={fen}
              orientation={orientation}
              onMove={onBoardMove}
              interactive={boardInteractive}
              lastMove={lastMove}
              captureEvent={captureEvent}
            />
          </div>

          <PlayerBar
            name={watchColor(bottomColor)}
            detail={
              bottomColor === playerColor
                ? tc.category === "casual"
                  ? "Casual game"
                  : `${CATEGORY_LABELS[tc.category]} · ${formatRating(displayRating ?? 800)}`
                : `Stockfish · ${formatRating(opponentLevel.rating)}`
            }
            clock={bottomClock}
            active={isActive(bottomColor)}
            isOpponent={bottomColor !== playerColor}
          />

          {engineWarning ? (
            <p className="mt-3 text-center text-xs text-clay">{engineWarning}</p>
          ) : null}
        </div>

        <aside className="flex min-h-0 flex-col gap-4 lg:h-[calc(100dvh-150px)] lg:min-h-[580px]">
          {outcome ? (
            <div className="rounded-2xl border border-ink/20 bg-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow text-ink-soft">
                    {outcome.winner === "draw"
                      ? "Game drawn"
                      : outcome.winner === playerColor
                        ? "Game won"
                        : "Game lost"}
                  </p>
                  <h2 className="display mt-1 text-4xl leading-none">
                    {RESULT_COPY[outcome.result]}
                  </h2>
                  <p className="mt-2 text-xs text-ink-soft">
                    {TERMINATION_LABEL[outcome.termination]} · {history.length} ply
                  </p>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-paper-deep">
                  {outcome.result === "win" ? (
                    <Sparkles className="h-5 w-5 text-pine" />
                  ) : outcome.result === "draw" ? (
                    <RefreshCw className="h-5 w-5 text-ink-soft" />
                  ) : (
                    <Flag className="h-5 w-5 text-clay" />
                  )}
                </span>
              </div>

              {ratingResult ? (
                <div className="mt-4 flex items-center justify-between rounded-xl bg-paper px-4 py-3">
                  <span className="text-xs text-ink-soft">New {CATEGORY_LABELS[tc.category]} rating</span>
                  <span className="font-mono text-sm font-semibold">
                    {formatRating(ratingResult.before)}
                    <span className="mx-2 text-ink-soft">→</span>
                    {formatRating(ratingResult.after)}
                    <span
                      className={cn(
                        "ml-2 rounded-full px-1.5 py-0.5 text-[10px]",
                        ratingResult.delta >= 0
                          ? "bg-pine/10 text-pine"
                          : "bg-clay/10 text-clay",
                      )}
                    >
                      {ratingResult.delta >= 0 ? "+" : ""}
                      {ratingResult.delta}
                    </span>
                  </span>
                </div>
              ) : (
                <div className="mt-4 rounded-xl bg-paper px-4 py-3 text-xs text-ink-soft">
                  Casual game. Ratings were not affected.
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-pine px-4 py-2.5 text-xs font-semibold text-paper hover:bg-pine-dark"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Rematch
                </button>
                {savedGameId ? (
                  <button
                    type="button"
                    onClick={() => router.push(`/analysis?game=${savedGameId}`)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold hover:border-ink/40"
                  >
                    {history.length >= 2 ? "Review game" : "Open analysis"}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={copyPgn}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold hover:border-ink/40"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? "Copied" : "Copy PGN"}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="card-surface rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow text-ink-soft">Playing now</p>
                  <h2 className="mt-1 text-lg font-semibold">
                    {tc.category === "casual" ? "Casual game" : "Rated game"}
                  </h2>
                  <p className="mt-1 text-xs text-ink-soft">
                    {opponentLevel.name} · {formatRating(opponentLevel.rating)}
                  </p>
                </div>
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-full p-2"
                  style={{ backgroundColor: "var(--board-light)" }}
                >
                  <ChessPiece piece="n" color="b" />
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl bg-paper px-3 py-2.5 text-xs text-ink-soft">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    thinking ? "bg-clay soft-pulse" : "bg-pine",
                  )}
                />
                {thinking
                  ? `${opponentLevel.name} is thinking`
                  : game.isCheck()
                    ? "You are in check"
                    : isPlayerTurn
                      ? "Your move"
                      : "Waiting for the opponent"}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setOrientation((value) => otherColor(value))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-ink/15 px-2 py-2 text-[11px] font-semibold hover:border-ink/30"
                >
                  <Repeat2 className="h-3.5 w-3.5" />
                  Flip
                </button>
                <button
                  type="button"
                  onClick={copyPgn}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-ink/15 px-2 py-2 text-[11px] font-semibold hover:border-ink/30"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copied" : "PGN"}
                </button>
                <button
                  type="button"
                  onClick={resign}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-clay/25 px-2 py-2 text-[11px] font-semibold text-clay hover:border-clay/50"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Resign
                </button>
              </div>
            </div>
          )}

          <div className="card-surface flex min-h-[280px] flex-1 flex-col overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                Moves
              </h3>
              <span className="font-mono text-[10px] text-ink-soft">
                {history.length} ply
              </span>
            </div>

            <div
              ref={moveListRef}
              className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-3"
            >
              {moveRows.length === 0 ? (
                <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-full p-2.5"
                    style={{ backgroundColor: "var(--board-light)" }}
                  >
                    <ChessPiece piece="p" color="b" />
                  </span>
                  <p className="mt-3 text-xs text-ink-soft">
                    {stage === "over"
                      ? "No moves were played."
                      : "The game starts here."}
                    {stage === "playing" ? (
                      <>
                        <br />
                        {isPlayerTurn ? "Make your first move." : "Engine is moving first."}
                      </>
                    ) : null}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-[30px_1fr_1fr] gap-y-0.5 font-mono text-xs">
                  {moveRows.map((row) => (
                    <div key={row.number} className="contents">
                      <span className="px-1 py-2 text-[10px] text-ink-soft">
                        {row.number}.
                      </span>
                      <span className="rounded px-2 py-2 font-medium">
                        {row.white?.san ?? ""}
                      </span>
                      <span className="rounded px-2 py-2 font-medium">
                        {row.black?.san ?? ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-ink/10 p-3">
              <Link
                href="/analysis"
                className="flex items-center justify-between rounded-lg px-2 py-2 text-[11px] font-medium text-ink-soft hover:text-ink"
              >
                Open the analysis board
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function PlayerBar({
  name,
  detail,
  clock,
  active,
  isOpponent,
}: {
  name: string;
  detail: string;
  clock: number | null;
  active: boolean;
  isOpponent: boolean;
}) {
  const low = clock !== null && clock < 20000;

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink/15 bg-card p-1.5"
          style={isOpponent ? { backgroundColor: "var(--board-light)" } : undefined}
        >
          {isOpponent ? (
            <ChessPiece piece="n" color="b" />
          ) : (
            <span className="font-mono text-sm font-semibold">
              {name.charAt(0).toUpperCase()}
            </span>
          )}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold">{name}</p>
            {isOpponent ? (
              <span className="rounded-full bg-paper-deep px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
                Engine
              </span>
            ) : null}
          </div>
          <p className="truncate text-[11px] text-ink-soft">{detail}</p>
        </div>
      </div>

      <div
        className={cn(
          "flex min-w-[92px] items-center justify-end gap-1.5 rounded-lg border px-3 py-2 font-mono text-lg font-medium tabular-nums transition-colors",
          active
            ? "border-pine/25 bg-card text-ink shadow-sm"
            : "border-ink/10 bg-transparent text-ink-soft",
          low && "border-clay/30 bg-clay/[0.06] text-clay",
        )}
      >
        {clock === null ? (
          <span className="font-mono text-sm text-ink-soft">∞</span>
        ) : (
          <>
            {clock < 20000 && active ? (
              <span className="h-1.5 w-1.5 rounded-full bg-clay soft-pulse" />
            ) : null}
            {formatClock(clock)}
          </>
        )}
      </div>
    </div>
  );
}
