export type ThemeFont = "editorial" | "pixel" | "terminal" | "clean" | "runes";
export type PieceStyle = "fantasy" | "bone" | "pixel" | "classic" | "staunton" | "facet" | "outline";
export type ThemeShape = "soft" | "sharp";
export type CaptureEffect = "clean" | "brutal";
export type BackgroundStyle = "solid" | "grid" | "scanlines" | "dots" | "gradient" | "embers" | "image";

export interface ThemeBackground {
  type: BackgroundStyle;
  image?: string;
}

export interface ThemeColors {
  background: string;
  surface: string;
  ink: string;
  accent: string;
  secondary: string;
  highlight: string;
  boardLight: string;
  boardDark: string;
  boardFrame: string;
  pieceLight: string;
  pieceLightStroke: string;
  pieceDark: string;
  pieceDarkStroke: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  font: ThemeFont;
  pieces: PieceStyle;
  shape: ThemeShape;
  background: ThemeBackground;
  colors: ThemeColors;
  captures?: CaptureEffect;
}

export interface ThemeState {
  active: ThemeDefinition;
  customThemes: ThemeDefinition[];
}

export const THEME_STORAGE_KEY = "pawnstorm.theme.v1";
export const RESOLVED_THEME_KEY = "pawnstorm.theme.resolved.v1";

export const FONT_OPTIONS: { id: ThemeFont; label: string; note: string }[] = [
  { id: "editorial", label: "Editorial", note: "Serif display, clean body" },
  { id: "pixel", label: "Pixel", note: "Hard 8-bit type, arcade chrome" },
  { id: "runes", label: "Runes", note: "Blackletter display, clean body" },
  { id: "terminal", label: "Terminal", note: "Monospaced everything" },
  { id: "clean", label: "Clean", note: "Modern sans throughout" },
];

export const PIECE_OPTIONS: { id: PieceStyle; label: string; note: string }[] = [
  { id: "staunton", label: "Staunton", note: "Tournament shapes with broad bases" },
  { id: "facet", label: "Faceted", note: "Angular profiles with bevelled bases" },
  { id: "outline", label: "Outline", note: "Open shapes with two-tone edges" },
  { id: "fantasy", label: "Fantasy", note: "Ornate crowns and armour" },
  { id: "pixel", label: "8-bit", note: "Chunky pixels with a bright rim" },
  { id: "bone", label: "Bone", note: "Blood-red pieces with a bone rim. 18+" },
  { id: "classic", label: "Silhouettes", note: "The original flat cut-outs" },
];

export const BACKGROUND_OPTIONS: { id: BackgroundStyle; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "grid", label: "Grid" },
  { id: "scanlines", label: "Scanlines" },
  { id: "dots", label: "Dots" },
  { id: "gradient", label: "Gradient" },
  { id: "embers", label: "Embers" },
  { id: "image", label: "Image" },
];

const PAWNSTORM: ThemeDefinition = {
  id: "pawnstorm",
  name: "Pawnstorm",
  font: "editorial",
  pieces: "fantasy",
  shape: "soft",
  background: { type: "solid" },
  colors: {
    background: "#f3eee2",
    surface: "#fbf7ed",
    ink: "#18221b",
    accent: "#224a37",
    secondary: "#c45a3b",
    highlight: "#deeba0",
    boardLight: "#eae0c9",
    boardDark: "#57765b",
    boardFrame: "#21392a",
    pieceLight: "#f6eedc",
    pieceLightStroke: "#1b251d",
    pieceDark: "#202a22",
    pieceDarkStroke: "#0b100c",
  },
};

const PIXEL_GROVE: ThemeDefinition = {
  id: "pixel-grove",
  name: "Pixel Grove",
  font: "pixel",
  pieces: "fantasy",
  shape: "sharp",
  background: { type: "grid" },
  colors: {
    background: "#08130c",
    surface: "#112417",
    ink: "#e7f8d7",
    accent: "#a3e635",
    secondary: "#fbbf24",
    highlight: "#d9f99d",
    boardLight: "#c8dfa3",
    boardDark: "#3c6548",
    boardFrame: "#071009",
    pieceLight: "#f4ffe7",
    pieceLightStroke: "#17301d",
    pieceDark: "#1a3826",
    pieceDarkStroke: "#b9f18c",
  },
};

