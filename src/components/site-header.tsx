"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";
import { Wordmark } from "./brand";
import { cn } from "@/lib/format";

const NAV = [
  { href: "/play", label: "Play" },
  { href: "/analysis", label: "Analysis" },
  { href: "/stats", label: "Stats" },
  { href: "/themes", label: "Themes" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/95 backdrop-blur-sm">
      <div className="shell flex h-[74px] items-center justify-between gap-6">
        <Wordmark />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "text-ink"
                    : "text-ink-soft hover:bg-paper-deep/60 hover:text-ink",
                )}
              >
                {item.label}
                {active ? (
                  <span className="absolute inset-x-4 -bottom-[3px] h-[2px] rounded bg-clay" />
                ) : null}
              </Link>
            );
          })}
          <Link
            href="/play"
            className="ml-3 inline-flex items-center gap-2 rounded-full bg-pine px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-pine-dark"
          >
            Start a game
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
          </Link>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/play"
            className="inline-flex items-center gap-1.5 rounded-full bg-pine px-4 py-2 text-sm font-semibold text-paper"
          >
            Play
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-ink/10 bg-paper px-4 py-3 md:hidden">
          <nav className="shell flex flex-col" aria-label="Mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-3 text-sm font-semibold",
                  pathname === item.href
                    ? "bg-paper-deep/70 text-ink"
                    : "text-ink-soft",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
