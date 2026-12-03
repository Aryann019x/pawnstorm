"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Check,
  ImagePlus,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  Shuffle,
  Skull,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import { ChessBoard } from "@/components/chess-board";
import { ChessPiece } from "@/components/chess-piece";
import { useTheme } from "@/components/theme-provider";
import {
  BACKGROUND_OPTIONS,
  BUILT_IN_THEMES,
  DIMENSION_OPTIONS,
  FONT_OPTIONS,
  PIECE_OPTIONS,
  fontStacks,
  type ThemeColors,
} from "@/lib/themes";
import { cn } from "@/lib/format";

const PREVIEW_FEN =
  "r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5";

const COLOR_FIELDS: {
  key: keyof ThemeColors;
  label: string;
  group: "interface" | "board" | "pieces";
}[] = [
  { key: "background", label: "Background", group: "interface" },
  { key: "surface", label: "Cards", group: "interface" },
  { key: "ink", label: "Text", group: "interface" },
  { key: "accent", label: "Accent", group: "interface" },
  { key: "highlight", label: "Highlight", group: "interface" },
  { key: "secondary", label: "Warnings", group: "interface" },
  { key: "boardLight", label: "Light square", group: "board" },
  { key: "boardDark", label: "Dark square", group: "board" },
  { key: "boardFrame", label: "Frame", group: "board" },
  { key: "pieceLight", label: "Light piece", group: "pieces" },
  { key: "pieceLightStroke", label: "Light outline", group: "pieces" },
  { key: "pieceDark", label: "Dark piece", group: "pieces" },
  { key: "pieceDarkStroke", label: "Dark outline", group: "pieces" },
];

async function imageToBackground(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Pick an image file.");
  }

  const bitmap = await createImageBitmap(file);
  const maxEdge = 1400;
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not read that image.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return canvas.toDataURL("image/jpeg", 0.78);
}