const ARCADE: ThemeDefinition = {
  id: "arcade",
  name: "Arcade",
  font: "pixel",
  pieces: "pixel",
  shape: "sharp",
  background: { type: "scanlines" },
  colors: {
    background: "#080711",
    surface: "#121122",
    ink: "#f5f1ff",
    accent: "#ff4d9d",
    secondary: "#42e8ff",
    highlight: "#f9e27b",
    boardLight: "#262444",
    boardDark: "#3d2c63",
    boardFrame: "#04030a",
    pieceLight: "#e9fcff",
    pieceLightStroke: "#0a1220",
    pieceDark: "#ff6ab0",
    pieceDarkStroke: "#4d0f2c",
  },
};

const GAME_BOY: ThemeDefinition = {
  id: "game-boy",
  name: "Game Boy",
  font: "pixel",
  pieces: "pixel",
  shape: "sharp",
  background: { type: "scanlines" },
  colors: {
    background: "#0b1408",
    surface: "#16250f",
    ink: "#d7efb4",
    accent: "#9bbc0f",
    secondary: "#ffcc00",
    highlight: "#cfe8a0",
    boardLight: "#a8c46c",
    boardDark: "#3f6b32",
    boardFrame: "#081105",
    pieceLight: "#eaf7cf",
    pieceLightStroke: "#233412",
    pieceDark: "#233f19",
    pieceDarkStroke: "#bcd98b",
  },
};

const NEWSPRINT: ThemeDefinition = {
  id: "newsprint",
  name: "Newsprint",
  font: "editorial",
  pieces: "fantasy",
  shape: "soft",
  background: { type: "solid" },
  colors: {
    background: "#f4efe3",
    surface: "#fdfaf1",
    ink: "#151512",
    accent: "#1f3d2b",
    secondary: "#a34a2d",
    highlight: "#e4dcb4",
    boardLight: "#e9dcc2",
    boardDark: "#7a8a71",
    boardFrame: "#3d3a2e",
    pieceLight: "#fffaf0",
    pieceLightStroke: "#201e17",
    pieceDark: "#20211d",
    pieceDarkStroke: "#0b0c09",
  },
};

const BLUEPRINT: ThemeDefinition = {
  id: "blueprint",
  name: "Blueprint",
  font: "terminal",
  pieces: "fantasy",
  shape: "sharp",
  background: { type: "grid" },
  colors: {
    background: "#071420",
    surface: "#0d2334",
    ink: "#dff3ff",
    accent: "#5bc0eb",
    secondary: "#ff9f1c",
    highlight: "#b8f2e6",
    boardLight: "#17374d",
    boardDark: "#0b2030",
    boardFrame: "#04101a",
    pieceLight: "#e9f9ff",
    pieceLightStroke: "#0c2230",
    pieceDark: "#4a90b8",
    pieceDarkStroke: "#0a1e2b",
  },
};

const EMBERHOLD: ThemeDefinition = {
  id: "emberhold",
  name: "Emberhold",
  font: "runes",
  pieces: "staunton",
  shape: "sharp",
  captures: "brutal",
  background: { type: "embers" },
  colors: {
    background: "#100805",
    surface: "#1b0f09",
    ink: "#f6e6cf",
    accent: "#f27a1a",
    secondary: "#b3301f",
    highlight: "#f4c56a",
    boardLight: "#b98a5f",
    boardDark: "#4d2a1c",
    boardFrame: "#1a0c07",
    pieceLight: "#f2ddb8",
    pieceLightStroke: "#24130c",
    pieceDark: "#1a0f0a",
    pieceDarkStroke: "#c68a4f",
  },
};

