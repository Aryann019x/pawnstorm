"use client";

import type { Color, PieceSymbol } from "chess.js";
import { useTheme } from "./theme-provider";
import type { PieceStyle } from "@/lib/themes";
import { cn } from "@/lib/format";

interface PieceProps {
  piece: PieceSymbol;
  color: Color;
  className?: string;
  pieceSet?: PieceStyle;
}

interface ShapeProps {
  fill: string;
  stroke: string;
  strokeWidth: number;
  strokeLinejoin: "round";
  strokeLinecap: "round";
}

export function ChessPiece({ piece, color, className, pieceSet }: PieceProps) {
  const { theme } = useTheme();
  const set = pieceSet ?? theme.pieces;
  const fill = color === "w" ? "var(--piece-light)" : "var(--piece-dark)";
  const stroke =
    color === "w" ? "var(--piece-light-stroke)" : "var(--piece-dark-stroke)";
  const strokeWidth = color === "w" ? 1.45 : 1.1;

  if (set === "fantasy" || set === "bone") {
    return (
      <img
        src={`/pieces/${set}/${color}${piece.toUpperCase()}.svg`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={cn("h-full w-full select-none object-contain", className)}
        style={{
          filter:
            color === "w"
              ? "drop-shadow(0 2px 1px rgba(10, 15, 11, 0.3))"
              : "drop-shadow(0 2px 1px rgba(4, 8, 5, 0.4))",
        }}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 45 45"
      aria-hidden="true"
      className={cn("h-full w-full", className)}
      style={{
        filter:
          color === "w"
            ? "drop-shadow(0 2px 1px rgba(10, 15, 11, 0.28))"
            : "drop-shadow(0 2px 1px rgba(4, 8, 5, 0.3))",
      }}
    >
      {set === "pixel" ? (
        <PixelPiece piece={piece} fill={fill} stroke={stroke} />
      ) : set === "dwarf" ? (
        <DwarfPiece
          piece={piece}
          color={color}
          fill={fill}
          stroke={stroke}
        />
      ) : (
        <ClassicPiece
          piece={piece}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function ClassicPiece({
  piece,
  ...props
}: ShapeProps & { piece: PieceSymbol }) {
  return (
    <>
      {piece === "p" ? <Pawn {...props} /> : null}
      {piece === "r" ? <Rook {...props} /> : null}
      {piece === "n" ? <Knight {...props} /> : null}
      {piece === "b" ? <Bishop {...props} /> : null}
      {piece === "q" ? <Queen {...props} /> : null}
      {piece === "k" ? <King {...props} /> : null}
    </>
  );
}

const PIXEL_MAPS: Record<PieceSymbol, string[]> = {
  p: [
    "................",
    "................",
    "......####......",
    ".....######.....",
    ".....######.....",
    ".....######.....",
    "......####......",
    ".......##.......",
    "......####......",
    ".....######.....",
    ".....######.....",
    "....########....",
    "....########....",
    "...##########...",
    "...##########...",
    "................",
  ],
  r: [
    "................",
    "...##..##..##...",
    "...##..##..##...",
    "...##..##..##...",
    "...##########...",
    "...##########...",
    "....########....",
    "....########....",
    "....########....",
    "....########....",
    "...##########...",
    "...##########...",
    "..############..",
    "..############..",
    "..############..",
    "................",
  ],
  n: [
    "................",
    "..........##....",
    ".........###....",
    "........####....",
    ".......#####....",
    "......######....",
    ".....##.####....",
    "....##o..###....",
    "....##...###....",
    "...#########....",
    "..##########....",
    "..##########....",
    "...#########....",
    "....########....",
    "...##########...",
    "................",
  ],
  b: [
    "................",
    ".......##.......",
    "......####......",
    ".....######.....",
    "....########....",
    "....###..###....",
    "....###..###....",
    "....########....",
    ".....######.....",
    "....########....",
    "....########....",
    "...##########...",
    "...##########...",
    "..############..",
    "..############..",
    "................",
  ],
  q: [
    "................",
    "...#...#...#....",
    "..###.###.###...",
    "..###.###.###...",
    "..###########...",
    "...#########....",
    "...#########....",
    "....#######.....",
    "....#######.....",
    "....#######.....",
    "...#########....",
    "...#########....",
    "..###########...",
    "..###########...",
    "..###########...",
    "................",
  ],
  k: [
    "................",
    ".......##.......",
    ".......##.......",
    "....########....",
    ".......##.......",
    ".......##.......",
    "....########....",
    "...##########...",
    "...##########...",
    "....########....",
    "....########....",
    "...##########...",
    "...##########...",
    "..############..",
    "..############..",
    "................",
  ],
};

function PixelPiece({
  piece,
  fill,
  stroke,
}: {
  piece: PieceSymbol;
  fill: string;
  stroke: string;
}) {
  const map = PIXEL_MAPS[piece] ?? PIXEL_MAPS.p;
  const solid: { x: number; y: number }[] = [];
  const detail: { x: number; y: number }[] = [];

  map.forEach((row, y) => {
    row.split("").forEach((cell, x) => {
      if (cell === "#") solid.push({ x, y });
      if (cell === "o") detail.push({ x, y });
    });
  });

  const block = (x: number, y: number) =>
    `M${x} ${y}h1v1h-1z`;
  const expanded = (x: number, y: number) =>
    `M${x - 0.16} ${y - 0.16}h1.32v1.32h-1.32z`;

  const outlinePath = [...solid, ...detail].map((cell) => expanded(cell.x, cell.y)).join("");
  const fillPath = solid.map((cell) => block(cell.x, cell.y)).join("");
  const detailPath = detail.map((cell) => block(cell.x, cell.y)).join("");

  return (
    <g
      transform="translate(4.9 4.9) scale(2.2)"
      shapeRendering="crispEdges"
    >
      <path d={outlinePath} style={{ fill: stroke }} />
      <path d={fillPath} style={{ fill }} />
      {detailPath ? <path d={detailPath} style={{ fill: stroke }} /> : null}
    </g>
  );
}

function DwarfPiece({
  piece,
  color,
  fill,
  stroke,
}: {
  piece: PieceSymbol;
  color: Color;
  fill: string;
  stroke: string;
}) {
  const beard = color === "w" ? "#6b472c" : "#433329";
  const accent = "var(--color-clay)";
  const common = {
    fill,
    stroke,
    strokeWidth: 1.3,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };

  return (
    <g
      {...common}
      transform="translate(22.5 39.5) scale(1.06) translate(-22.5 -39.5)"
    >
      <DwarfBody fill={fill} stroke={stroke} accent={accent} />

      {piece === "p" ? (
        <>
          <path d="M16.9 13.2c.4-4.2 2.5-6.4 5.6-6.4s5.2 2.2 5.6 6.4l-2.1.8H19Z" />
          <path d="M16.4 13.8h12.2" fill="none" />
          <circle cx="22.5" cy="8.1" r="1.2" fill={accent} stroke="none" />
          <DwarfAxe fill={fill} stroke={stroke} />
        </>
      ) : null}

      {piece === "r" ? (
        <>
          <path d="M16.2 6.7h3.3v2.4h2.7V6.7h2.6v2.4h2.7V6.7h1.9v7.1H16.2Z" />
          <path d="M17.6 13.5h9.8" fill="none" />
          <path d="M8.4 22.2h8v10h-8Z" />
          <path d="M10.4 23.8v6.8M14.4 23.8v6.8" fill="none" opacity={0.35} />
          <path d="M9.4 22.2h6v1.2h-6Z" fill={accent} stroke="none" />
        </>
      ) : null}

      {piece === "n" ? (
        <>
          <path d="M17.4 9.4c-2.7-1.1-4.4-.5-5.4.8 1.9.2 3.1 1.2 3.9 2.8" fill="none" />
          <path d="M27.6 9.4c2.7-1.1 4.4-.5 5.4.8-1.9.2-3.1 1.2-3.9 2.8" fill="none" />
          <path d="M17 12.4c.7-4 2.6-6.2 5.5-6.2s4.8 2.2 5.5 6.2l-2 .7h-7Z" />
          <path d="M17.4 12.9h10.2" fill="none" />
          <DwarfAxe fill={fill} stroke={stroke} />
        </>
      ) : null}

      {piece === "b" ? (
        <>
          <path d="M22.5 4.6c2.7 3.6 4 6.5 4 9 0 2.2-1.6 3.8-4 3.8s-4-1.6-4-3.8c0-2.5 1.3-5.4 4-9Z" />
          <path d="M22.5 6.4v8.3M20.7 8.8h3.6" fill="none" opacity={0.5} />
          <path d="M10.8 35.2 13.2 14.8" fill="none" strokeWidth={1.5} />
          <circle cx="13.2" cy="13" r="2.4" fill={accent} />
          <path d="M17.1 16.3c.1 4.6 1.9 8.7 5.4 10.2 3.5-1.5 5.3-5.6 5.4-10.2-2 1.1-8.8 1.1-10.8 0Z" fill={beard} />
        </>
      ) : null}

      {piece === "q" ? (
        <>
          <path d="M16.2 12.4 18.8 6l2.2 3.1L22.5 4l1.5 5.1L26.2 6l2.6 6.4Z" fill={accent} />
          <path d="M17.2 13.2h10.6" fill="none" />
          <path d="M16.8 15c.1 5.5 1.8 10.5 5.7 12.1 3.9-1.6 5.6-6.6 5.7-12.1-2.2 1.2-9.2 1.2-11.4 0Z" fill={beard} />
          <path d="M19.8 20.2c0 2 .3 3.8 1.2 5.6M25.2 20.2c0 2-.3 3.8-1.2 5.6" fill="none" opacity={0.45} />
          <circle cx="20.4" cy="27" r="0.9" fill={accent} stroke="none" />
          <circle cx="24.6" cy="27" r="0.9" fill={accent} stroke="none" />
          <DwarfScepter fill={fill} stroke={stroke} accent={accent} />
        </>
      ) : null}

      {piece === "k" ? (
        <>
          <path d="M16.8 12.3 15.8 5.3l3.4 2.9L22.5 3.4l3.1 4.8 3.4-2.9-1 7Z" fill={accent} />
          <path d="M17.2 13h10.6" fill="none" />
          <path d="M16.6 15c.1 6.1 1.9 11.5 5.9 13.2 4-1.7 5.8-7.1 5.9-13.2-2.3 1.2-9.5 1.2-11.8 0Z" fill={beard} />
          <path d="M19.7 20.5c0 2.2.4 4.2 1.3 6.2M25.3 20.5c0 2.2-.4 4.2-1.3 6.2" fill="none" opacity={0.45} />
          <DwarfHammer fill={fill} stroke={stroke} accent={accent} />
        </>
      ) : null}

      {piece !== "b" && piece !== "q" && piece !== "k" ? (
        <path d="M17.1 16.2c.1 4.3 1.8 8 5.4 9.5 3.6-1.5 5.3-5.2 5.4-9.5-2 1.1-8.8 1.1-10.8 0Z" fill={beard} />
      ) : null}

      <path d="M10.9 38.4h23.2l1.1 3c.2.6-.2 1.2-.9 1.2H10.8c-.7 0-1.1-.6-.9-1.2Z" />
    </g>
  );
}

function DwarfBody({
  fill,
  stroke,
  accent,
}: {
  fill: string;
  stroke: string;
  accent: string;
}) {
  return (
    <>
      <circle cx="22.5" cy="15" r="5.2" fill={fill} stroke={stroke} />
      <circle cx="20.6" cy="14.2" r="0.55" fill={stroke} stroke="none" />
      <circle cx="24.4" cy="14.2" r="0.55" fill={stroke} stroke="none" />
      <path d="M22.5 15.2 22.2 16.8 23.2 16.8" fill="none" strokeWidth={0.9} />
      <path
        d="M14.7 37.8c-.3-6 1.2-9.9 4.5-11.9l2.2-1.3h3.1l2.2 1.3c3.3 2 4.8 5.9 4.5 11.9Z"
        fill={fill}
        stroke={stroke}
      />
      <path d="M17.7 30.2h9.6" fill="none" opacity={0.4} />
      <rect x="21.2" y="28.7" width="2.6" height="3" rx="0.5" fill={accent} stroke="none" />
    </>
  );
}

function DwarfAxe({ fill, stroke }: { fill: string; stroke: string }) {
  return (
    <>
      <path d="M31.2 35.8 37.6 16.2" fill="none" strokeWidth={1.7} />
      <path
        d="M35.8 18.2c2.5-2.8 5.2-3.5 8.2-2.1l-2.4 3.5c-1.4-.7-2.8-.6-4.4.5Z"
        fill={fill}
        stroke={stroke}
      />
      <path d="M36.4 17.2 34.9 24.1" fill="none" opacity={0.5} strokeWidth={0.9} />
    </>
  );
}

function DwarfScepter({
  fill,
  stroke,
  accent,
}: {
  fill: string;
  stroke: string;
  accent: string;
}) {
  return (
    <>
      <path d="M33.2 36 38 12.6" fill="none" strokeWidth={1.5} />
      <path d="M36.2 11.1h3.9v2.4h-3.9Z" fill={fill} stroke={stroke} />
      <circle cx="38.2" cy="9.8" r="2.2" fill={accent} stroke={stroke} strokeWidth={0.8} />
    </>
  );
}

function DwarfHammer({
  fill,
  stroke,
  accent,
}: {
  fill: string;
  stroke: string;
  accent: string;
}) {
  return (
    <>
      <path d="M31.2 36.2 37.4 15.8" fill="none" strokeWidth={1.7} />
      <path d="M33.6 11.7h9.2l1.2 5h-9.2Z" fill={fill} stroke={stroke} />
      <path d="M35.7 11.7v5M40.8 11.7v5" fill="none" opacity={0.4} strokeWidth={0.8} />
      <circle cx="38.4" cy="14.2" r="1.1" fill={accent} stroke="none" />
    </>
  );
}

function Pawn(props: ShapeProps) {
  return (
    <g {...props}>
      <path d="M22.5 8.8c3.1 0 5.6 2.5 5.6 5.6 0 1.7-.7 3.2-1.9 4.2.5 3.4 1.6 7.4 4.1 10.8 1.7 2.3 3.2 4.1 4.2 5.5.9 1.2 0 2.9-1.5 2.9H12.2c-1.5 0-2.4-1.7-1.5-2.9 1-1.4 2.5-3.2 4.2-5.5 2.5-3.4 3.6-7.4 4.1-10.8-1.2-1-1.9-2.5-1.9-4.2 0-3.1 2.3-5.6 5.4-5.6Z" />
      <path
        d="M15.7 28.6c4.1 1.4 9.5 1.4 13.6 0"
        fill="none"
        strokeWidth={props.strokeWidth * 0.8}
        opacity={0.6}
      />
    </g>
  );
}

function Rook(props: ShapeProps) {
  return (
    <g {...props}>
      <path d="M10.5 10.6h5.9v4.2h4V10.6h4.2v4.2h4V10.6h5.9v9.2l-2.3 3.1-1.2 8.5H14L12.8 22.9l-2.3-3.1Z" />
      <path d="M13.8 31.2h17.8l1.7 3.9c.3.8-.2 1.7-1.1 1.7H13.2c-.9 0-1.4-.9-1.1-1.7Z" />
      <path
        d="M15.8 18.2h13.8"
        fill="none"
        opacity={0.45}
        strokeWidth={props.strokeWidth * 0.8}
      />
    </g>
  );
}

function Knight(props: ShapeProps) {
  return (
    <g {...props}>
      <path d="M13.4 36c-.4-3.5.6-6.9 3.1-9.3l7.2-6.8-1.5-4.2-4.3 4.1-2.2-2.2 3.9-6.2c1.4-2.2 3.3-3.4 5.7-3.6l2.6-2.6 1.2 2.9c3.4 1.2 5.2 4 4.7 7.8l-1.6 11.8-1.4 8.3Z" />
      <circle cx="24.2" cy="12.6" r="0.9" fill={props.stroke} stroke="none" />
      <path
        d="M29.8 9.7c1.9 1 3 2.7 3.2 4.8.2 1.6-.2 3.4-.9 5.4M17.7 20.1l2.3 1.9"
        fill="none"
        opacity={0.45}
        strokeWidth={props.strokeWidth * 0.8}
      />
    </g>
  );
}

function Bishop(props: ShapeProps) {
  return (
    <g {...props}>
      <circle cx="22.5" cy="7.4" r="2.1" />
      <path d="M22.5 10.2c-5.5 4.2-8.6 8.8-8.6 12.8 0 2.9 2.2 5.1 5.4 5.7h6.4c3.2-.6 5.4-2.8 5.4-5.7 0-4-3.1-8.6-8.6-12.8Z" />
      <path d="M18.3 30.4h8.4l-1 3.9h-6.4Z" />
      <path d="M13.2 34.3h18.6c1.3 0 2.3 1 2.3 2.3v0.5H10.9v-0.5c0-1.3 1-2.3 2.3-2.3Z" />
      <path
        d="M22.5 15.7v9.1M18.4 20.2h8.2"
        fill="none"
        opacity={0.5}
        strokeWidth={props.strokeWidth * 0.8}
      />
    </g>
  );
}

function Queen(props: ShapeProps) {
  return (
    <g {...props}>
      <circle cx="11.2" cy="12.4" r="1.65" />
      <circle cx="17" cy="8.5" r="1.65" />
      <circle cx="22.5" cy="7.1" r="1.65" />
      <circle cx="28" cy="8.5" r="1.65" />
      <circle cx="33.8" cy="12.4" r="1.65" />
      <path d="M10.5 14.8 14.4 28c4.8 2 11.4 2 16.2 0l3.9-13.2-6 6.5-3.5-10.2-2.5 8.7-2.5-8.7-3.5 10.2Z" />
      <path d="M15 28.2h15l1 5.2H14Z" />
      <path d="M13 33.2h19c1.4 0 2.5 1.1 2.5 2.5v0.5H10.5v-0.5c0-1.4 1.1-2.5 2.5-2.5Z" />
      <path
        d="M15.6 18.2h13.8"
        fill="none"
        opacity={0.35}
        strokeWidth={props.strokeWidth * 0.8}
      />
    </g>
  );
}

function King(props: ShapeProps) {
  return (
    <g {...props}>
      <path d="M21 3.8h3v4.3h4.2v3H24v4.2h-3v-4.2h-4.2v-3H21Z" />
      <path d="M22.5 13.8c3.2 0 6 1.6 7.6 4.3l3.8 8.1c1.2 2.5-.6 5.3-3.3 5.3H14.4c-2.7 0-4.5-2.8-3.3-5.3l3.8-8.1c1.6-2.7 4.3-4.3 7.6-4.3Z" />
      <path d="M14.4 30.9h16.2l1.2 5.3H13.2Z" />
      <path
        d="M17.4 18.9c1.7-1.7 3.4-2.4 5.1-2.4s3.4.7 5.1 2.4M18.1 27.1h8.8"
        fill="none"
        opacity={0.45}
        strokeWidth={props.strokeWidth * 0.8}
      />
    </g>
  );
}
