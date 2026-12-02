import type { Metadata } from "next";
import { PlayClient } from "./play-client";

export const metadata: Metadata = {
  title: "Play chess",
  description:
    "Play a rated game against Stockfish at six levels, with real clocks and a live Elo rating.",
};

export default function PlayPage() {
  return <PlayClient />;
}