const BLOODMOON: ThemeDefinition = {
  id: "bloodmoon",
  name: "Bloodmoon",
  font: "editorial",
  pieces: "bone",
  shape: "sharp",
  captures: "brutal",
  background: { type: "gradient" },
  colors: {
    background: "#070203",
    surface: "#150609",
    ink: "#f1ddd0",
    accent: "#c1121f",
    secondary: "#ff5a3c",
    highlight: "#e7c7a1",
    boardLight: "#c9b39b",
    boardDark: "#5b1a20",
    boardFrame: "#1a0709",
    pieceLight: "#f2e7cf",
    pieceLightStroke: "#1b0d08",
    pieceDark: "#a31726",
    pieceDarkStroke: "#e9d4b7",
  },
};

const WALNUT: ThemeDefinition = {
  id: "walnut",
  name: "Walnut",
  font: "editorial",
  pieces: "staunton",
  shape: "soft",
  background: { type: "solid" },
  colors: {
    background: "#f1e7d7",
    surface: "#fbf4e8",
    ink: "#2c2018",
    accent: "#62412c",
    secondary: "#9e432d",
    highlight: "#f4ca72",
    boardLight: "#e5c79f",
    boardDark: "#9f6b47",
    boardFrame: "#40291e",
    pieceLight: "#fff3dc",
    pieceLightStroke: "#483024",
    pieceDark: "#38251d",
    pieceDarkStroke: "#160e0b",
  },
};

const GLACIER: ThemeDefinition = {
  id: "glacier",
  name: "Glacier",
  font: "clean",
  pieces: "facet",
  shape: "sharp",
  background: { type: "gradient" },
  colors: {
    background: "#101e2a",
    surface: "#192e3e",
    ink: "#e5f6fa",
    accent: "#87e0df",
    secondary: "#ff9b78",
    highlight: "#adf4de",
    boardLight: "#afcdd4",
    boardDark: "#4f7787",
    boardFrame: "#0e202b",
    pieceLight: "#f4fffc",
    pieceLightStroke: "#203941",
    pieceDark: "#23515d",
    pieceDarkStroke: "#091e27",
  },
};

const GRAPHITE: ThemeDefinition = {
  id: "graphite",
  name: "Graphite",
  font: "terminal",
  pieces: "outline",
  shape: "sharp",
  background: { type: "dots" },
  colors: {
    background: "#19191d",
    surface: "#232429",
    ink: "#efeff1",
    accent: "#cfcdff",
    secondary: "#ffad84",
    highlight: "#d7d2f8",
    boardLight: "#767682",
    boardDark: "#454550",
    boardFrame: "#18181e",
    pieceLight: "#fffdf9",
    pieceLightStroke: "#202129",
    pieceDark: "#24222c",
    pieceDarkStroke: "#d7d0f2",
  },
};

export const BUILT_IN_THEMES: ThemeDefinition[] = [
  PIXEL_GROVE,
  PAWNSTORM,
  WALNUT,
  GLACIER,
  GRAPHITE,
  ARCADE,
  EMBERHOLD,
  BLOODMOON,
  GAME_BOY,
  NEWSPRINT,
  BLUEPRINT,
];

export const DEFAULT_THEME = PIXEL_GROVE;

export function cloneTheme(theme: ThemeDefinition): ThemeDefinition {
  return {
    ...theme,
    captures: theme.captures ?? "clean",
    background: { ...theme.background },
    colors: { ...theme.colors },
  };
}

export function fontStacks(font: ThemeFont): {
  body: string;
  display: string;
  mono: string;
} {
  if (font === "pixel") {
    return {
      body: "var(--font-silkscreen), var(--font-manrope), sans-serif",
      display: "var(--font-silkscreen), var(--font-press-start), sans-serif",
      mono: "var(--font-plex-mono), ui-monospace, monospace",
    };
  }

  if (font === "runes") {
    return {
      body: "var(--font-manrope), ui-sans-serif, sans-serif",
      display: "var(--font-grenze), Georgia, serif",
      mono: "var(--font-plex-mono), ui-monospace, monospace",
    };
  }

  if (font === "terminal") {
    return {
      body: "var(--font-plex-mono), ui-monospace, monospace",
      display: "var(--font-plex-mono), ui-monospace, monospace",
      mono: "var(--font-plex-mono), ui-monospace, monospace",
    };
  }

  if (font === "clean") {
    return {
      body: "var(--font-manrope), ui-sans-serif, sans-serif",
      display: "var(--font-manrope), ui-sans-serif, sans-serif",
      mono: "var(--font-plex-mono), ui-monospace, monospace",
    };
  }

  return {
    body: "var(--font-manrope), ui-sans-serif, sans-serif",
    display: "var(--font-instrument), Georgia, serif",
    mono: "var(--font-plex-mono), ui-monospace, monospace",
  };
}

