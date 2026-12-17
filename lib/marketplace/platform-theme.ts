import type { PlatformId } from "./types";

export interface PlatformTheme {
  /** Full background treatment for the account-card header. */
  background: string;
  /** Colour applied to the platform glyph. */
  foreground: string;
  /** Classes for the small platform label chip on top of the header. */
  chip: string;
}

export const PLATFORM_THEMES: Record<PlatformId, PlatformTheme> = {
  instagram: {
    background:
      "linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)",
    foreground: "#ffffff",
    chip: "bg-white/20 text-white",
  },
  tiktok: {
    background:
      "radial-gradient(circle at 20% 25%, #25f4ee 0%, transparent 40%), radial-gradient(circle at 80% 75%, #fe2c55 0%, transparent 42%), #010101",
    foreground: "#ffffff",
    chip: "bg-white/15 text-white",
  },
  youtube: {
    background: "#ff0000",
    foreground: "#ffffff",
    chip: "bg-white/20 text-white",
  },
  x: {
    background: "#000000",
    foreground: "#ffffff",
    chip: "bg-white/15 text-white",
  },
  facebook: {
    background: "#1877f2",
    foreground: "#ffffff",
    chip: "bg-white/20 text-white",
  },
  snapchat: {
    background: "#fffc00",
    foreground: "#111111",
    chip: "bg-black/10 text-black",
  },
  telegram: {
    background: "#229ed9",
    foreground: "#ffffff",
    chip: "bg-white/20 text-white",
  },
  threads: {
    background: "#101010",
    foreground: "#ffffff",
    chip: "bg-white/15 text-white",
  },
};
