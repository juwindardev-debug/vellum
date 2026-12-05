import type { AssetCategory } from "@/lib/data/types";

/**
 * Concrete color values for SVG/Recharts rendering.
 *
 * Recharts paints SVG presentation attributes, so it needs literal colors rather
 * than CSS custom properties. These are kept in ONE place and mirror the design
 * tokens in `globals.css` — update both together if a token changes.
 */
export const chartColors = {
  forest: "#294b3d", // --color-forest-soft-ish, primary series
  forestLine: "#1d342b", // --color-forest
  brass: "#b79a6b", // comparison / secondary series
  grid: "#eeeee7",
  axis: "#9aa198",
  axisText: "#6b756e",
  tooltipBg: "#1a2822",
  tooltipBorder: "#324439",
  surface: "#fffefb",
} as const;

/** Per-category hue set for the allocation composition chart. */
export const categoryColors: Record<AssetCategory, string> = {
  "Real estate": "#2f5140",
  "Business holding": "#3d6653",
  "Private investment": "#6f8f7d",
  "Cash & deposits": "#647d8b",
  Collectibles: "#a88e67",
};
