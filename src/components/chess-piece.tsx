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
      ) : set === "staunton" || set === "facet" ? (
        <CarvedPiece piece={piece} style={set} fill={fill} stroke={stroke} />
      ) : set === "outline" ? (
        <>
          <ClassicPiece piece={piece} fill="none" stroke={stroke} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
          <ClassicPiece piece={piece} fill="none" stroke={fill} strokeWidth={1.9} strokeLinejoin="round" strokeLinecap="round" />
        </>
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

const CARVED_PIECES = {
  staunton: {
    base: "M12 32h21l3 4v3H9v-3Z",
    p: "M22.5 9a5.5 5.5 0 0 1 3 10.1c.2 4.4 2 8.8 6 12.9h-18c4-4.1 5.8-8.5 6-12.9A5.5 5.5 0 0 1 22.5 9Z",
    r: "M10 8h6v5h4V8h5v5h4V8h6v10l-5 4v10H15V22l-5-4Z",
    n: "m15 32 2-7 9-8-1-2-5 3-4 5-7-3 5-9 8-4 2-4 4 4c7 1 10 8 9 16l-3 9Z",
    b: "M22.5 6c-5 4-10 9-10 15 0 4 3 6 7 7l-3 4h12l-3-4c4-1 7-3 7-7 0-3-1-5-3-8l-6 8-3-2 6.5-9Z",
    q: "m10 10 7 8 5.5-13L28 18l7-8-4 15-3 3 4 4H13l4-4-3-3Z",
    k: "M20 4h5v5h5v4h-5v6c2-4 9-5 11 0 2 4-1 8-5 10l-1 3H15l-1-3c-4-2-7-6-5-10 2-5 9-4 11 0v-6h-5V9h5Z",
  },
  facet: {
    base: "M12 32h21l5 5-3 3H10l-3-3Z",
    p: "m22.5 9 8 7-3.5 8 5 8H13l5-8-3.5-8Z",
    r: "M9 8h7v5h4V8h5v5h4V8h7v10l-5 5v9H14v-9l-5-5Z",
    n: "m12 32 5-9 8-5-3-2-6 5-7-3 6-8 8-3 2-4 8 7 4 10-4 12Z",
    b: "m22.5 5 5 6-7 8 3 3 7-8 4 8-4 6-4 1 4 3h-16l4-3-4-1-4-6 4-8Z",
    q: "m8 10 9 6 5.5-11L28 16l9-6-4 15-5 3 5 4H12l5-4-5-3Z",
    k: "M20 4h5v5h5v5h-5v5l7-4 5 7-5 7-3 3H16l-3-3-5-7 5-7 7 4v-5h-5V9h5Z",
  },
} as const;

function CarvedPiece({
  piece,
  style,
  fill,
  stroke,
}: {
  piece: PieceSymbol;
  style: keyof typeof CARVED_PIECES;
  fill: string;
  stroke: string;
}) {
  const paths = CARVED_PIECES[style];
  return (
    <g
      fill={fill}
      stroke={stroke}
      strokeWidth="1.8"
      strokeLinejoin={style === "facet" ? "bevel" : "round"}
    >
      <path d={paths[piece]} />
      <path d={paths.base} />
      {style === "facet" && <path d="M12 35h21l2 2H10Z" fill={stroke} stroke="none" opacity=".45" />}
      {piece === "n" && <circle cx="22" cy="12.5" r="1.2" fill={stroke} stroke="none" />}
    </g>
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
