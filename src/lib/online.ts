import type { Color, PieceSymbol } from "chess.js";
import type { Termination } from "./types";

export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ONLINE_PROTOCOL_VERSION = 1 as const;

export type OnlineColor = Color;
export type OnlineClockState = { w: number; b: number };

export interface OnlineConfig {
  timeControlId: string;
  hostColor: Color;
  hostName: string;
  guestName: string;
}

export type OnlineMessage =
  | { t: "hello"; v: 1; name: string }
  | { t: "start"; v: 1; config: OnlineConfig }
  | {
      t: "move";
      v: 1;
      from: string;
      to: string;
      promotion?: PieceSymbol;
      clocks: OnlineClockState | null;
      ply: number;
    }
  | {
      t: "move-request";
      v: 1;
      from: string;
      to: string;
      promotion?: PieceSymbol;
      ply: number;
    }
  | { t: "move-reject"; v: 1; reason: string }
  | { t: "resign"; v: 1 }
  | { t: "draw-offer"; v: 1 }
  | { t: "draw-accept"; v: 1 }
  | { t: "draw-decline"; v: 1 }
  | {
      t: "game-over";
      v: 1;
      termination: Termination;
      winner: Color | "draw";
      clocks: OnlineClockState | null;
    }
  | { t: "rematch-offer"; v: 1 }
  | { t: "rematch-accept"; v: 1 }
  | { t: "rematch-decline"; v: 1 }
  | { t: "busy"; v: 1 }
  | { t: "leave"; v: 1 }
  | { t: "ping"; v: 1; at: number }
  | { t: "pong"; v: 1; at: number };

const SQUARE_PATTERN = /^[a-h][1-8]$/;
const PROMOTIONS = new Set(["q", "r", "b", "n"]);
const TERMINATIONS = new Set<Termination>([
  "checkmate",
  "resignation",
  "timeout",
  "stalemate",
  "repetition",
  "insufficient",
  "fifty-move",
  "agreement",
]);

export function makeRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  return Array.from(bytes)
    .map((byte) => ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length])
    .join("");
}

export function normalizeRoomCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, ROOM_CODE_LENGTH);
}

export function isRoomCode(value: string): boolean {
  return /^[A-HJ-NP-Z2-9]{5}$/.test(value);
}

export function roomPeerId(code: string): string {
  return `pawnstorm-v1-${normalizeRoomCode(code)}`;
}

export function cleanName(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 18);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSquare(value: unknown): value is string {
  return typeof value === "string" && SQUARE_PATTERN.test(value);
}

function isPromotion(value: unknown): value is PieceSymbol {
  return typeof value === "string" && PROMOTIONS.has(value);
}

function isColor(value: unknown): value is Color {
  return value === "w" || value === "b";
}

function isClock(value: unknown): value is OnlineClockState | null {
  if (value === null) return true;
  return (
    isRecord(value) &&
    typeof value.w === "number" &&
    Number.isFinite(value.w) &&
    typeof value.b === "number" &&
    Number.isFinite(value.b)
  );
}

function readConfig(value: unknown): OnlineConfig | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.timeControlId !== "string" ||
    typeof value.hostName !== "string" ||
    typeof value.guestName !== "string" ||
    !isColor(value.hostColor)
  ) {
    return null;
  }

  return {
    timeControlId: value.timeControlId.slice(0, 24),
    hostColor: value.hostColor,
    hostName: cleanName(value.hostName) || "Host",
    guestName: cleanName(value.guestName) || "Guest",
  };
}

/**
 * Peer data is untrusted. Accept only the shapes the table actually speaks.
 */
export function parseOnlineMessage(raw: unknown): OnlineMessage | null {
  let data = raw;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }

  if (!isRecord(data) || data.v !== ONLINE_PROTOCOL_VERSION) return null;

  switch (data.t) {
    case "hello":
      return typeof data.name === "string"
        ? { t: "hello", v: 1, name: cleanName(data.name) || "Guest" }
        : null;

    case "start": {
      const config = readConfig(data.config);
      return config ? { t: "start", v: 1, config } : null;
    }

    case "move":
      if (
        !isSquare(data.from) ||
        !isSquare(data.to) ||
        (data.promotion !== undefined && !isPromotion(data.promotion)) ||
        !isClock(data.clocks) ||
        typeof data.ply !== "number" ||
        !Number.isInteger(data.ply) ||
        data.ply < 0 ||
        data.ply > 6000
      ) {
        return null;
      }
      return {
        t: "move",
        v: 1,
        from: data.from,
        to: data.to,
        promotion: data.promotion,
        clocks: data.clocks,
        ply: data.ply,
      };

    case "move-request":
      if (
        !isSquare(data.from) ||
        !isSquare(data.to) ||
        (data.promotion !== undefined && !isPromotion(data.promotion)) ||
        typeof data.ply !== "number" ||
        !Number.isInteger(data.ply) ||
        data.ply < 0 ||
        data.ply > 6000
      ) {
        return null;
      }
      return {
        t: "move-request",
        v: 1,
        from: data.from,
        to: data.to,
        promotion: data.promotion,
        ply: data.ply,
      };

    case "move-reject":
      return typeof data.reason === "string"
        ? { t: "move-reject", v: 1, reason: data.reason.slice(0, 120) }
        : null;

    case "game-over":
      if (
        typeof data.termination !== "string" ||
        !TERMINATIONS.has(data.termination as Termination) ||
        (data.winner !== "draw" && !isColor(data.winner)) ||
        !isClock(data.clocks)
      ) {
        return null;
      }
      return {
        t: "game-over",
        v: 1,
        termination: data.termination as Termination,
        winner: data.winner,
        clocks: data.clocks,
      };

    case "ping":
    case "pong":
      return typeof data.at === "number" && Number.isFinite(data.at)
        ? { t: data.t, v: 1, at: data.at }
        : null;

    case "resign":
    case "draw-offer":
    case "draw-accept":
    case "draw-decline":
    case "rematch-offer":
    case "rematch-accept":
    case "rematch-decline":
    case "busy":
    case "leave":
      return { t: data.t, v: 1 };

    default:
      return null;
  }
}
