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
  Check,
  Clock3,
  Copy,
  Flag,
  Handshake,
  Link2,
  LogIn,
  RefreshCw,
  Repeat2,
  RotateCcw,
  Sparkles,
  Swords,
  Users,
  Wifi,
  WifiOff,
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
import {
  cleanName,
  isRoomCode,
  normalizeRoomCode,
  type OnlineConfig,
  type OnlineMessage,
} from "@/lib/online";
import { useOnlineGame } from "@/lib/use-online-game";
import type { CaptureEvent, Profile, Termination } from "@/lib/types";
import {
  cn,
  formatClock,
  formatRating,
} from "@/lib/format";

type Stage = "setup" | "lobby" | "playing" | "over";
type PlayMode = "ai" | "online";
type SideChoice = Color | "random";
type OnlinePane = "create" | "join";
type OfferState = "idle" | "incoming" | "outgoing";

interface OnlineMatch {
  timeControl: TimeControl;
  hostColor: Color;
  hostName: string;
  guestName: string;
}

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

function resolveTimeControl(id: string): TimeControl {
  return TIME_CONTROLS.find((control) => control.id === id) ?? TIME_CONTROLS[3];
}

function buildOnlinePgn(
  game: Chess,
  match: OnlineMatch,
  playerColor: Color,
  termination: Termination,
  result: Outcome["result"],
): string {
  const whiteName =
    match.hostColor === "w" ? match.hostName : match.guestName;
  const blackName =
    match.hostColor === "b" ? match.hostName : match.guestName;
  const resultTag = pgnResult(playerColor, result);
  const date = new Date();
  const dateTag = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;

  game.setHeader("Event", "Pawnstorm online");
  game.setHeader("Site", "Pawnstorm");
  game.setHeader("Date", dateTag);
  game.setHeader("White", whiteName);
  game.setHeader("Black", blackName);
  game.setHeader("Result", resultTag);
  game.setHeader("Termination", termination);
  game.setHeader(
    "TimeControl",
    match.timeControl.category === "casual"
      ? "-"
      : `${match.timeControl.minutes * 60}+${match.timeControl.increment}`,
  );

  const raw = game.pgn({ maxWidth: 78, newline: "\n" });
  return raw
    .replace(/\[Result "[^"]*"\]/, `[Result "${resultTag}"]`)
    .replace(/(\*|1-0|0-1|1\/2-1\/2)\s*$/, resultTag);
}

function detectEnding(
  game: Chess,
): { termination: Termination; winner: Color | "draw" } | null {
  if (game.isCheckmate()) {
    return {
      termination: "checkmate",
      winner: game.turn() === "w" ? "b" : "w",
    };
  }
  if (game.isStalemate()) {
    return { termination: "stalemate", winner: "draw" };
  }
  if (game.isThreefoldRepetition()) {
    return { termination: "repetition", winner: "draw" };
  }
  if (game.isInsufficientMaterial()) {
    return { termination: "insufficient", winner: "draw" };
  }
  if (game.isDraw()) {
    return { termination: "fifty-move", winner: "draw" };
  }
  return null;
}

function resultForWinner(
  winner: Color | "draw",
  playerColor: Color,
): Outcome["result"] {
  if (winner === "draw") return "draw";
  return winner === playerColor ? "win" : "loss";
}

function onlineInviteUrl(code: string): string {
  if (typeof window === "undefined") return "";
  return `${window.location.origin}/play?room=${code}`;
}

export function PlayClient() {
  const router = useRouter();
  const [mode, setMode] = useState<PlayMode>("ai");
  const [engineAllowed, setEngineAllowed] = useState(false);
  const { engine, status: engineStatus, error: engineError } = useStockfish(
    mode === "ai" && engineAllowed,
  );

  const gameRef = useRef(new Chess());
  const finalizedRef = useRef(false);
  const generationRef = useRef(0);
  const configRef = useRef<GameConfig>({
    playerColor: "w",
    level: OPPONENTS[2],
    timeControl: TIME_CONTROLS[3],
  });
  const modeRef = useRef<PlayMode>("ai");
  const stageRef = useRef<Stage>("setup");
  const playerColorRef = useRef<Color>("w");
  const onlineMatchRef = useRef<OnlineMatch | null>(null);
  const clocksRef = useRef<{ w: number; b: number } | null>(null);
  const onlineMessageRef = useRef<(message: OnlineMessage) => void>(() => {});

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

  const [onlinePane, setOnlinePane] = useState<OnlinePane>("create");
  const [onlineName, setOnlineName] = useState("Guest");
  const [roomInput, setRoomInput] = useState("");
  const [hostSideChoice, setHostSideChoice] = useState<SideChoice>("w");
  const [onlineMatch, setOnlineMatch] = useState<OnlineMatch | null>(null);
  const [onlineGone, setOnlineGone] = useState(false);
  const [onlinePending, setOnlinePending] = useState(false);
  const [drawOffer, setDrawOffer] = useState<OfferState>("idle");
  const [rematchState, setRematchState] = useState<OfferState>("idle");
  const [onlineNotice, setOnlineNotice] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState<"code" | "link" | null>(
    null,
  );
  const [movePending, setMovePending] = useState(false);

  const hostRef = useRef(false);
  const movePendingRef = useRef(false);

  const {
    phase: onlinePhase,
    isHost: onlineIsHost,
    roomCode,
    remoteName,
    ping,
    error: onlineError,
    hostRoom,
    joinRoom,
    send: sendOnline,
    leave: leaveOnline,
  } = useOnlineGame({
    onMessage: (message) => onlineMessageRef.current(message),
  });

  const selectedTimeControl =
    TIME_CONTROLS.find((control) => control.id === timeControlId) ??
    TIME_CONTROLS[3];
  const selectedLevel =
    OPPONENTS.find((level) => level.id === opponentId) ?? OPPONENTS[2];

  useEffect(() => {
    const loaded = loadProfile();
    setProfile(loaded);

    let savedName: string | null = null;
    try {
      savedName = window.sessionStorage.getItem("pawnstorm.online.name");
    } catch {
      savedName = null;
    }
    setOnlineName(savedName || loaded.name || "Guest");

    const params = new URLSearchParams(window.location.search);
    const room = normalizeRoomCode(params.get("room") ?? "");
    if (isRoomCode(room)) {
      setMode("online");
      setOnlinePane("join");
      setRoomInput(room);
      setOnlineNotice("Invite loaded. Check your name, then join the table.");
    } else {
      setEngineAllowed(true);
    }
  }, []);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    playerColorRef.current = playerColor;
  }, [playerColor]);

  useEffect(() => {
    onlineMatchRef.current = onlineMatch;
  }, [onlineMatch]);

  useEffect(() => {
    clocksRef.current = clocks;
  }, [clocks]);

  useEffect(() => {
    if (mode !== "online") return;
    try {
      window.sessionStorage.setItem("pawnstorm.online.name", onlineName);
    } catch {
      // Private mode can refuse storage. The table still works.
    }
  }, [mode, onlineName]);

  useEffect(() => {
    onlineMessageRef.current = handleOnlineMessage;
  });

  useEffect(() => {
    if (mode !== "online" || stage !== "playing") return;
    if (onlinePhase !== "closed" && onlinePhase !== "error") return;
    setOnlineGone(true);
    setOnlinePending(false);
    setThinking(false);
    setMovePending(false);
    movePendingRef.current = false;
  }, [mode, onlinePhase, stage]);

  useEffect(() => {
    if (!onlinePending) return;
    const timer = window.setTimeout(() => {
      setOnlinePending(false);
      setRematchState("idle");
      setOnlineNotice("The host didn't answer. Try the rematch again.");
    }, 7_000);
    return () => window.clearTimeout(timer);
  }, [onlinePending]);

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

  const finishOnlineGame = useCallback(
    (options: {
      termination: Termination;
      winner: Color | "draw";
      clocks: { w: number; b: number } | null;
      announce: boolean;
    }) => {
      const match = onlineMatchRef.current;
      if (finalizedRef.current || !match) return;
      finalizedRef.current = true;

      const color = playerColorRef.current;
      const current = gameRef.current;
      const result = resultForWinner(options.winner, color);

      setStage("over");
      setThinking(false);
      setMovePending(false);
      movePendingRef.current = false;
      setDrawOffer("idle");
      setRematchState("idle");
      setOnlinePending(false);
      setOnlineNotice(null);
      if (options.clocks) setClocks(options.clocks);
      setOutcome({
        result,
        termination: options.termination,
        winner: options.winner,
      });

      if (options.announce) {
        sendOnline({
          t: "game-over",
          v: 1,
          termination: options.termination,
          winner: options.winner,
          clocks: options.clocks ?? clocksRef.current,
        });
      }

      const pgn = buildOnlinePgn(
        current,
        match,
        color,
        options.termination,
        result,
      );
      setFinalPgn(pgn);

      const currentProfile = loadProfile();
      const opponentName =
        color === match.hostColor ? match.guestName : match.hostName;
      const input: NewGameInput = {
        mode: "online",
        category: match.timeControl.category,
        timeControlId: match.timeControl.id,
        playerColor: color,
        opponent: { label: opponentName || "Friend", rating: 0 },
        result,
        termination: options.termination,
        pgn,
        finalFen: current.fen(),
        moves: current.history().length,
      };

      const { profile: updated, game: record } = addGame(currentProfile, input);
      setProfile(updated);
      setSavedGameId(record.id);
      setRatingResult(null);
      setStartRating(null);
      refresh();
    },
    [refresh, sendOnline],
  );

  const commitOnlineMove = useCallback(
    (
      from: string,
      to: string,
      promotion: string | undefined,
      actor: "host" | "guest",
    ): boolean => {
      if (finalizedRef.current || modeRef.current !== "online") return false;

      const current = gameRef.current;
      let move: Move;
      try {
        move = current.move({ from, to, promotion });
      } catch {
        return false;
      }
      if (!move) return false;

      const capture = captureEventFromMove(move);
      if (capture) {
        setCaptureEvent(capture);
        window.setTimeout(() => {
          setCaptureEvent((existing) =>
            existing?.id === capture.id ? null : existing,
          );
        }, 680);
      }

      const increment = (onlineMatchRef.current?.timeControl.increment ?? 0) * 1000;
      const previous = clocksRef.current;
      const next = previous
        ? { ...previous, [move.color]: previous[move.color] + increment }
        : null;
      if (next) {
        clocksRef.current = next;
        setClocks(next);
      }

      refresh();

      if (actor === "host") {
        const update: OnlineMessage = {
          t: "move",
          v: 1,
          from,
          to,
          clocks: next,
          ply: current.history().length,
        };
        if (move.promotion) update.promotion = move.promotion;
        sendOnline(update);
      }

      if (current.isGameOver()) {
        const ending = detectEnding(current);
        if (ending && actor === "host") {
          finishOnlineGame({
            termination: ending.termination,
            winner: ending.winner,
            clocks: next,
            announce: true,
          });
        }
      }

      return true;
    },
    [finishOnlineGame, refresh, sendOnline],
  );

  const beginOnlineMatch = useCallback(
    (match: OnlineMatch) => {
      generationRef.current += 1;
      engine.cancel();
      gameRef.current = new Chess();
      finalizedRef.current = false;
      onlineMatchRef.current = match;
      modeRef.current = "online";

      const color = hostRef.current
        ? match.hostColor
        : otherColor(match.hostColor);
      const control = match.timeControl;
      configRef.current = {
        playerColor: color,
        level: OPPONENTS[2],
        timeControl: control,
      };

      const initialClocks =
        control.category === "casual"
          ? null
          : {
              w: control.minutes * 60 * 1000,
              b: control.minutes * 60 * 1000,
            };

      setMode("online");
      setOnlineMatch(match);
      setPlayerColor(color);
      playerColorRef.current = color;
      setOrientation(color);
      clocksRef.current = initialClocks;
      setClocks(initialClocks);
      setThinking(false);
      setOutcome(null);
      setRatingResult(null);
      setStartRating(null);
      setSavedGameId(null);
      setFinalPgn("");
      setCopied(false);
      setCaptureEvent(null);
      setStage("playing");
      stageRef.current = "playing";
      setOnlineGone(false);
      setOnlinePending(false);
      setMovePending(false);
      movePendingRef.current = false;
      setDrawOffer("idle");
      setRematchState("idle");
      setOnlineNotice(null);
      refresh();
    },
    [engine, refresh],
  );

  const startRematch = useCallback(() => {
    if (!hostRef.current) return;
    const previous = onlineMatchRef.current;
    if (!previous) return;

    const hostColor = otherColor(previous.hostColor);
    const match: OnlineMatch = { ...previous, hostColor };
    const config: OnlineConfig = {
      timeControlId: match.timeControl.id,
      hostColor,
      hostName: match.hostName,
      guestName: match.guestName,
    };
    sendOnline({ t: "start", v: 1, config });
    beginOnlineMatch(match);
  }, [beginOnlineMatch, sendOnline]);

  function handleOnlineMessage(message: OnlineMessage) {
    switch (message.t) {
      case "hello": {
        if (!hostRef.current || stageRef.current !== "setup") {
          if (hostRef.current) sendOnline({ t: "busy", v: 1 });
          return;
        }

        const control = resolveTimeControl(timeControlId);
        const hostColor =
          hostSideChoice === "random"
            ? Math.random() < 0.5
              ? "w"
              : "b"
            : hostSideChoice;
        const match: OnlineMatch = {
          timeControl: control,
          hostColor,
          hostName: cleanName(onlineName) || "Host",
          guestName: message.name || "Guest",
        };

        sendOnline({
          t: "start",
          v: 1,
          config: {
            timeControlId: control.id,
            hostColor,
            hostName: match.hostName,
            guestName: match.guestName,
          },
        });
        beginOnlineMatch(match);
        break;
      }

      case "start": {
        if (hostRef.current || stageRef.current === "playing") return;
        beginOnlineMatch({
          timeControl: resolveTimeControl(message.config.timeControlId),
          hostColor: message.config.hostColor,
          hostName: message.config.hostName,
          guestName: message.config.guestName,
        });
        break;
      }

      case "move": {
        if (hostRef.current) return;
        if (stageRef.current !== "playing" || finalizedRef.current) return;

        const current = gameRef.current;
        if (message.ply !== current.history().length + 1) {
          setMovePending(false);
          movePendingRef.current = false;
          return;
        }

        let move: Move;
        try {
          move = current.move({
            from: message.from,
            to: message.to,
            promotion: message.promotion,
          });
        } catch {
          setMovePending(false);
          movePendingRef.current = false;
          return;
        }
        if (!move) return;

        const capture = captureEventFromMove(move);
        if (capture) {
          setCaptureEvent(capture);
          window.setTimeout(() => {
            setCaptureEvent((existing) =>
              existing?.id === capture.id ? null : existing,
            );
          }, 680);
        }

        if (message.clocks) {
          clocksRef.current = message.clocks;
          setClocks(message.clocks);
        }
        setMovePending(false);
        movePendingRef.current = false;
        refresh();
        break;
      }

      case "move-request": {
        if (!hostRef.current) return;
        if (stageRef.current !== "playing" || finalizedRef.current) return;

        const current = gameRef.current;
        const guestColor = otherColor(playerColorRef.current);
        if (
          current.turn() !== guestColor ||
          message.ply !== current.history().length
        ) {
          sendOnline({
            t: "move-reject",
            v: 1,
            reason: "That move is out of turn. The board will resync on the next move.",
          });
          return;
        }

        const applied = commitOnlineMove(
          message.from,
          message.to,
          message.promotion,
          "host",
        );
        if (!applied) {
          sendOnline({
            t: "move-reject",
            v: 1,
            reason: "That move isn't legal here.",
          });
        }
        break;
      }

      case "move-reject": {
        setMovePending(false);
        movePendingRef.current = false;
        setOnlineNotice(message.reason);
        break;
      }

      case "resign": {
        if (stageRef.current !== "playing" || finalizedRef.current) return;
        finishOnlineGame({
          termination: "resignation",
          winner: playerColorRef.current,
          clocks: clocksRef.current,
          announce: false,
        });
        break;
      }

      case "draw-offer": {
        if (stageRef.current !== "playing" || finalizedRef.current) return;
        setDrawOffer("incoming");
        break;
      }

      case "draw-accept": {
        if (stageRef.current !== "playing" || finalizedRef.current) return;
        finishOnlineGame({
          termination: "agreement",
          winner: "draw",
          clocks: clocksRef.current,
          announce: false,
        });
        break;
      }

      case "draw-decline": {
        setDrawOffer("idle");
        setOnlineNotice("Draw offer declined.");
        break;
      }

      case "game-over": {
        if (hostRef.current) return;
        if (stageRef.current !== "playing" || finalizedRef.current) return;
        finishOnlineGame({
          termination: message.termination,
          winner: message.winner,
          clocks: message.clocks,
          announce: false,
        });
        break;
      }

      case "rematch-offer": {
        if (stageRef.current !== "over" || !onlineMatchRef.current) return;
        setRematchState("incoming");
        break;
      }

      case "rematch-accept": {
        if (!hostRef.current || stageRef.current !== "over") return;
        startRematch();
        break;
      }

      case "rematch-decline": {
        setRematchState("idle");
        setOnlineNotice("Rematch declined. Start a new room instead.");
        break;
      }

      case "busy": {
        setOnlineNotice("That table is already in a game. Ask for a fresh code.");
        leaveOnline();
        setOnlinePane("join");
        break;
      }

      default:
        break;
    }
  }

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

    if (modeRef.current === "online") {
      leaveOnline();
      setOnlineMatch(null);
      onlineMatchRef.current = null;
      setOnlineGone(false);
      setOnlinePending(false);
      setMovePending(false);
      movePendingRef.current = false;
      setDrawOffer("idle");
      setRematchState("idle");
    }

    setOrientation("w");
    setStage("setup");
    stageRef.current = "setup";
    setOutcome(null);
    setThinking(false);
    setClocks(null);
    clocksRef.current = null;
    setRatingResult(null);
    setSavedGameId(null);
    setFinalPgn("");
    setCaptureEvent(null);
    refresh();
  }, [engine, leaveOnline, refresh]);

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
    if (clocks.w > 0 && clocks.b > 0) return;

    if (modeRef.current === "online") {
      if (!hostRef.current) return;
      const winner: Color = clocks.w <= 0 ? "b" : "w";
      finishOnlineGame({
        termination: "timeout",
        winner,
        clocks,
        announce: true,
      });
      return;
    }

    if (clocks.w <= 0) finishGame("timeout", "b");
    else if (clocks.b <= 0) finishGame("timeout", "w");
  }, [clocks, finishGame, finishOnlineGame, stage]);

  useEffect(() => {
    if (mode !== "ai") return;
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
  }, [applyMove, engine, mode, playerColor, revision, stage]);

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
    if (stage !== "playing" || finalizedRef.current) return;

    if (modeRef.current === "online") {
      if (onlineGone || movePendingRef.current) return;
      if (gameRef.current.turn() !== playerColorRef.current) return;

      if (hostRef.current) {
        commitOnlineMove(from, to, promotion, "host");
        return;
      }

      const request: OnlineMessage = {
        t: "move-request",
        v: 1,
        from,
        to,
        ply: gameRef.current.history().length,
      };
      if (promotion) request.promotion = promotion;
      const sent = sendOnline(request);
      if (sent) {
        movePendingRef.current = true;
        setMovePending(true);
      } else {
        setOnlineNotice("The connection dropped before that move was sent.");
      }
      return;
    }

    if (thinking || gameRef.current.turn() !== playerColor) return;
    applyMove(from, to, promotion);
  }

  function resign() {
    if (stage !== "playing" || finalizedRef.current) return;
    if (!window.confirm("Resign this game?")) return;

    if (modeRef.current === "online") {
      if (onlineGone) return;
      sendOnline({ t: "resign", v: 1 });
      finishOnlineGame({
        termination: "resignation",
        winner: otherColor(playerColorRef.current),
        clocks: clocksRef.current,
        announce: false,
      });
      return;
    }

    generationRef.current += 1;
    engine.cancel();
    finishGame("resignation");
  }

  function offerDraw() {
    if (stage !== "playing" || finalizedRef.current || onlineGone) return;
    if (drawOffer !== "idle") return;
    if (sendOnline({ t: "draw-offer", v: 1 })) {
      setDrawOffer("outgoing");
      setOnlineNotice("Draw offered. Waiting for an answer.");
    }
  }

  function acceptDraw() {
    if (stage !== "playing" || finalizedRef.current) return;
    sendOnline({ t: "draw-accept", v: 1 });
    finishOnlineGame({
      termination: "agreement",
      winner: "draw",
      clocks: clocksRef.current,
      announce: false,
    });
  }

  function declineDraw() {
    if (drawOffer !== "incoming") return;
    sendOnline({ t: "draw-decline", v: 1 });
    setDrawOffer("idle");
    setOnlineNotice("Draw offer declined.");
  }

  function requestRematch() {
    if (!onlineMatchRef.current) {
      startGame();
      return;
    }
    if (onlineGone) return;

    if (rematchState === "incoming") {
      if (hostRef.current) {
        startRematch();
      } else if (sendOnline({ t: "rematch-accept", v: 1 })) {
        setRematchState("outgoing");
        setOnlinePending(true);
      } else {
        setOnlineNotice("The connection is closed. Start a new room.");
      }
      return;
    }

    if (rematchState === "idle") {
      if (sendOnline({ t: "rematch-offer", v: 1 })) {
        setRematchState("outgoing");
        setOnlineNotice("Rematch offered.");
      } else {
        setOnlineNotice("The connection is closed. Start a new room.");
      }
    }
  }

  function declineRematch() {
    if (rematchState !== "incoming") return;
    sendOnline({ t: "rematch-decline", v: 1 });
    setRematchState("idle");
    setOnlineNotice("Rematch declined.");
  }

  function createOnlineRoom() {
    if (
      onlinePhase === "connecting" ||
      onlinePhase === "waiting" ||
      onlinePhase === "connected"
    ) {
      return;
    }

    const name = cleanName(onlineName) || "Host";
    setOnlineName(name);
    setMode("online");
    modeRef.current = "online";
    hostRef.current = true;
    setOnlineGone(false);
    setOnlineMatch(null);
    onlineMatchRef.current = null;
    setOnlineNotice(null);
    setMovePending(false);
    movePendingRef.current = false;
    setDrawOffer("idle");
    setRematchState("idle");
    void hostRoom(name);
  }

  function joinOnlineRoom() {
    const code = normalizeRoomCode(roomInput);
    if (!isRoomCode(code)) {
      setOnlineNotice("Room codes are five letters and numbers. Check the code.");
      return;
    }
    if (
      onlinePhase === "connecting" ||
      onlinePhase === "waiting" ||
      onlinePhase === "connected"
    ) {
      return;
    }

    const name = cleanName(onlineName) || "Guest";
    setOnlineName(name);
    setMode("online");
    modeRef.current = "online";
    hostRef.current = false;
    setRoomInput(code);
    setOnlineGone(false);
    setOnlineMatch(null);
    onlineMatchRef.current = null;
    setOnlineNotice(null);
    setMovePending(false);
    movePendingRef.current = false;
    setDrawOffer("idle");
    setRematchState("idle");
    void joinRoom(code, name);
  }

  function cancelOnlineRoom() {
    leaveOnline();
    setOnlineMatch(null);
    onlineMatchRef.current = null;
    setOnlineGone(false);
    setOnlinePending(false);
    setMovePending(false);
    movePendingRef.current = false;
    setDrawOffer("idle");
    setRematchState("idle");
  }

  async function copyInvite(kind: "code" | "link") {
    if (!roomCode) return;
    const value = kind === "code" ? roomCode : onlineInviteUrl(roomCode);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedInvite(kind);
      window.setTimeout(() => setCopiedInvite(null), 1600);
    } catch {
      setOnlineNotice("Couldn't copy automatically. Select the code and copy it.");
    }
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
  const isOnlineGame = mode === "online";
  const boardInteractive =
    stage === "playing" &&
    !thinking &&
    isPlayerTurn &&
    !finalizedRef.current &&
    !(isOnlineGame && (movePending || onlineGone));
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
            <h1 className="display text-[clamp(2.8rem,5vw,4.4rem)] leading-[1.05] tracking-[-0.04em]">
              New game
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-ink-soft">
            {mode === "online" ? (
              <>
                <span className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-card px-3 py-1.5 font-medium">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      onlinePhase === "connected"
                        ? "bg-pine"
                        : onlinePhase === "waiting" ||
                            onlinePhase === "connecting"
                          ? "bg-moss soft-pulse"
                          : onlinePhase === "error"
                            ? "bg-clay"
                            : "bg-moss",
                    )}
                  />
                  {onlinePhase === "connected"
                    ? "Connected"
                    : onlinePhase === "waiting"
                      ? "Room open"
                      : onlinePhase === "connecting"
                        ? "Connecting"
                        : onlinePhase === "error"
                          ? "Connection failed"
                          : "Peer-to-peer"}
                </span>
                <span className="hidden sm:inline">No account · no server</span>
              </>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>

        <div role="group" aria-label="Opponent type" className="mt-6 inline-flex flex-wrap gap-1 rounded-xl border border-ink/15 bg-card p-1">
          {[
            { value: "ai" as PlayMode, label: "Play Stockfish", icon: Swords },
            { value: "online" as PlayMode, label: "Play a friend", icon: Users },
          ].map((option) => {
            const selected = mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  if (option.value === mode) return;
                  if (
                    onlinePhase === "connecting" ||
                    onlinePhase === "waiting" ||
                    onlinePhase === "connected"
                  ) {
                    cancelOnlineRoom();
                  }
                  setMode(option.value);
                  modeRef.current = option.value;
                  if (option.value === "ai") setEngineAllowed(true);
                }}
                className={cn(
                  "inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition-colors sm:px-4",
                  selected
                    ? "bg-pine text-paper"
                    : "text-ink-soft hover:text-ink",
                )}
              >
                <option.icon className="h-3.5 w-3.5" />
                {option.label}
              </button>
            );
          })}
        </div>

        {mode === "ai" && engineStatus === "error" ? (
          <p className="mt-4 rounded-xl border border-clay/25 bg-clay/[0.06] px-4 py-3 text-sm text-ink-soft">
            {engineError ?? "The engine could not load."} You can still start a
            game, but the opponent will fall back to much weaker moves.
          </p>
        ) : null}

        {mode === "online" ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px] lg:gap-8">
            <section className="card-surface rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">Private room</h2>
                  <p className="mt-1 text-xs text-ink-soft">
                    Share a five-letter code. The board is live as soon as they join.
                  </p>
                </div>
                <span className="rounded-full bg-lime/70 px-2.5 py-1 font-mono text-[10px] font-semibold text-[color:var(--color-lime-ink)]">
                  Free forever
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-ink/10 bg-paper/60 p-1">
                {[
                  { value: "create" as OnlinePane, label: "Create a room", icon: Users },
                  { value: "join" as OnlinePane, label: "Join a room", icon: LogIn },
                ].map((option) => {
                  const selected = onlinePane === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setOnlinePane(option.value)}
                      className={cn(
                        "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors",
                        selected
                          ? "bg-card text-ink shadow-sm"
                          : "text-ink-soft hover:text-ink",
                      )}
                    >
                      <option.icon className="h-3.5 w-3.5" />
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                <label
                  htmlFor="online-name"
                  className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft"
                >
                  Your name
                </label>
                <input
                  id="online-name"
                  value={onlineName}
                  maxLength={18}
                  onChange={(event) => setOnlineName(event.target.value)}
                  placeholder="Guest"
                  className="mt-2 w-full rounded-xl border border-ink/15 bg-paper/40 px-4 py-3 text-sm outline-none transition-colors focus:border-pine"
                />
              </div>

              {onlinePane === "create" ? (
                <div className="mt-5 space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xs font-semibold">Your side</h3>
                      <span className="text-[11px] text-ink-soft">
                        The guest gets the other colour
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {[
                        { value: "w" as SideChoice, label: "White" },
                        { value: "random" as SideChoice, label: "Random" },
                        { value: "b" as SideChoice, label: "Black" },
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setHostSideChoice(option.value)}
                          className={cn(
                            "rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors",
                            hostSideChoice === option.value
                              ? "border-pine bg-pine/[0.07]"
                              : "border-ink/15 bg-paper/30 hover:border-ink/30",
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xs font-semibold">Time control</h3>
                      <span className="text-[11px] text-ink-soft">Unrated online</span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {TIME_CONTROLS.map((control) => (
                        <button
                          key={control.id}
                          type="button"
                          onClick={() => setTimeControlId(control.id)}
                          className={cn(
                            "rounded-lg border px-3 py-2.5 text-left transition-colors",
                            timeControlId === control.id
                              ? "border-pine bg-pine/[0.07]"
                              : "border-ink/15 bg-paper/30 hover:border-ink/30",
                          )}
                        >
                          <span className="flex items-center gap-1.5 font-mono text-xs font-medium">
                            <Clock3 className="h-3 w-3 text-ink-soft" />
                            {control.name}
                          </span>
                          <span className="mt-0.5 block text-[10px] text-ink-soft">
                            {control.category === "casual"
                              ? "No clock"
                              : `${CATEGORY_LABELS[control.category]}${control.increment ? ` · +${control.increment}s` : ""}`}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {roomCode && (onlinePhase === "waiting" || onlinePhase === "connected") ? (
                    <div className="rounded-xl border border-pine/25 bg-pine/[0.05] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                            Room code
                          </p>
                          <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.18em]">
                            {roomCode}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void copyInvite("code")}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-3 py-2 text-[11px] font-semibold hover:border-ink/40"
                          >
                            {copiedInvite === "code" ? (
                              <Check className="h-3.5 w-3.5 text-pine" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedInvite === "code" ? "Copied" : "Copy code"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void copyInvite("link")}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-3 py-2 text-[11px] font-semibold hover:border-ink/40"
                          >
                            {copiedInvite === "link" ? (
                              <Check className="h-3.5 w-3.5 text-pine" />
                            ) : (
                              <Link2 className="h-3.5 w-3.5" />
                            )}
                            {copiedInvite === "link" ? "Copied" : "Copy invite link"}
                          </button>
                        </div>
                      </div>
                      <p className="mt-3 flex items-center gap-2 text-[11px] text-ink-soft">
                        <span className="h-1.5 w-1.5 rounded-full bg-moss soft-pulse" />
                        {onlinePhase === "connected"
                          ? `${remoteName ?? "A challenger"} joined. Starting the clock…`
                          : "Waiting for a challenger. Keep this tab open."}
                      </p>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={createOnlineRoom}
                      disabled={
                        onlinePhase === "connecting" ||
                        onlinePhase === "waiting" ||
                        onlinePhase === "connected"
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-pine px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-pine-dark disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Users className="h-4 w-4" />
                      {onlinePhase === "connecting" && onlineIsHost
                        ? "Reserving a code…"
                        : onlinePhase === "waiting" ||
                            (onlinePhase === "connected" && onlineIsHost)
                          ? "Room open"
                          : "Create room"}
                    </button>
                    {(onlinePhase === "connecting" ||
                      onlinePhase === "waiting" ||
                      onlinePhase === "connected") && (
                      <button
                        type="button"
                        onClick={cancelOnlineRoom}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 px-4 py-3 text-sm font-semibold hover:border-ink/40"
                      >
                        Close
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  <div>
                    <label
                      htmlFor="room-code"
                      className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft"
                    >
                      Room code
                    </label>
                    <input
                      id="room-code"
                      value={roomInput}
                      onChange={(event) =>
                        setRoomInput(normalizeRoomCode(event.target.value))
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") joinOnlineRoom();
                      }}
                      maxLength={5}
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      placeholder="ABCDE"
                      className="mt-2 w-full rounded-xl border border-ink/15 bg-paper/40 px-4 py-4 text-center font-mono text-2xl font-semibold uppercase tracking-[0.3em] outline-none transition-colors placeholder:tracking-[0.3em] placeholder:text-ink-soft/40 focus:border-pine"
                    />
                  </div>

                  <p className="text-xs leading-relaxed text-ink-soft">
                    The host picks the clock and colour. Your board flips to your
                    side automatically. This is a direct browser-to-browser game —
                    no account and no server keeps your moves.
                  </p>

                  <button
                    type="button"
                    onClick={joinOnlineRoom}
                    disabled={
                      onlinePhase === "connecting" ||
                      onlinePhase === "waiting" ||
                      onlinePhase === "connected"
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-pine px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-pine-dark disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <LogIn className="h-4 w-4" />
                    {onlinePhase === "connecting" && !onlineIsHost
                      ? "Knocking on the door…"
                      : onlinePhase === "connected" && !onlineIsHost
                        ? "Connected"
                        : "Join room"}
                  </button>

                  {(onlinePhase === "connecting" ||
                    onlinePhase === "waiting" ||
                    onlinePhase === "connected") && (
                    <button
                      type="button"
                      onClick={cancelOnlineRoom}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold hover:border-ink/40"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}

              {onlineError ? (
                <p className="mt-4 rounded-xl border border-clay/25 bg-clay/[0.06] px-4 py-3 text-xs text-clay">
                  {onlineError}
                </p>
              ) : null}
              {onlineNotice ? (
                <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-xs text-ink-soft">
                  {onlineNotice}
                </p>
              ) : null}
            </section>

            <aside className="lg:sticky lg:top-[98px] lg:self-start">
              <div className="card-surface rounded-2xl p-5">
                <p className="eyebrow text-ink-soft">How online works</p>
                <ul className="mt-4 space-y-3 text-xs leading-relaxed text-ink-soft">
                  <li className="flex gap-2.5">
                    <Wifi className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine" />
                    Moves travel directly between the two browsers over an encrypted
                    peer connection.
                  </li>
                  <li className="flex gap-2.5">
                    <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine" />
                    Both clocks run live. The host is the referee, so the board can
                    never disagree about whose turn it is.
                  </li>
                  <li className="flex gap-2.5">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine" />
                    Every finished game is saved locally for review. Online games
                    are unrated, so nobody farms a rating.
                  </li>
                  <li className="flex gap-2.5">
                    <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-clay" />
                    If someone closes the tab, the game freezes. No fake
                    continuation, no silent forfeit.
                  </li>
                </ul>
              </div>

              <div className="mt-4 rounded-2xl border border-dashed border-ink/20 p-4 text-xs leading-relaxed text-ink-soft">
                <p className="font-semibold text-ink">Zero accounts</p>
                <p className="mt-1">
                  A room is just a code. Nothing is stored on a server, so the code
                  disappears when the two of you leave.
                </p>
              </div>
            </aside>
          </div>
        ) : (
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
        )}
      </div>
    );
  }

  const bottomColor = orientation;
  const topColor = otherColor(orientation);
  const opponentLevel = configRef.current.level;
  const tc = onlineMatch?.timeControl ?? configRef.current.timeControl;
  const isActive = (color: Color) =>
    stage === "playing" && game.turn() === color && !finalizedRef.current;

  const topClock = clocks ? clocks[topColor] : null;
  const bottomClock = clocks ? clocks[bottomColor] : null;
  const watchColor = (color: Color) => {
    if (onlineMatch) {
      return onlineMatch.hostColor === color
        ? onlineMatch.hostName
        : onlineMatch.guestName;
    }
    return color === playerColor ? playerName : opponentLevel.name;
  };
  const detailFor = (color: Color) => {
    if (onlineMatch) {
      return color === playerColor ? "You · online" : "Friend · online";
    }
    if (color === playerColor) {
      return tc.category === "casual"
        ? "Casual game"
        : `${CATEGORY_LABELS[tc.category]} · ${formatRating(displayRating ?? 800)}`;
    }
    return `Stockfish · ${formatRating(opponentLevel.rating)}`;
  };
  const onlineStatus =
    onlineGone
      ? "Connection lost"
      : ping !== null
        ? `Connected · ${ping} ms`
        : onlinePhase === "connected"
          ? "Connected"
          : "Waiting for the table";

  return (
    <div className="shell pb-10 pt-6 sm:pt-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (
              stage === "playing" &&
              !window.confirm(
                isOnlineGame
                  ? "Leave the table? The game won't be saved."
                  : "Leave this game? It won't be saved.",
              )
            ) {
              return;
            }
            generationRef.current += 1;
            backToSetup();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          {isOnlineGame ? "Leave table" : "New game"}
        </button>
        <div className="flex items-center gap-2.5 text-xs text-ink-soft">
          <span className="rounded-full border border-ink/15 bg-card px-3 py-1.5 font-mono">
            {tc.name} · {tc.category === "casual" ? "casual" : CATEGORY_LABELS[tc.category]}
          </span>
          {isOnlineGame ? (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5",
                onlineGone ? "text-clay" : "text-pine",
              )}
            >
              {onlineGone ? (
                <WifiOff className="h-3.5 w-3.5" />
              ) : (
                <Wifi className="h-3.5 w-3.5" />
              )}
              {onlineStatus}
            </span>
          ) : (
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
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-8">
        <div className="play-board mx-auto w-full">
          <PlayerBar
            name={watchColor(topColor)}
            detail={detailFor(topColor)}
            badge={onlineMatch ? "Friend" : topColor !== playerColor ? "Engine" : undefined}
            clock={topClock}
            active={isActive(topColor)}
            isOpponent={!isOnlineGame && topColor !== playerColor}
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
            detail={detailFor(bottomColor)}
            badge={onlineMatch ? "You" : bottomColor !== playerColor ? "Engine" : undefined}
            clock={bottomClock}
            active={isActive(bottomColor)}
            isOpponent={!isOnlineGame && bottomColor !== playerColor}
          />

          {engineWarning ? (
            <p className="mt-3 text-center text-xs text-clay">{engineWarning}</p>
          ) : null}
          {isOnlineGame && movePending ? (
            <p className="mt-3 text-center text-xs text-ink-soft">
              Move sent. Waiting for the host to confirm…
            </p>
          ) : null}
        </div>

        <aside className="flex min-h-0 flex-col gap-4 lg:h-[calc(100dvh-150px)] lg:min-h-[580px]">
          {isOnlineGame && onlineGone ? (
            <div className="rounded-2xl border border-clay/30 bg-clay/[0.07] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-clay">
                <WifiOff className="h-4 w-4" />
                Connection lost
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                The other player left or the peer link dropped. This game was not
                saved.
              </p>
              <button
                type="button"
                onClick={backToSetup}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-clay/30 px-3 py-2 text-[11px] font-semibold text-clay hover:border-clay/60"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to the lobby
              </button>
            </div>
          ) : null}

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
                  {isOnlineGame
                    ? "Online friendly. Ratings were not affected."
                    : "Casual game. Ratings were not affected."}
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={requestRematch}
                  disabled={
                    isOnlineGame &&
                    (rematchState === "outgoing" || onlineGone)
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-pine px-4 py-2.5 text-xs font-semibold text-paper hover:bg-pine-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isOnlineGame
                    ? rematchState === "incoming"
                      ? "Accept rematch"
                      : rematchState === "outgoing"
                        ? "Rematch sent"
                        : "Rematch"
                    : "Rematch"}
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

              {isOnlineGame && rematchState === "incoming" ? (
                <button
                  type="button"
                  onClick={declineRematch}
                  className="mt-2 w-full rounded-full py-1.5 text-[11px] font-semibold text-ink-soft hover:text-ink"
                >
                  Decline rematch
                </button>
              ) : null}
            </div>
          ) : (
            <div className="card-surface rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow text-ink-soft">Playing now</p>
                  <h2 className="mt-1 text-lg font-semibold">
                    {isOnlineGame
                      ? "Online game"
                      : tc.category === "casual"
                        ? "Casual game"
                        : "Rated game"}
                  </h2>
                  <p className="mt-1 text-xs text-ink-soft">
                    {isOnlineGame
                      ? `${watchColor(otherColor(playerColor))} · unrated`
                      : `${opponentLevel.name} · ${formatRating(opponentLevel.rating)}`}
                  </p>
                </div>
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-full p-2"
                  style={{ backgroundColor: "var(--board-light)" }}
                >
                  {isOnlineGame ? (
                    <span className="font-mono text-sm font-semibold">
                      {watchColor(otherColor(playerColor))
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                  ) : (
                    <ChessPiece piece="n" color="b" />
                  )}
                </span>
              </div>

              {isOnlineGame && drawOffer === "incoming" ? (
                <div className="mt-4 rounded-xl border border-pine/25 bg-pine/[0.05] p-3">
                  <p className="text-xs font-semibold">Draw offered</p>
                  <p className="mt-1 text-[11px] text-ink-soft">
                    Your opponent wants to split the point.
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={acceptDraw}
                      className="rounded-lg bg-pine px-2 py-2 text-[11px] font-semibold text-paper hover:bg-pine-dark"
                    >
                      Accept draw
                    </button>
                    <button
                      type="button"
                      onClick={declineDraw}
                      className="rounded-lg border border-ink/20 px-2 py-2 text-[11px] font-semibold hover:border-ink/40"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-paper px-3 py-2.5 text-xs text-ink-soft">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      thinking || (isOnlineGame && onlineGone)
                        ? "bg-clay"
                        : "bg-pine",
                      (thinking || movePending) && "soft-pulse",
                    )}
                  />
                  {isOnlineGame
                    ? onlineGone
                      ? "Connection lost"
                      : movePending
                        ? "Host is checking your move"
                        : drawOffer === "outgoing"
                          ? "Draw offered. Waiting for an answer."
                          : game.isCheck()
                            ? "You are in check"
                            : isPlayerTurn
                              ? "Your move"
                              : `Waiting for ${watchColor(otherColor(playerColor))}`
                    : thinking
                      ? `${opponentLevel.name} is thinking`
                      : game.isCheck()
                        ? "You are in check"
                        : isPlayerTurn
                          ? "Your move"
                          : "Waiting for the opponent"}
                </div>
              )}

              <div
                className={cn(
                  "mt-3 grid gap-2",
                  isOnlineGame ? "grid-cols-2" : "grid-cols-3",
                )}
              >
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
                {isOnlineGame ? (
                  <button
                    type="button"
                    onClick={offerDraw}
                    disabled={drawOffer !== "idle" || onlineGone}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-ink/15 px-2 py-2 text-[11px] font-semibold hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Handshake className="h-3.5 w-3.5" />
                    {drawOffer === "outgoing" ? "Draw sent" : "Draw"}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={resign}
                  disabled={isOnlineGame && onlineGone}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-clay/25 px-2 py-2 text-[11px] font-semibold text-clay hover:border-clay/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Resign
                </button>
              </div>

              {isOnlineGame && onlineNotice ? (
                <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
                  {onlineNotice}
                </p>
              ) : null}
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
                        {isPlayerTurn
                          ? "Make your first move."
                          : isOnlineGame
                            ? `Waiting for ${watchColor(otherColor(playerColor))}.`
                            : "Engine is moving first."}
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
  badge,
  clock,
  active,
  isOpponent,
}: {
  name: string;
  detail: string;
  badge?: string;
  clock: number | null;
  active: boolean;
  isOpponent: boolean;
}) {
  const low = clock !== null && clock < 20000;

  return (
    <div className={cn(
      "flex items-center justify-between gap-3 rounded-lg border px-2.5 py-2 sm:px-3",
      active ? "border-pine/35 bg-card" : "border-ink/10 bg-card/50",
    )}>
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
            {badge ? (
              <span className="rounded-full bg-paper-deep px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
                {badge}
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
            ? "border-pine/25 bg-pine text-paper"
            : "border-ink/10 bg-transparent text-ink-soft",
          low && "border-clay/45 bg-card text-clay",
        )}
      >
        {clock === null ? (
          <span className="font-mono text-sm" aria-label="Untimed">∞</span>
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
