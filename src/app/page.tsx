import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined, Palette, ScanSearch, Swords } from "lucide-react";
import { FeaturedGame } from "@/components/featured-game";

const destinations = [
  { href: "/play", title: "Play", description: "Practice against Stockfish or invite a friend to a private game.", icon: Swords },
  { href: "/analysis", title: "Analysis", description: "Explore a position or import a game from PGN.", icon: ScanSearch },
  { href: "/stats", title: "Stats", description: "Track your games and ratings across bullet, blitz, and rapid.", icon: ChartNoAxesCombined },
  { href: "/themes", title: "Themes", description: "Change the board, pieces, and palette.", icon: Palette },
];

export default function HomePage() {
  return (
    <div className="shell">
      <section className="grid items-center gap-10 border-b border-ink/15 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-20 lg:py-16">
        <div>
          <h1 className="display text-[clamp(3rem,6.4vw,6.1rem)] leading-[0.97] tracking-[-0.04em]">
            Your move.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft sm:text-lg">
            Play a friend or set your own pace against Stockfish. Review the
            game move by move when you&apos;re done.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/play" className="pixel-btn pixel-btn-primary">
              Play chess <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/analysis" className="pixel-btn pixel-btn-ghost">
              Analyse a game
            </Link>
          </div>
          <p className="mt-6 text-sm text-ink-soft">Free and open source. No account required.</p>
        </div>
        <FeaturedGame />
      </section>

      <nav aria-label="Explore Pawnstorm" className="grid gap-px overflow-hidden border border-ink/15 bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
        {destinations.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group block bg-card p-5 transition-colors hover:bg-paper-deep focus-visible:-outline-offset-2 sm:p-6"
          >
            <div className="flex items-center gap-2.5">
              <Icon className="size-4 text-pine" aria-hidden="true" />
              <h2 className="text-sm font-bold">{title}</h2>
              <ArrowRight className="ml-auto size-4 text-pine transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{description}</p>
          </Link>
        ))}
      </nav>
    </div>
  );
}