function backgroundImage(theme: ThemeDefinition): {
  image: string;
  size: string;
  repeat: string;
  attachment: string;
} {
  const pattern = theme.background.type;

  if (pattern === "grid") {
    return {
      image:
        "linear-gradient(color-mix(in srgb, var(--color-ink) 7%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-ink) 7%, transparent) 1px, transparent 1px)",
      size: "32px 32px",
      repeat: "repeat",
      attachment: "fixed",
    };
  }

  if (pattern === "scanlines") {
    return {
      image:
        "repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(0, 0, 0, 0.14) 3px, rgba(0, 0, 0, 0.14) 4px)",
      size: "auto",
      repeat: "repeat",
      attachment: "fixed",
    };
  }

  if (pattern === "dots") {
    return {
      image:
        "radial-gradient(color-mix(in srgb, var(--color-ink) 14%, transparent) 1px, transparent 1.5px)",
      size: "22px 22px",
      repeat: "repeat",
      attachment: "fixed",
    };
  }

  if (pattern === "gradient") {
    return {
      image:
        "linear-gradient(135deg, var(--color-paper) 0%, color-mix(in srgb, var(--color-paper) 68%, var(--color-pine)) 54%, color-mix(in srgb, var(--color-paper) 76%, var(--color-clay)) 100%)",
      size: "cover",
      repeat: "no-repeat",
      attachment: "fixed",
    };
  }

  if (pattern === "embers") {
    return {
      image:
        "radial-gradient(circle at 18% -10%, color-mix(in srgb, var(--color-clay) 36%, transparent), transparent 44%), radial-gradient(circle at 82% 108%, color-mix(in srgb, var(--color-pine) 26%, transparent), transparent 50%), linear-gradient(180deg, var(--color-paper), color-mix(in srgb, var(--color-paper) 76%, #000))",
      size: "cover",
      repeat: "no-repeat",
      attachment: "fixed",
    };
  }

  if (pattern === "image" && theme.background.image) {
    const safe = theme.background.image.replaceAll('"', "%22");
    return {
      image: `linear-gradient(color-mix(in srgb, var(--color-paper) 28%, transparent), color-mix(in srgb, var(--color-paper) 28%, transparent)), url("${safe}")`,
      size: "cover",
      repeat: "no-repeat",
      attachment: "fixed",
    };
  }

  return {
    image: "none",
    size: "auto",
    repeat: "repeat",
    attachment: "fixed",
  };
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const channel = (value: number) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b) > 0.48;
}

