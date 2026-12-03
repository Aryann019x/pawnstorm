"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  BUILT_IN_THEMES,
  DEFAULT_THEME,
  applyThemeToDocument,
  cloneTheme,
  loadThemeState,
  saveThemeState,
  type BackgroundStyle,
  type CaptureEffect,
  type Dimension,
  type PieceStyle,
  type ThemeColors,
  type ThemeDefinition,
  type ThemeFont,
  type ThemeShape,
  type ThemeState,
} from "@/lib/themes";

interface ThemeContextValue {
  theme: ThemeDefinition;
  customThemes: ThemeDefinition[];
  hydrated: boolean;
  applyTheme: (id: string) => void;
  setColor: (key: keyof ThemeColors, value: string) => void;
  setFont: (font: ThemeFont) => void;
  setPieces: (pieces: PieceStyle) => void;
  setShape: (shape: ThemeShape) => void;
  setDimension: (dimension: Dimension) => void;
  setCaptures: (captures: CaptureEffect) => void;
  setBackgroundType: (type: BackgroundStyle) => void;
  setBackgroundImage: (image: string | undefined) => void;
  saveCustomTheme: (name: string) => void;
  deleteCustomTheme: (id: string) => void;
  resetTheme: () => void;
}

const fallbackTheme = cloneTheme(DEFAULT_THEME);

const ThemeContext = createContext<ThemeContextValue>({
  theme: fallbackTheme,
  customThemes: [],
  hydrated: false,
  applyTheme: () => {},
  setColor: () => {},
  setFont: () => {},
  setPieces: () => {},
  setShape: () => {},
  setDimension: () => {},
  setCaptures: () => {},
  setBackgroundType: () => {},
  setBackgroundImage: () => {},
  saveCustomTheme: () => {},
  deleteCustomTheme: () => {},
  resetTheme: () => {},
});

const WORKING_ID = "working";

function isSavedCustom(state: ThemeState, id: string): boolean {
  return state.customThemes.some((theme) => theme.id === id);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ThemeState>({
    active: cloneTheme(DEFAULT_THEME),
    customThemes: [],
  });
  const [hydrated, setHydrated] = useState(false);

  const commit = useCallback((next: ThemeState) => {
    setState(next);
    saveThemeState(next);
    applyThemeToDocument(next.active);
  }, []);

  useEffect(() => {
    const loaded = loadThemeState();
    setState(loaded);
    applyThemeToDocument(loaded.active);
    setHydrated(true);
  }, []);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.active.colors.background);
  }, [state.active.colors.background]);

  const editActive = useCallback(
    (updater: (theme: ThemeDefinition) => ThemeDefinition) => {
      setState((current) => {
        const nextTheme = cloneTheme(updater(current.active));
        const saved = isSavedCustom(current, current.active.id);

        if (saved) {
          nextTheme.id = current.active.id;
          nextTheme.name = current.active.name;
        } else {
          nextTheme.id = WORKING_ID;
          nextTheme.name =
            current.active.id === WORKING_ID
              ? current.active.name
              : "Custom theme";
        }

        const customThemes = saved
          ? current.customThemes.map((theme) =>
              theme.id === nextTheme.id ? cloneTheme(nextTheme) : theme,
            )
          : current.customThemes;

        const next = { active: nextTheme, customThemes };
        saveThemeState(next);
        applyThemeToDocument(nextTheme);
        return next;
      });
    },
    [],
  );

  const applyTheme = useCallback(
    (id: string) => {
      const theme =
        BUILT_IN_THEMES.find((preset) => preset.id === id) ??
        state.customThemes.find((custom) => custom.id === id);

      if (!theme) return;
      commit({
        active: cloneTheme(theme),
        customThemes: state.customThemes,
      });
    },
    [commit, state.customThemes],
  );

  const setColor = useCallback(
    (key: keyof ThemeColors, value: string) => {
      editActive((theme) => ({
        ...theme,
        colors: { ...theme.colors, [key]: value },
      }));
    },
    [editActive],
  );

  const setFont = useCallback(
    (font: ThemeFont) => {
      editActive((theme) => ({ ...theme, font }));
    },
    [editActive],
  );

  const setPieces = useCallback(
    (pieces: PieceStyle) => {
      editActive((theme) => ({ ...theme, pieces }));
    },
    [editActive],
  );

  const setShape = useCallback(
    (shape: ThemeShape) => {
      editActive((theme) => ({ ...theme, shape }));
    },
    [editActive],
  );

  const setDimension = useCallback(
    (dimension: Dimension) => {
      editActive((theme) => ({ ...theme, dimension }));
    },
    [editActive],
  );

  const setCaptures = useCallback(
    (captures: CaptureEffect) => {
      editActive((theme) => ({ ...theme, captures }));
    },
    [editActive],
  );

  const setBackgroundType = useCallback(
    (type: BackgroundStyle) => {
      editActive((theme) => ({
        ...theme,
        background: { ...theme.background, type },
      }));
    },
    [editActive],
  );

  const setBackgroundImage = useCallback(
    (image: string | undefined) => {
      editActive((theme) => ({
        ...theme,
        background: { ...theme.background, image },
      }));
    },
    [editActive],
  );

  const saveCustomTheme = useCallback(
    (name: string) => {
      setState((current) => {
        const trimmed = name.trim().slice(0, 32) || "My theme";
        const existing = current.customThemes.find(
          (theme) => theme.id === current.active.id,
        );

        if (existing) {
          const saved = { ...cloneTheme(current.active), name: trimmed };
          const customThemes = current.customThemes.map((theme) =>
            theme.id === existing.id ? saved : theme,
          );
          const next = { active: saved, customThemes };
          saveThemeState(next);
          applyThemeToDocument(saved);
          return next;
        }

        const saved = {
          ...cloneTheme(current.active),
          id: `custom-${Date.now().toString(36)}`,
          name: trimmed,
        };
        const customThemes = [...current.customThemes, saved];
        const next = { active: saved, customThemes };
        saveThemeState(next);
        applyThemeToDocument(saved);
        return next;
      });
    },
    [],
  );

  const deleteCustomTheme = useCallback(
    (id: string) => {
      setState((current) => {
        const customThemes = current.customThemes.filter((theme) => theme.id !== id);
        const active =
          current.active.id === id
            ? cloneTheme(DEFAULT_THEME)
            : current.active;
        const next = { active, customThemes };
        saveThemeState(next);
        applyThemeToDocument(active);
        return next;
      });
    },
    [],
  );

  const resetTheme = useCallback(() => {
    commit({
      active: cloneTheme(DEFAULT_THEME),
      customThemes: state.customThemes,
    });
  }, [commit, state.customThemes]);

  const value = useMemo(
    () => ({
      theme: state.active,
      customThemes: state.customThemes,
      hydrated,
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
    }),
    [
      state.active,
      state.customThemes,
      hydrated,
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
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
