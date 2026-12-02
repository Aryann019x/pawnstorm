import type { Metadata } from "next";
import { StatsClient } from "./stats-client";

export const metadata: Metadata = {
  title: "Your stats",
  description:
    "Your local chess ratings, results, accuracy, and recent games. Private by default.",
};

export default function StatsPage() {
  return <StatsClient />;
}