export function ThemesClient() {
  const {
    theme,
    customThemes,
    applyTheme,
    setColor,
    setFont,
    setPieces,
    setShape,
    setDimension,
    setCaptures,
    setBackgroundType,
    setBackgroundImage,
    saveCustomTheme,
    deleteCustomTheme,
    resetTheme,
  } = useTheme();

  const [themeName, setThemeName] = useState(theme.name === "Custom theme" ? "My theme" : theme.name);
  const [imageUrl, setImageUrl] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const isSavedCustom = customThemes.some((custom) => custom.id === theme.id);
  const isWorking =
    theme.id === "working" ||
    (!isSavedCustom && !BUILT_IN_THEMES.some((preset) => preset.id === theme.id));
  const saveHeading = isSavedCustom
    ? "Save changes"
    : isWorking
      ? "Save this theme"
      : "Save as a theme";

  useEffect(() => {
    setThemeName(theme.id === "working" ? "My theme" : theme.name);
  }, [theme.id, theme.name]);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2400);
  }

  function applyImageUrl() {
    const value = imageUrl.trim();
    if (!value) return;
    setBackgroundImage(value);
    setBackgroundType("image");
    flash("Background image applied.");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const data = await imageToBackground(file);
      setBackgroundImage(data);
      setBackgroundType("image");
      flash("Background uploaded.");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Could not use that image.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function saveTheme() {
    saveCustomTheme(themeName);
    flash("Theme saved to this browser.");
  }

  function surprise() {
    const options = BUILT_IN_THEMES.filter((preset) => preset.id !== theme.id);
    const pick = options[Math.floor(Math.random() * options.length)];
    if (pick) applyTheme(pick.id);
  }

  return (
    <div className="shell pb-10 pt-10 sm:pt-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow text-ink-soft">The workshop</p>
          <h1 className="display mt-3 text-[clamp(2.8rem,5vw,4.4rem)] leading-[0.95] tracking-[-0.04em]">
            Build your
            <span className="italic text-pine"> board.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
            No locked skins. Change the colours, fonts, pieces, and background
            until the board feels like yours. Everything is saved in this
            browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={surprise}
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold transition-colors hover:border-ink/40"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Surprise me
          </button>
          <button
            type="button"
            onClick={() => {
              resetTheme();
              flash("Back to Pawnstorm.");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold transition-colors hover:border-ink/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-8">
        <div className="mx-auto w-full max-w-[600px] lg:sticky lg:top-[94px]">
          <div className="card-surface rounded-2xl">
            <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-pine" />
                <span className="text-xs font-semibold uppercase tracking-[0.12em]">
                  Live preview
                </span>
              </div>
              <span className="rounded-full border border-ink/15 px-2.5 py-1 font-mono text-[10px]">
                {theme.id === "emberhold"
                  ? "Emberhold · the forge at the edge of the world"
                  : theme.id === "bloodmoon"
                    ? "Bloodmoon · the old kingdom remembers"
                    : theme.name}
              </span>
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow text-ink-soft">Preview</p>
                  <p className="display mt-1 text-3xl leading-none tracking-[-0.03em]">
                    The whole game.
                  </p>
                </div>
                <span className="rounded-full bg-lime px-2.5 py-1 font-mono text-[10px] font-semibold text-[color:var(--color-lime-ink)]">
                  Mate in 2
                </span>
              </div>

              <div className="theme-preview-board mt-4">
                <ChessBoard
                  fen={PREVIEW_FEN}
                  orientation="w"
                  interactive={false}
                  arrows={[{ from: "f3", to: "e5" }]}
                  lastMove={{ from: "c8", to: "g4" }}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-ink/15 bg-paper p-3">
                  <p className="text-ink-soft">Light pieces</p>
                  <div className="mt-1.5 flex h-9 items-center gap-2">
                    {(["n", "k"] as const).map((piece) => (
                      <span
                        key={piece}
                        className="flex h-8 w-8 items-center justify-center rounded-sm p-0.5"
                        style={{ backgroundColor: "var(--board-dark)" }}
                      >
                        <ChessPiece piece={piece} color="w" />
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-ink/15 bg-paper p-3">
                  <p className="text-ink-soft">Dark pieces</p>
                  <div className="mt-1.5 flex h-9 items-center gap-2">
                    {(["n", "k"] as const).map((piece) => (
                      <span
                        key={piece}
                        className="flex h-8 w-8 items-center justify-center rounded-sm p-0.5"
                        style={{ backgroundColor: "var(--board-light)" }}
                      >
                        <ChessPiece piece={piece} color="b" />
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full bg-pine px-4 py-2.5 text-xs font-semibold text-paper"
                >
                  Play a game
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-4 py-2.5 text-xs font-semibold"
                >
                  Analyse
                </button>
                <span className="ml-auto font-mono text-[10px] text-ink-soft">
                  {theme.font} · {theme.pieces}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Start with a preset</p>
                <p className="mt-0.5 text-[11px] text-ink-soft">
                  Then bend it until it breaks. Or looks right.
                </p>
              </div>
              <Palette className="h-4 w-4 text-ink-soft" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {BUILT_IN_THEMES.map((preset) => {
                const active = theme.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyTheme(preset.id)}
                    className={cn(
                      "relative rounded-xl border p-2.5 text-left transition-colors",
                      active
                        ? "border-pine bg-pine/[0.07]"
                        : "border-ink/15 hover:border-ink/35",
                    )}
                  >
                    <div className="flex h-8 overflow-hidden rounded-md border border-ink/10">
                      {[
                        preset.colors.background,
                        preset.colors.surface,
                        preset.colors.boardLight,
                        preset.colors.boardDark,
                        preset.colors.accent,
                      ].map((color) => (
                        <span
                          key={color}
                          className="h-full flex-1"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <p className="mt-2 flex flex-wrap items-center gap-1 text-[11px] font-semibold">
                      {preset.name}
                      {active ? <Check className="h-3 w-3 text-pine" /> : null}
                      {preset.dimension === "3d" ? (
                        <span className="rounded-sm bg-pine/15 px-1 py-0.5 font-mono text-[8px] font-semibold text-pine">
                          3D
                        </span>
                      ) : null}
                      {preset.captures === "brutal" ? (
                        <span className="rounded-sm bg-clay/15 px-1 py-0.5 font-mono text-[8px] font-semibold text-clay">
                          18+
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 font-mono text-[9px] text-ink-soft">
                      {preset.font} · {preset.shape}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Type className="h-4 w-4 text-ink-soft" />
              <h2 className="text-sm font-semibold">Typeface</h2>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {FONT_OPTIONS.map((option) => {
                const active = theme.font === option.id;
                const stack = fontStacks(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFont(option.id)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-colors",
                      active
                        ? "border-pine bg-pine/[0.07]"
                        : "border-ink/15 hover:border-ink/35",
                    )}
                  >
                    <span
                      className="block text-xl leading-none"
                      style={{ fontFamily: stack.display }}
                    >
                      Aa
                    </span>
                    <span className="mt-1.5 block text-[11px] font-semibold">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-[9px] leading-snug text-ink-soft">
                      {option.note}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Pieces</h2>
              <span className="font-mono text-[10px] text-ink-soft">
                {theme.pieces === "pixel" ? "8-bit" : "hand-drawn"}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {PIECE_OPTIONS.map((option) => {
                const active = theme.pieces === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPieces(option.id)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors",
                      active
                        ? "border-pine bg-pine/[0.07]"
                        : "border-ink/15 hover:border-ink/35",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-sm p-0.5"
                        style={{ backgroundColor: "var(--board-dark)" }}
                      >
                        <ChessPiece
                          piece="n"
                          color="w"
                          pieceSet={option.id}
                        />
                      </span>
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-sm p-0.5"
                        style={{ backgroundColor: "var(--board-light)" }}
                      >
                        <ChessPiece
                          piece="k"
                          color="b"
                          pieceSet={option.id}
                        />
                      </span>
                    </div>
                    <span className="mt-2 block text-[11px] font-semibold">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-[9px] leading-snug text-ink-soft">
                      {option.note}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Box className="h-4 w-4 text-pine" />
                <h2 className="text-sm font-semibold">Board view</h2>
              </div>
              <span className="font-mono text-[10px] text-ink-soft">
                {theme.dimension ?? "flat"}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {DIMENSION_OPTIONS.map((option) => {
                const active = (theme.dimension ?? "flat") === option.id;
                const Icon = option.id === "3d" ? Box : Monitor;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setDimension(option.id)}
                    className={cn(
                      "rounded-xl border px-3 py-3 text-left transition-colors",
                      active
                        ? "border-pine bg-pine/[0.07]"
                        : "border-ink/15 hover:border-ink/35",
                    )}
                  >
                    <Icon className="h-4 w-4 text-pine" />
                    <span className="mt-2 block text-[11px] font-semibold">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-[9px] leading-snug text-ink-soft">
                      {option.note}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-ink-soft">
              3D tilts the board on desktop. Small screens keep the flat board
              for clear taps.
            </p>
          </section>

          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Skull className="h-4 w-4 text-clay" />
                  <h2 className="text-sm font-semibold">Capture effects</h2>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                  Every capture gets a fast crush. Choose how much mess is left
                  behind.
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-clay/25 px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-clay">
                18+ toggle
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCaptures("clean")}
                className={cn(
                  "rounded-xl border px-3 py-3 text-left transition-colors",
                  (theme.captures ?? "clean") === "clean"
                    ? "border-pine bg-pine/[0.07]"
                    : "border-ink/15 hover:border-ink/35",
                )}
              >
                <Sparkles className="h-4 w-4 text-pine" />
                <span className="mt-2 block text-[11px] font-semibold">Shatter</span>
                <span className="mt-0.5 block text-[9px] leading-snug text-ink-soft">
                  Fast fragments. No blood.
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCaptures("brutal")}
                className={cn(
                  "rounded-xl border px-3 py-3 text-left transition-colors",
                  theme.captures === "brutal"
                    ? "border-clay bg-clay/[0.08]"
                    : "border-ink/15 hover:border-ink/35",
                )}
              >
                <Skull className="h-4 w-4 text-clay" />
                <span className="mt-2 block text-[11px] font-semibold">Brutal</span>
                <span className="mt-0.5 block text-[9px] leading-snug text-ink-soft">
                  Blood, slashes, a short board shake. 18+.
                </span>
              </button>
            </div>
          </section>

          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Colours</h2>
              <span className="font-mono text-[10px] text-ink-soft">click to edit</span>
            </div>

            {(["interface", "board", "pieces"] as const).map((group) => (
              <div key={group} className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                    {group === "interface"
                      ? "Interface"
                      : group === "board"
                        ? "Board"
                        : "Pieces"}
                  </p>
                  {group === "pieces" ? (
                    <span className="text-[9px] text-ink-soft">
                      Fantasy & Bone have their own palette
                    </span>
                  ) : null}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {COLOR_FIELDS.filter((field) => field.group === group).map((field) => (
                    <label
                      key={field.key}
                      className="flex items-center gap-2.5 rounded-lg border border-ink/12 bg-paper/50 px-2.5 py-2"
                    >
                      <input
                        type="color"
                        value={theme.colors[field.key]}
                        onChange={(event) => setColor(field.key, event.target.value)}
                        className="theme-color-input shrink-0"
                        aria-label={field.label}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-medium">
                          {field.label}
                        </span>
                        <span className="block font-mono text-[9px] uppercase text-ink-soft">
                          {theme.colors[field.key]}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>

          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Background</h2>
              <ImagePlus className="h-4 w-4 text-ink-soft" />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {BACKGROUND_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setBackgroundType(option.id)}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-[10px] font-semibold transition-colors",
                    theme.background.type === option.id
                      ? "border-pine bg-pine/[0.07]"
                      : "border-ink/15 hover:border-ink/35",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {theme.background.type === "image" ? (
              <div className="mt-3 space-y-2">
                <div className="flex gap-2">
                  <input
                    value={imageUrl}
                    onChange={(event) => setImageUrl(event.target.value)}
                    placeholder="https://example.com/board.jpg"
                    className="min-w-0 flex-1 rounded-lg border border-ink/20 bg-paper px-3 py-2 text-xs outline-none focus:border-pine"
                  />
                  <button
                    type="button"
                    onClick={applyImageUrl}
                    className="rounded-lg bg-pine px-3 py-2 text-[11px] font-semibold text-paper"
                  >
                    Use
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => void onFile(event.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-ink/20 px-3 py-2 text-[11px] font-semibold hover:border-ink/40 disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {busy ? "Reading..." : "Upload image"}
                  </button>
                  {theme.background.image ? (
                    <button
                      type="button"
                      onClick={() => setBackgroundImage(undefined)}
                      className="text-[11px] font-semibold text-clay hover:underline"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
                <p className="text-[9px] leading-relaxed text-ink-soft">
                  A large image is resized to 1400px and stored locally. A URL is
                  lighter on storage.
                </p>
              </div>
            ) : null}

            <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-4">
              <div>
                <p className="text-[11px] font-medium">Corners</p>
                <p className="text-[9px] text-ink-soft">Soft for paper, sharp for CRT energy.</p>
              </div>
              <div className="flex rounded-lg border border-ink/15 p-0.5">
                {(["soft", "sharp"] as const).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => setShape(shape)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-[10px] font-semibold capitalize transition-colors",
                      theme.shape === shape
                        ? "bg-ink text-paper"
                        : "text-ink-soft hover:text-ink",
                    )}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="card-surface rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">{saveHeading}</h2>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                  {isSavedCustom
                    ? "Edits to a saved theme are kept automatically."
                    : isWorking
                      ? "Give it a name. It will show up beside the presets."
                      : "Keep this preset and start from your own version."}
                </p>
              </div>
              <Save className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={themeName}
                onChange={(event) => setThemeName(event.target.value)}
                maxLength={32}
                className="min-w-0 flex-1 rounded-lg border border-ink/20 bg-paper px-3 py-2 text-xs outline-none focus:border-pine"
                placeholder="Theme name"
                aria-label="Theme name"
              />
              <button
                type="button"
                onClick={saveTheme}
                className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-3 py-2 text-[11px] font-semibold text-paper hover:bg-pine-dark"
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </button>
            </div>

            {customThemes.length > 0 ? (
              <div className="mt-4 space-y-1.5 border-t border-ink/10 pt-3">
                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-soft">
                  Your themes
                </p>
                {customThemes.map((custom) => (
                  <div
                    key={custom.id}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-paper/60"
                  >
                    <button
                      type="button"
                      onClick={() => applyTheme(custom.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="flex h-5 w-10 overflow-hidden rounded border border-ink/15">
                        {[
                          custom.colors.background,
                          custom.colors.boardLight,
                          custom.colors.boardDark,
                          custom.colors.accent,
                        ].map((color) => (
                          <span
                            key={color}
                            className="h-full flex-1"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </span>
                      <span className="truncate text-[11px] font-medium">
                        {custom.name}
                      </span>
                      {theme.id === custom.id ? (
                        <Check className="h-3 w-3 shrink-0 text-pine" />
                      ) : null}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCustomTheme(custom.id)}
                      className="flex h-6 w-6 items-center justify-center text-ink-soft hover:text-clay"
                      aria-label={`Delete ${custom.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            {notice ? (
              <p className="mt-3 text-[11px] font-medium text-pine">{notice}</p>
            ) : null}
          </section>

          <p className="px-1 text-center text-[10px] leading-relaxed text-ink-soft">
            Theme data stays in this browser. Background images count toward
            your local storage, so a URL is best for very large images.
          </p>
        </div>
      </div>
    </div>
  );
}