export function resolveTheme(theme: ThemeDefinition): {
  vars: Record<string, string>;
  attrs: Record<string, string>;
} {
  const c = theme.colors;
  const fonts = fontStacks(theme.font);
  const background = backgroundImage(theme);
  const softInk = `color-mix(in srgb, ${c.ink} 60%, ${c.background})`;
  const highlightInk = isLightColor(c.highlight) ? "#11150f" : "#f5f2e8";

  return {
    attrs: {
      "data-font": theme.font,
      "data-shape": theme.shape,
      "data-pieces": theme.pieces,
      "data-background": theme.background.type,
      "data-captures": theme.captures ?? "clean",
      "data-theme": theme.id,
    },
    vars: {
      "--color-paper": c.background,
      "--color-paper-deep": `color-mix(in srgb, ${c.background} 88%, ${c.ink} 12%)`,
      "--color-card": c.surface,
      "--color-ink": c.ink,
      "--color-ink-soft": softInk,
      "--color-pine": c.accent,
      "--color-pine-dark": `color-mix(in srgb, ${c.accent} 80%, ${c.ink})`,
      "--color-moss": `color-mix(in srgb, ${c.accent} 54%, ${c.background})`,
      "--color-lime": c.highlight,
      "--color-lime-ink": highlightInk,
      "--color-clay": c.secondary,
      "--color-line": `color-mix(in srgb, ${c.ink} 16%, ${c.background})`,

      "--board-light": c.boardLight,
      "--board-dark": c.boardDark,
      "--board-frame": c.boardFrame,
      "--board-edge": `color-mix(in srgb, ${c.boardFrame} 62%, ${c.ink})`,
      "--board-highlight": c.highlight,
      "--board-arrow": c.highlight,
      "--board-arrow-alt": c.secondary,
      "--board-arrow-edge": `color-mix(in srgb, ${c.boardFrame} 30%, #000)`,
      "--board-check": c.secondary,
      "--board-coord-light": `color-mix(in srgb, ${c.boardDark} 76%, transparent)`,
      "--board-coord-dark": `color-mix(in srgb, ${c.boardLight} 76%, transparent)`,

      "--piece-light": c.pieceLight,
      "--piece-light-stroke": c.pieceLightStroke,
      "--piece-dark": c.pieceDark,
      "--piece-dark-stroke": c.pieceDarkStroke,

      "--font-sans": fonts.body,
      "--font-display": fonts.display,
      "--font-mono": fonts.mono,

      "--theme-bg-image": background.image,
      "--theme-bg-size": background.size,
      "--theme-bg-repeat": background.repeat,
      "--theme-bg-attachment": background.attachment,
    },
  };
}

export function applyThemeToDocument(theme: ThemeDefinition): void {
  if (typeof document === "undefined") return;

  const { vars, attrs } = resolveTheme(theme);
  const root = document.documentElement;

  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }
  for (const [name, value] of Object.entries(attrs)) {
    root.setAttribute(name, value);
  }

  try {
    localStorage.setItem(RESOLVED_THEME_KEY, JSON.stringify({ vars, attrs }));
  } catch {
    // A theme with a large background can exceed the storage quota.
  }
}

type StoredTheme = Omit<ThemeDefinition, "pieces"> & { pieces: PieceStyle | "dwarf" };

function restoreTheme(theme: StoredTheme): ThemeDefinition {
  return cloneTheme({
    ...theme,
    pieces: theme.pieces === "dwarf" ? "staunton" : theme.pieces,
  });
}

export function loadThemeState(): ThemeState {
  if (typeof window === "undefined") {
    return { active: cloneTheme(DEFAULT_THEME), customThemes: [] };
  }

  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { active: cloneTheme(DEFAULT_THEME), customThemes: [] };
    const parsed = JSON.parse(raw) as { active: StoredTheme; customThemes: StoredTheme[] };

    if (!parsed.active || !parsed.active.colors || !Array.isArray(parsed.customThemes)) {
      return { active: cloneTheme(DEFAULT_THEME), customThemes: [] };
    }

    return {
      active: restoreTheme(parsed.active),
      customThemes: parsed.customThemes.map(restoreTheme),
    };
  } catch {
    return { active: cloneTheme(DEFAULT_THEME), customThemes: [] };
  }
}

export function saveThemeState(state: ThemeState): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({
        active: state.active,
        customThemes: state.customThemes,
      }),
    );
  } catch {
    // Keep the theme in memory if storage is full.
  }
}

const resolvedDefault = resolveTheme(DEFAULT_THEME);

export const THEME_BOOT_SCRIPT = `(function(){try{var raw=localStorage.getItem(${JSON.stringify(RESOLVED_THEME_KEY)});var saved=raw?JSON.parse(raw):${JSON.stringify(resolvedDefault)};var root=document.documentElement;if(saved.vars){for(var key in saved.vars){if(Object.prototype.hasOwnProperty.call(saved.vars,key))root.style.setProperty(key,saved.vars[key]);}}if(saved.attrs){for(var attr in saved.attrs){if(Object.prototype.hasOwnProperty.call(saved.attrs,attr))root.setAttribute(attr,saved.attrs[attr]);}}}catch(e){}})();`;
