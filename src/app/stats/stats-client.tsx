"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Download,
  Flame,
  Pencil,
  RotateCcw,
  Target,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { ChessPiece } from "@/components/chess-piece";
import {
  CATEGORY_LABELS,
  RATED_CATEGORIES,
  TIME_CONTROLS,
} from "@/lib/chess-data";
import {
  averageAccuracy,
  categoryRecord,
  currentStreak,
  loadProfile,
  ratingHistory,
  renameProfile,
  resetProfile,
  STORAGE_KEY,
} from "@/lib/profile";
import {
  cn,
  formatDate,
  formatDateShort,
  formatRating,
} from "@/lib/format";
import type { GameCategory, GameRecord, Profile, RatedCategory } from "@/lib/types";

type Filter = GameCategory | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All games" },
  ...RATED_CATEGORIES.map((category) => ({
    value: category as Filter,
    label: CATEGORY_LABELS[category],
  })),
  { value: "casual", label: "Casual" },
];

const CATEGORY_PIECE: Record<RatedCategory, "p" | "n" | "k"> = {
  bullet: "p",
  blitz: "n",
  rapid: "k",
};

function resultLabel(game: GameRecord): string {
  if (game.result === "win") return "Win";
  if (game.result === "loss") return "Loss";
  return "Draw";
}

function gameAccuracy(game: GameRecord): number | null {
  if (!game.review) return null;
  return game.playerColor === "w"
    ? game.review.whiteAccuracy
    : game.review.blackAccuracy;
}

function timeControlLabel(game: GameRecord): string {
  return (
    TIME_CONTROLS.find((control) => control.id === game.timeControlId)?.name ??
    game.timeControlId
  );
}

