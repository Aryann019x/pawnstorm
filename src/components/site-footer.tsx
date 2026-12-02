import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PawnMark } from "./brand";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink/10">
      <div className="shell py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <PawnMark />
              <span className="display text-2xl leading-none">pawnstorm</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-soft">
              A chess app with nothing to sell you. Play, analyse, and keep
              your rating, all in the browser.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-pine" />
              Free forever. No account.
            </p>
          </div>

          <div>
            <p className="eyebrow text-ink-soft">The app</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/play" className="hover:text-clay">
                  Play a game
                </Link>
              </li>
              <li>
                <Link href="/analysis" className="hover:text-clay">
                  Analysis board
                </Link>
              </li>
              <li>
                <Link href="/stats" className="hover:text-clay">
                  Your stats
                </Link>
              </li>
              <li>
                <Link href="/themes" className="hover:text-clay">
                  Theme studio
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow text-ink-soft">The project</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="https://github.com/Aryann019x/pawnstorm"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-clay"
                >
                  Source code
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Aryann019x/pawnstorm/blob/main/LICENSE"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-clay"
                >
                  MIT license
                </a>
              </li>
              <li>
                <a
                  href="https://stockfishchess.org"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-clay"
                >
                  Stockfish (GPLv3)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="rule mt-10 flex flex-col gap-3 pt-5 text-xs text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Pawnstorm. Built by a chess player, not a company.</p>
          <p className="font-mono">1.e4 e5 2.Nf3 Nc6 3.Bb5</p>
        </div>
      </div>
    </footer>
  );
}
