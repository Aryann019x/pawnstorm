import Link from "next/link";
import { cn } from "@/lib/format";

export function PawnMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={cn("h-8 w-8", className)}
    >
      <rect width="32" height="32" fill="#224a37" />
      <rect x="24" y="4" width="4" height="4" fill="#deeba0" />
      <rect x="12" y="3" width="8" height="9" fill="#ede4d0" />
      <rect x="12" y="13" width="8" height="2" fill="#ede4d0" />
      <rect x="8" y="15" width="16" height="7" fill="#ede4d0" />
      <rect x="4" y="22" width="24" height="6" fill="#ede4d0" />
      <rect x="16" y="6" width="2" height="2" fill="#224a37" />
      <rect x="4" y="28" width="24" height="1" fill="#163225" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex items-center gap-2.5 text-ink",
        className,
      )}
      aria-label="Pawnstorm home"
    >
      <PawnMark className="transition-transform duration-200 group-hover:-translate-y-0.5" />
      <span className="wordmark-text pt-1">pawnstorm</span>
    </Link>
  );
}