function RatingChart({
  history,
  rating,
}: {
  history: { rating: number; playedAt: number }[];
  rating: number;
}) {
  const width = 560;
  const height = 170;
  const pad = { left: 8, right: 8, top: 12, bottom: 12 };

  const values = history.length > 0 ? history.map((entry) => entry.rating) : [rating];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = Math.max(40, max - min);
  const low = min - spread * 0.2;
  const high = max + spread * 0.2;

  const points =
    history.length > 1
      ? history.map((entry, index) => ({
          x: pad.left + (index / (history.length - 1)) * (width - pad.left - pad.right),
          y:
            pad.top +
            (1 - (entry.rating - low) / (high - low)) *
              (height - pad.top - pad.bottom),
        }))
      : [
          { x: pad.left, y: height / 2 },
          { x: width - pad.right, y: height / 2 },
        ];

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `M ${points[0].x},${height} L ${points
    .map((point) => `${point.x},${point.y}`)
    .join(" L ")} L ${points[points.length - 1].x},${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label="Rating history chart"
    >
      <defs>
        <linearGradient id="stats-chart-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-pine)" stopOpacity="0.15" />
          <stop offset="100%" stopColor="var(--color-pine)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.2, 0.5, 0.8].map((position) => (
        <line
          key={position}
          x1={pad.left}
          x2={width - pad.right}
          y1={pad.top + position * (height - pad.top - pad.bottom)}
          y2={pad.top + position * (height - pad.top - pad.bottom)}
          stroke="var(--color-ink)"
          strokeOpacity="0.08"
          strokeDasharray="3 5"
        />
      ))}
      {history.length > 1 ? (
        <>
          <path d={area} fill="url(#stats-chart-fill)" />
          <polyline
            points={line}
            fill="none"
            stroke="var(--color-pine)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="5"
            fill="var(--color-card)"
            stroke="var(--color-pine)"
            strokeWidth="2.5"
          />
        </>
      ) : (
        <>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={height / 2}
            y2={height / 2}
            stroke="var(--color-pine)"
            strokeWidth="2"
            strokeDasharray="1 7"
            strokeLinecap="round"
          />
          <circle
            cx={width - pad.right}
            cy={height / 2}
            r="5"
            fill="var(--color-card)"
            stroke="var(--color-pine)"
            strokeWidth="2.5"
          />
        </>
      )}
    </svg>
  );
}

export function StatsClient() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [category, setCategory] = useState<RatedCategory>("rapid");
  const [filter, setFilter] = useState<Filter>("all");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [showReset, setShowReset] = useState(false);

  useEffect(() => {
    const loaded = loadProfile();
    setProfile(loaded);
    setNameDraft(loaded.name);
  }, []);

  const rating = profile?.ratings[category] ?? 800;
  const history = useMemo(
    () => (profile ? ratingHistory(profile, category) : []),
    [category, profile],
  );
  const lastRated = useMemo(
    () =>
      profile?.games.find(
        (game) =>
          game.category === category &&
          game.ratingDelta !== null &&
          game.mode === "ai",
      ) ?? null,
    [category, profile],
  );
  const filteredGames = useMemo(() => {
    if (!profile) return [];
    return filter === "all"
      ? profile.games
      : profile.games.filter((game) => game.category === filter);
  }, [filter, profile]);

  const overallRecord = profile
    ? categoryRecord(profile)
    : { wins: 0, losses: 0, draws: 0, total: 0 };
  const accuracy = profile ? averageAccuracy(profile) : null;
  const streak = profile ? currentStreak(profile) : 0;
  const peakRating = history.length > 0 ? Math.max(...history.map((entry) => entry.rating)) : rating;

  const winPct =
    overallRecord.total > 0
      ? (overallRecord.wins / overallRecord.total) * 100
      : 0;
  const drawPct =
    overallRecord.total > 0
      ? (overallRecord.draws / overallRecord.total) * 100
      : 0;

  function saveName() {
    if (!profile) return;
    const updated = renameProfile(profile, nameDraft);
    setProfile(updated);
    setNameDraft(updated.name);
    setEditingName(false);
  }

  function exportData() {
    if (!profile) return;
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pawnstorm-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function resetAll() {
    const fresh = resetProfile();
    setProfile(fresh);
    setNameDraft(fresh.name);
    setShowReset(false);
    setEditingName(false);
  }

  if (!profile) {
    return (
      <div className="shell py-14">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-paper-deep" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-36 animate-pulse rounded-2xl bg-paper-deep" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="shell pb-10 pt-10 sm:pt-14">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-ink-soft">Your numbers</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") saveName();
                    if (event.key === "Escape") {
                      setNameDraft(profile.name);
                      setEditingName(false);
                    }
                  }}
                  maxLength={24}
                  className="display w-[260px] max-w-full rounded-lg border border-ink/25 bg-card px-3 py-1 text-4xl outline-none focus:border-pine"
                  aria-label="Your display name"
                />
                <button
                  type="button"
                  onClick={saveName}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-pine text-paper"
                  aria-label="Save name"
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(profile.name);
                    setEditingName(false);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 text-ink-soft"
                  aria-label="Cancel name change"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <h1 className="display text-[clamp(2.8rem,5vw,4.4rem)] leading-[0.95] tracking-[-0.04em]">
                  {profile.name}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(profile.name);
                    setEditingName(true);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 text-ink-soft transition-colors hover:border-ink/35 hover:text-ink"
                  aria-label="Edit display name"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Playing since {formatDate(profile.joinedAt)} ·{" "}
            {profile.games.length === 1 ? "1 game" : `${profile.games.length} games`} · stored on this device
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportData}
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold transition-colors hover:border-ink/40"
          >
            <Download className="h-3.5 w-3.5" />
            Export data
          </button>
          <button
            type="button"
            onClick={() => setShowReset(true)}
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold text-ink-soft transition-colors hover:border-clay/40 hover:text-clay"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-9 grid gap-4 sm:grid-cols-3">
        {RATED_CATEGORIES.map((item) => {
          const active = category === item;
          const itemHistory = ratingHistory(profile, item);
          const last = profile.games.find(
            (game) => game.category === item && game.ratingDelta !== null,
          );
          const delta = last?.ratingDelta ?? null;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                "relative overflow-hidden rounded-2xl border p-5 text-left transition-colors",
                active
                  ? "border-pine bg-pine text-paper"
                  : "border-ink/15 bg-card hover:border-ink/30",
              )}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p
                    className={cn(
                      "text-xs font-semibold",
                      active ? "text-paper/65" : "text-ink-soft",
                    )}
                  >
                    {CATEGORY_LABELS[item]}
                  </p>
                  <p className="display mt-2 text-4xl leading-none">
                    {formatRating(profile.ratings[item])}
                  </p>
                </div>
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl p-2"
                  style={{
                    backgroundColor:
                      active ? "var(--board-dark)" : "var(--board-light)",
                  }}
                >
                  <ChessPiece
                    piece={CATEGORY_PIECE[item]}
                    color={active ? "w" : "b"}
                  />
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between text-[11px]">
                <span className={active ? "text-paper/60" : "text-ink-soft"}>
                  {itemHistory.length} rated game{itemHistory.length === 1 ? "" : "s"}
                </span>
                {delta !== null ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                      active
                        ? "bg-lime/80 text-[color:var(--color-lime-ink)]"
                        : delta >= 0
                          ? "bg-pine/10 text-pine"
                          : "bg-clay/10 text-clay",
                    )}
                  >
                    {delta >= 0 ? "+" : ""}
                    {delta} last
                  </span>
                ) : (
                  <span className={active ? "text-paper/40" : "text-ink-soft/60"}>
                    No games yet
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <section className="card-surface rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-ink-soft">
                {CATEGORY_LABELS[category]} rating
              </p>
              <div className="mt-1 flex items-end gap-3">
                <p className="display text-5xl leading-none">{formatRating(rating)}</p>
                {lastRated?.ratingDelta !== null && lastRated?.ratingDelta !== undefined ? (
                  <span
                    className={cn(
                      "mb-1 rounded-full px-2 py-1 font-mono text-[10px] font-semibold",
                      lastRated.ratingDelta >= 0
                        ? "bg-pine/10 text-pine"
                        : "bg-clay/10 text-clay",
                    )}
                  >
                    {lastRated.ratingDelta >= 0 ? "+" : ""}
                    {lastRated.ratingDelta} last game
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-ink-soft">
              <span className="rounded-full bg-paper px-2.5 py-1">
                Peak {formatRating(peakRating)}
              </span>
              <span className="rounded-full bg-paper px-2.5 py-1">
                {history.length} {history.length === 1 ? "game" : "games"}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <RatingChart history={history} rating={rating} />
          </div>

          <div className="flex items-center justify-between text-[10px] text-ink-soft">
            <span>
              {history.length > 0 ? formatDateShort(history[0].playedAt) : "Today"}
            </span>
            <span>
              {history.length > 0
                ? `Latest ${formatDateShort(history[history.length - 1].playedAt)}`
                : "Play a rated game to start the line"}
            </span>
          </div>
        </section>

        <section className="card-surface rounded-2xl p-5 sm:p-6">
          <p className="text-xs font-semibold text-ink-soft">All games</p>
          <div className="mt-4 flex items-center gap-5">
            <div
              className="chart-donut relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--color-pine) 0 ${winPct}%, var(--color-moss) ${winPct}% ${winPct + drawPct}%, var(--color-clay) ${winPct + drawPct}% 100%)`,
              }}
            >
              <div className="chart-donut flex h-[84px] w-[84px] flex-col items-center justify-center rounded-full bg-card">
                <span className="display text-2xl leading-none">
                  {overallRecord.total > 0 ? Math.round(winPct) : 0}%
                </span>
                <span className="mt-1 text-[9px] uppercase tracking-[0.12em] text-ink-soft">
                  win rate
                </span>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2.5">
              {[
                ["Wins", overallRecord.wins, "bg-pine"],
                ["Draws", overallRecord.draws, "bg-moss"],
                ["Losses", overallRecord.losses, "bg-clay"],
              ].map(([label, value, color]) => (
                <div key={label as string} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-xs text-ink-soft">
                    <span className={`h-2 w-2 rounded-full ${color}`} />
                    {label}
                  </span>
                  <span className="font-mono text-xs font-semibold">{value}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-ink/10 pt-2.5">
                <span className="text-xs text-ink-soft">Total</span>
                <span className="font-mono text-xs font-semibold">
                  {overallRecord.total}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 divide-x divide-ink/10 rounded-xl bg-paper py-3">
            {[
              {
                label: "Streak",
                value: streak > 0 ? `${streak}W` : "–",
                icon: Flame,
              },
              {
                label: "Accuracy",
                value: accuracy !== null ? `${accuracy.toFixed(1)}%` : "–",
                icon: Target,
              },
              {
                label: "Peak",
                value: formatRating(peakRating),
                icon: TrendingUp,
              },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="px-3 text-center">
                <Icon className="mx-auto h-3.5 w-3.5 text-ink-soft" />
                <p className="mt-1 font-mono text-xs font-semibold">{value}</p>
                <p className="text-[9px] text-ink-soft">{label}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card-surface mt-4 overflow-hidden rounded-2xl">
        <div className="flex flex-col justify-between gap-3 border-b border-ink/10 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-pine" />
            <h2 className="text-sm font-semibold">Recent games</h2>
          </div>
          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors",
                  filter === option.value
                    ? "bg-ink text-paper"
                    : "text-ink-soft hover:bg-paper-deep",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {filteredGames.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div
              className="relative flex h-20 w-20 items-center justify-center rounded-full p-5"
              style={{ backgroundColor: "var(--board-light)" }}
            >
              <ChessPiece piece="p" color="b" />
              <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-lime text-[10px] font-semibold text-[color:var(--color-lime-ink)]">
                0
              </span>
            </div>
            <p className="mt-4 text-sm font-semibold">No games here yet</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-soft">
              Play a rated game and it will show up here with the rating change
              and a link to the full review.
            </p>
            <Link
              href="/play"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-pine px-5 py-2.5 text-xs font-semibold text-paper hover:bg-pine-dark"
            >
              Play your first game
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[1.4fr_0.6fr_0.6fr_0.6fr_0.5fr_40px] border-b border-ink/10 px-5 py-2.5 text-[10px] uppercase tracking-[0.1em] text-ink-soft sm:grid">
              <span>Opponent</span>
              <span>Result</span>
              <span>Rating</span>
              <span>Accuracy</span>
              <span>Date</span>
              <span />
            </div>
            <div className="divide-y divide-ink/10">
              {filteredGames.map((game) => {
                const delta = game.ratingDelta;
                const accuracyValue = gameAccuracy(game);
                return (
                  <div
                    key={game.id}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-paper/50 sm:grid-cols-[1.4fr_0.6fr_0.6fr_0.6fr_0.5fr_40px] sm:px-5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold">
                          {game.opponent?.label ?? "Stockfish"}
                        </span>
                        <span className="shrink-0 rounded bg-paper-deep px-1.5 py-0.5 font-mono text-[9px] text-ink-soft">
                          {CATEGORY_LABELS[game.category]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-ink-soft">
                        {timeControlLabel(game)} · {formatDate(game.playedAt)}
                        {game.ratingAfter !== null ? (
                          <span className="sm:hidden">
                            {" "}
                            · {formatRating(game.ratingAfter)}
                            {delta !== null
                              ? ` (${delta >= 0 ? "+" : ""}${delta})`
                              : ""}
                          </span>
                        ) : null}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "w-fit rounded-full px-2 py-1 text-[10px] font-semibold",
                        game.result === "win"
                          ? "bg-pine/10 text-pine"
                          : game.result === "loss"
                            ? "bg-clay/10 text-clay"
                            : "bg-paper-deep text-ink-soft",
                      )}
                    >
                      {resultLabel(game)}
                    </span>

                    <span className="hidden font-mono text-[11px] sm:block">
                      {game.ratingAfter !== null ? (
                        <>
                          {formatRating(game.ratingAfter)}
                          {delta !== null ? (
                            <span
                              className={cn(
                                "ml-1 text-[9px]",
                                delta >= 0 ? "text-pine" : "text-clay",
                              )}
                            >
                              {delta >= 0 ? "+" : ""}
                              {delta}
                            </span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-ink-soft">–</span>
                      )}
                    </span>

                    <span className="hidden font-mono text-[11px] sm:block">
                      {accuracyValue !== null ? (
                        `${accuracyValue.toFixed(1)}%`
                      ) : (
                        <span className="text-ink-soft">–</span>
                      )}
                    </span>

                    <span className="hidden text-[10px] text-ink-soft sm:block">
                      {formatDateShort(game.playedAt)}
                    </span>

                    <Link
                      href={`/analysis?game=${game.id}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
                      aria-label={`Analyse game against ${game.opponent?.label ?? "Stockfish"}`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-dashed border-ink/20 px-5 py-4 text-xs text-ink-soft sm:flex-row sm:items-center">
        <p className="max-w-2xl leading-relaxed">
          Everything here is stored in this browser under{" "}
          <span className="font-mono text-[10px]">{STORAGE_KEY}</span>. No account,
          no server copy. Export the JSON if you want a backup.
        </p>
        <Link
          href="/play"
          className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-pine hover:text-clay"
        >
          Play a game
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {showReset ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Reset all data"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowReset(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-ink/20 bg-card p-5 shadow-2xl">
            <p className="eyebrow text-clay">Careful</p>
            <h2 className="mt-2 text-xl font-semibold">
              Delete all ratings and games?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              This removes every game, review, and rating from this browser. It
              cannot be undone unless you exported a backup.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReset(false)}
                className="rounded-full px-4 py-2.5 text-xs font-semibold text-ink-soft hover:text-ink"
              >
                Keep my data
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="rounded-full bg-clay px-4 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
              >
                Delete everything
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
