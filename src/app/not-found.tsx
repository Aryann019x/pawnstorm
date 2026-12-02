import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ChessPiece } from "@/components/chess-piece";

export default function NotFound() {
  return (
    <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <div
        className="flex h-24 w-24 items-center justify-center rounded-full p-7"
        style={{ backgroundColor: "var(--board-light)" }}
      >
        <ChessPiece piece="n" color="b" />
      </div>
      <p className="eyebrow mt-6 text-ink-soft">404</p>
      <h1 className="display mt-2 text-5xl tracking-[-0.03em]">That square is empty.</h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
        The page you were looking for isn&apos;t here. The board is still set up
        though.
      </p>
      <div className="mt-7 flex gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-pine px-5 py-3 text-sm font-semibold text-paper hover:bg-pine-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          Back home
        </Link>
        <Link
          href="/play"
          className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold hover:border-ink/40"
        >
          Play a game
        </Link>
      </div>
    </div>
  );
}
