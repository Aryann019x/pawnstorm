import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalysisClient } from "./analysis-client";

export const metadata: Metadata = {
  title: "Analysis board",
  description:
    "Paste a PGN or FEN and analyse any position with Stockfish. Three engine lines, best-move arrows, and a full game review.",
};

export default function AnalysisPage() {
  return (
    <Suspense
      fallback={
        <div className="shell py-24">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-paper-deep" />
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="aspect-square w-full animate-pulse rounded-2xl bg-paper-deep" />
            <div className="h-[480px] animate-pulse rounded-2xl bg-paper-deep" />
          </div>
        </div>
      }
    >
      <AnalysisClient />
    </Suspense>
  );
}
