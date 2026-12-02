import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  CornerDownRight,
  Sparkles,
} from "lucide-react";
import { ChessBoard } from "@/components/chess-board";
import { ChessPiece } from "@/components/chess-piece";
import { PawnMark } from "@/components/brand";

const HERO_FEN =
  "r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5";

const RATING_POINTS = [
  [0, 80],
  [36, 74],
  [72, 82],
  [108, 68],
  [144, 60],
  [180, 66],
  [216, 50],
  [252, 41],
  [288, 47],
  [324, 28],
  [360, 18],
];

const FEATURES = [
  {
    number: "01",
    title: "Play a real opponent",
    copy: "Six engine levels, from forgiving to full-strength Stockfish. Real clocks, increments, and rated games when you want the pressure.",
    href: "/play",
    link: "Set up a game",
    piece: "n" as const,
  },
  {
    number: "02",
    title: "Analyse without a cap",
    copy: "Top-three engine lines, best-move arrows, and an eval bar. Paste a PGN or FEN and pick any position apart.",
    href: "/analysis",
    link: "Open the board",
    piece: "b" as const,
  },
  {
    number: "03",
    title: "Ratings with receipts",
    copy: "Separate Elo ratings for bullet, blitz, and rapid. Every game changes something. The chart keeps the full story.",
    href: "/stats",
    link: "See your stats",
    piece: "r" as const,
  },
  {
    number: "04",
    title: "It stays yours",
    copy: "No account and no database. Your games and ratings live in your browser, and export as PGN whenever you like.",
    href: "/play",
    link: "Start playing",
    piece: "p" as const,
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="shell grid items-center gap-14 pb-16 pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="relative z-10">
            <p className="rise inline-flex items-center gap-2 rounded-full border border-ink/20 bg-card/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-clay" />
              Free, not freemium
            </p>

            <h1 className="display rise mt-7 text-[clamp(3.5rem,7vw,6.2rem)] leading-[0.92] tracking-[-0.045em]">
              The whole game.
              <span className="block italic text-pine">Not a demo.</span>
            </h1>

            <p className="rise-late mt-7 max-w-[540px] text-[1.05rem] leading-relaxed text-ink-soft sm:text-lg">
              A complete chess app with a strong engine, honest analysis, and
              proper Elo ratings. No ads, no premium tier, no account. Just
              chess, the way it should be.
            </p>

            <div className="rise-late mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/play"
                className="group inline-flex items-center gap-2.5 rounded-full bg-pine px-6 py-3.5 text-sm font-semibold text-paper transition-colors hover:bg-pine-dark"
              >
                Play a game
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/analysis"
                className="inline-flex items-center gap-2.5 rounded-full border border-ink/25 bg-card/40 px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink/45 hover:bg-card"
              >
                Analyse a position
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rise-late mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-pine" strokeWidth={2.5} />
                No sign-up
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-pine" strokeWidth={2.5} />
                Stockfish in your browser
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-pine" strokeWidth={2.5} />
                Open source
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px] lg:pl-4">
            <div className="absolute -left-4 top-12 hidden h-[68%] w-px bg-ink/15 lg:block" />
            <div className="absolute -left-8 top-12 hidden font-mono text-[9px] uppercase tracking-[0.2em] text-ink-soft/60 [writing-mode:vertical-rl] lg:block">
              Légal–Saint Brie · Paris, 1750
            </div>

            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <span className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-card px-3 py-1.5 text-[10px] font-semibold shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-pine" />
                Stockfish inside
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-soft">
                Runs locally
              </span>
            </div>

            <div className="rise-late relative">
              <ChessBoard
                fen={HERO_FEN}
                orientation="w"
                interactive={false}
                arrows={[{ from: "f3", to: "e5" }]}
                lastMove={{ from: "c8", to: "g4" }}
              />
            </div>

            <div className="mt-4 rounded-xl border border-ink/20 bg-card p-4 shadow-[0_18px_40px_-32px_rgba(24,34,27,0.6)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink-soft">
                    The finish
                  </p>
                  <p className="mt-1.5 font-mono text-[12px] font-medium leading-relaxed sm:text-[13px]">
                    5. Nxe5! Bxd1 6. Bxf7+ Ke7 7. Nd5#
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold text-[color:var(--color-lime-ink)]">
                  Mate in 2
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                The bishop takes the queen. It doesn&apos;t save Black.
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-2.5 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-soft">
                <span>Légal–Saint Brie · Paris, 1750</span>
                <span>A queen sacrifice</span>
              </div>
            </div>
          </div>
        </div>

        <div className="shell">
          <div className="grid gap-5 border-y border-ink/15 py-6 sm:grid-cols-3 sm:gap-0">
            {[
              ["Six", "engine levels, one open source engine"],
              ["Three", "rated time controls with real Elo"],
              ["Zero", "ads, paywalls, or accounts"],
            ].map(([stat, label], index) => (
              <div
                key={stat}
                className={
                  index > 0
                    ? "sm:border-l sm:border-ink/15 sm:pl-8"
                    : "sm:pr-8"
                }
              >
                <p className="display text-3xl leading-none">{stat}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shell pt-20 sm:pt-28">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-ink-soft">The actual app</p>
            <h2 className="display mt-3 text-4xl leading-[1.02] tracking-[-0.03em] sm:text-5xl">
              A full chess app.
              <br />
              Not a funnel.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
            Play, review, and improve without bumping into a paywall halfway
            through. Everything below is available from the first click.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {FEATURES.map((feature) => (
            <article
              key={feature.number}
              className="card-surface group rounded-2xl p-6 transition-colors hover:border-ink/30 sm:p-7"
            >
              <div className="flex items-start justify-between">
                <span className="font-mono text-[11px] tracking-[0.14em] text-ink-soft">
                  {feature.number}
                </span>
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-xl p-2.5"
                  style={{ backgroundColor: "var(--board-light)" }}
                >
                  <ChessPiece piece={feature.piece} color="b" />
                </span>
              </div>
              <h3 className="mt-8 text-xl font-semibold tracking-[-0.015em]">
                {feature.title}
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
                {feature.copy}
              </p>
              <Link
                href={feature.href}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-pine transition-colors hover:text-clay"
              >
                {feature.link}
                <CornerDownRight className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>

        <Link
          href="/themes"
          className="card-surface group mt-4 grid gap-6 rounded-2xl p-6 transition-colors hover:border-ink/30 md:grid-cols-[0.8fr_1.2fr] md:items-center sm:p-7"
        >
          <div className="grid grid-cols-3 gap-2">
            {[
              ["#08130c", "#c8dfa3", "#3c6548", "#a3e635"],
              ["#080711", "#262444", "#3d2c63", "#ff4d9d"],
              ["#f3eee2", "#eae0c9", "#57765b", "#224a37"],
            ].map((palette, index) => (
              <div
                key={palette[0]}
                className="overflow-hidden rounded-lg border border-ink/15"
              >
                <div className="grid grid-cols-2 grid-rows-2">
                  {palette.map((color) => (
                    <span
                      key={color}
                      className="aspect-square"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <p className="border-t border-ink/10 px-2 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
                  {index === 0 ? "Pixel Grove" : index === 1 ? "Arcade" : "Pawnstorm"}
                </p>
              </div>
            ))}
          </div>
          <div>
            <p className="eyebrow text-ink-soft">05 / the paint shop</p>
            <h3 className="mt-2 text-xl font-semibold tracking-[-0.015em]">
              Paint it however you like.
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
              Pixel pieces, CRT palettes, serif or 8-bit type, custom boards, and
              your own background. Pixel Grove is the house default. Nothing is
              behind a paywall.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-pine transition-colors group-hover:text-clay">
              Open the theme studio
              <CornerDownRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      </section>

      <section className="shell pt-20 sm:pt-28">
        <div className="overflow-hidden rounded-[1.75rem] bg-pine text-paper">
          <div className="grid lg:grid-cols-[1.02fr_0.98fr]">
            <div className="p-7 sm:p-10 lg:p-14">
              <p className="eyebrow text-lime/90">Analysis, uncapped</p>
              <h2 className="display mt-4 text-4xl leading-[1.02] tracking-[-0.03em] text-paper sm:text-5xl">
                The engine doesn&apos;t
                <br />
                clock out.
              </h2>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-paper/70 sm:text-base">
                Stockfish runs locally in your browser, so there is no daily
                analysis limit and no &quot;deep review&quot; to buy. Open any
                position, follow every line, and see exactly what you missed.
              </p>

              <ul className="mt-7 space-y-3.5 text-sm">
                {[
                  "Three engine lines with depth and evaluation",
                  "Best-move arrows and a live eval bar",
                  "PGN and FEN import, plus full game review",
                  "Your games never leave your device",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lime text-[color:var(--color-lime-ink)]">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <span className="text-paper/85">{item}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/analysis"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-[color:var(--color-lime-ink)] transition-opacity hover:opacity-90"
              >
                Try the analysis board
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative flex items-center p-5 sm:p-8 lg:p-10">
              <div className="w-full rotate-[-0.6deg] rounded-xl border border-ink/20 bg-paper p-5 text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.55)] sm:p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-pine" />
                    <span className="text-sm font-semibold">Engine analysis</span>
                  </div>
                  <span className="rounded-full border border-ink/15 px-2.5 py-1 font-mono text-[10px] text-ink-soft">
                    depth 22
                  </span>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-ink-soft">
                    <span>White</span>
                    <span className="font-semibold text-ink">+1.8</span>
                    <span>Black</span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--board-frame)" }}
                  >
                    <div
                      className="h-full w-[66%] rounded-full"
                      style={{ backgroundColor: "var(--piece-light)" }}
                    />
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  {[
                    ["1", "+1.8", "Nxe5 Bxd1 Bxf7+ Ke7 Nd5#"],
                    ["2", "+1.2", "Nd5 Nxd5 Bxd5 Qd7"],
                    ["3", "+0.7", "d4 exd4 Nxd4 Nxd4 Qxd4"],
                  ].map(([rank, evalScore, line], index) => (
                    <div
                      key={rank}
                      className={
                        index === 0
                          ? "rounded-lg border border-pine/25 bg-pine/[0.07] px-3 py-2.5"
                          : "rounded-lg px-3 py-2.5"
                      }
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={
                            index === 0
                              ? "flex h-5 w-5 shrink-0 items-center justify-center rounded bg-pine font-mono text-[10px] text-paper"
                              : "flex h-5 w-5 shrink-0 items-center justify-center rounded bg-paper-deep font-mono text-[10px] text-ink-soft"
                          }
                        >
                          {rank}
                        </span>
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-medium">{line}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-ink-soft">
                            {evalScore} · best move Nxe5
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-ink/10 pt-4 text-[11px] text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-pine" />
                    Local engine
                  </span>
                  <span>0 of ∞ reviews used</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="shell grid items-center gap-10 pt-20 sm:pt-28 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
        <div className="order-2 lg:order-1">
          <div className="card-surface rounded-2xl p-5 sm:p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-ink-soft">Your rapid rating</p>
                <div className="mt-1 flex items-end gap-2.5">
                  <p className="display text-5xl leading-none">1,184</p>
                  <span className="mb-1 rounded-full bg-pine/10 px-2 py-1 font-mono text-[10px] font-semibold text-pine">
                    +16
                  </span>
                </div>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-paper-deep">
                <BarChart3 className="h-5 w-5 text-pine" />
              </span>
            </div>

            <div className="mt-6 flex gap-1.5">
              {["Bullet", "Blitz", "Rapid"].map((tab) => (
                <span
                  key={tab}
                  className={
                    tab === "Rapid"
                      ? "rounded-full bg-ink px-3 py-1.5 text-[11px] font-semibold text-paper"
                      : "rounded-full px-3 py-1.5 text-[11px] font-medium text-ink-soft"
                  }
                >
                  {tab}
                </span>
              ))}
            </div>

            <div className="mt-6 overflow-hidden rounded-xl border border-ink/10 bg-paper p-4">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                <span>Last 12 rated games</span>
                <span>60% wins</span>
              </div>
              <svg viewBox="0 0 360 110" className="mt-3 h-auto w-full">
                <defs>
                  <linearGradient id="rating-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-pine)" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="var(--color-pine)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[20, 50, 80].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="360"
                    y2={y}
                    stroke="var(--color-ink)"
                    strokeOpacity="0.08"
                    strokeDasharray="3 4"
                  />
                ))}
                <path
                  d={`M ${RATING_POINTS.map(([x, y]) => `${x},${y}`).join(" L ")} L 360,110 L 0,110 Z`}
                  fill="url(#rating-fill)"
                />
                <polyline
                  points={RATING_POINTS.map(([x, y]) => `${x},${y}`).join(" ")}
                  fill="none"
                  stroke="var(--color-pine)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {RATING_POINTS.slice(-1).map(([x, y]) => (
                  <g key={`${x}-${y}`}>
                    <circle
                      cx={x - 4}
                      cy={y}
                      r="5"
                      fill="var(--color-card)"
                      stroke="var(--color-pine)"
                      strokeWidth="2.5"
                    />
                  </g>
                ))}
              </svg>
              <div className="mt-2 grid grid-cols-3 divide-x divide-ink/10 text-center">
                {[
                  ["18", "wins"],
                  ["7", "draws"],
                  ["6", "losses"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <p className="font-mono text-sm font-medium">{value}</p>
                    <p className="text-[10px] text-ink-soft">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <p className="eyebrow text-ink-soft">Your rating, not ours</p>
          <h2 className="display mt-3 text-4xl leading-[1.02] tracking-[-0.03em] sm:text-5xl">
            Ratings with
            <br />
            receipts.
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-base">
            Every rated game updates an Elo for its time control using a proper
            K-factor. Beat someone above you and the number moves more. Lose to
            someone below you and it stings. That is the point.
          </p>
          <div className="mt-7 space-y-4 border-t border-ink/15 pt-6">
            {[
              [
                "Separate pools",
                "Bullet, blitz, and rapid each get their own rating and history.",
              ],
              [
                "Real math",
                "Standard Elo with expected score and a K-factor that settles as you play.",
              ],
              [
                "A useful review",
                "Engine-checked accuracy, blunders, mistakes, and inaccuracies after each game.",
              ],
            ].map(([title, copy]) => (
              <div key={title} className="flex gap-3.5">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-clay" />
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">
                    {copy}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="why-free" className="shell pt-20 sm:pt-28">
        <div className="grid gap-8 border-t border-ink/15 pt-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <p className="eyebrow text-ink-soft">The honest bit</p>
            <h2 className="display mt-3 text-4xl leading-[1.02] tracking-[-0.03em] sm:text-5xl">
              Why it&apos;s free
            </h2>
            <div className="mt-6 flex items-center gap-3">
              <PawnMark className="h-9 w-9" />
              <div>
                <p className="text-sm font-semibold">Aryan</p>
                <p className="text-xs text-ink-soft">Made Pawnstorm</p>
              </div>
            </div>
          </div>
          <div className="max-w-2xl">
            <p className="display text-[clamp(1.5rem,2.6vw,2.15rem)] leading-[1.25] tracking-[-0.02em]">
              &ldquo;I wanted a chess app that didn&apos;t stop me at the good
              part.&rdquo;
            </p>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-soft sm:text-base">
              <p>
                No subscription to unlock analysis. No ads between moves. No
                account to create. The engine is open source, the hosting is
                cheap, and everything runs in your browser. There is simply no
                reason to charge you.
              </p>
              <p>
                Pawnstorm is not a startup. It is a good chess app. Keep it
                bookmarked, play some games, and get better.
              </p>
            </div>
            <a
              href="https://github.com/Aryann019x/pawnstorm"
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-pine hover:text-clay"
            >
              Read the source
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section className="shell pt-20 sm:pt-28">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-ink px-6 py-12 text-paper sm:px-10 sm:py-16 lg:px-14">
          <div className="pointer-events-none absolute -bottom-16 -right-4 hidden h-[300px] w-[300px] rotate-[-8deg] opacity-[0.09] sm:block">
            <ChessPiece piece="k" color="w" />
          </div>
          <div className="relative z-10 max-w-2xl">
            <p className="eyebrow text-lime/80">No caveats</p>
            <h2 className="display mt-4 text-[clamp(2.8rem,5vw,4.6rem)] leading-[0.96] tracking-[-0.04em]">
              Your move.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-paper/65 sm:text-base">
              Pick a colour, choose a clock, and play. No card, no sign-up, no
              trial timer quietly running in the background.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/play"
                className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3.5 text-sm font-semibold text-[color:var(--color-lime-ink)] transition-opacity hover:opacity-90"
              >
                Start a game
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/stats"
                className="inline-flex items-center gap-2 rounded-full border border-paper/25 px-6 py-3.5 text-sm font-semibold text-paper transition-colors hover:border-paper/50 hover:bg-paper/5"
              >
                Check your rating
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
