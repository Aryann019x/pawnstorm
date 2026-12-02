import type { Metadata } from "next";
import { ThemesClient } from "./themes-client";

export const metadata: Metadata = {
  title: "Themes",
  description:
    "Make Pawnstorm yours. Retro presets, pixel pieces, custom fonts, board colours, and your own background.",
};

export default function ThemesPage() {
  return <ThemesClient />;
}
