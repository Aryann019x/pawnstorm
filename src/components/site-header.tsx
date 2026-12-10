"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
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
  return <HeaderNavigation key={pathname} pathname={pathname} />;
}

function HeaderNavigation({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header sticky top-0 z-40">
      <div className="shell flex h-[70px] items-center justify-between gap-5">
        <Wordmark />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn("nav-link", active && "nav-link-active")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/play"
            className="pixel-btn pixel-btn-primary pixel-btn-sm"
            aria-current={pathname === "/play" ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            Play
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-10 w-10 items-center justify-center border-2 border-ink/30 bg-card"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div id="mobile-navigation" hidden={!open} className="border-t-2 border-ink/15 bg-paper py-3 md:hidden">
        <nav className="shell flex flex-col gap-1" aria-label="Mobile">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn("nav-link py-3", active && "nav-link-active")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
