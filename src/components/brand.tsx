import Link from "next/link";
import { cn } from "@/lib/format";

export function PawnMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("h-8 w-8", className)}
    >
      <rect width="32" height="32" rx="9" fill="#224a37" />
      <circle cx="16" cy="9.4" r="3.4" fill="#ede4d0" />
      <path
        d="M13.1 14.1h5.8c-.5 2.3-.1 4.4 1.1 6.3l1.5 2.5H10.5l1.5-2.5c1.2-1.9 1.6-4 1.1-6.3Z"
        fill="#ede4d0"
      />
      <rect x="9.4" y="24" width="13.2" height="2.7" rx="1.35" fill="#ede4d0" />
      <circle cx="24.9" cy="8.1" r="1.7" fill="#deeba0" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-sm text-ink",
        className,
      )}
      aria-label="Pawnstorm home"
    >
      <PawnMark className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className="display pt-1 text-[1.7rem] leading-none tracking-[-0.04em]">
        pawnstorm
      </span>
    </Link>
  );
}
