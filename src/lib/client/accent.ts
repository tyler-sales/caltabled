import type { CSSProperties } from "react";
import type { Interest } from "@/lib/types";

type Rgb = [number, number, number];

const WHITE: Rgb = [255, 255, 255];
/** Page background in dark mode. Keep in step with --bg in globals.css. */
const NIGHT: Rgb = [17, 17, 20];
const READABLE = 5.2; // a little over AA, so hover states still pass

const parse = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const format = (rgb: Rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const mix = (a: Rgb, b: Rgb, share: number): Rgb => a.map((c, i) => c * share + b[i] * (1 - share)) as Rgb;

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(parse(a)), luminance(parse(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Same hue at a new lightness. A little less saturated than the original, so it doesn't glow on black. */
function atLightness(rgb: Rgb, lightness: number): Rgb {
  const [max, min] = [Math.max(...rgb) / 255, Math.min(...rgb) / 255];
  const saturation = Math.min(max === min ? 0 : (max - min) / (1 - Math.abs(max + min - 1)), 0.52);
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const low = lightness - chroma / 2;
  return rgb.map((c) => (low + (max === min ? 0 : ((c / 255 - min) / (max - min)) * chroma)) * 255) as Rgb;
}

export type AccentSet = { light: string; lightTint: string; dark: string; darkTint: string };

/** Light mode uses the accent as given. Dark mode lightens it until it reads on its own dark tint. */
export function accentSet(hex: string): AccentSet {
  const base = parse(hex);
  const lightTint = format(mix(base, WHITE, 0.11));
  const darkTint = format(mix(base, NIGHT, 0.34));
  let dark = hex;
  for (let lightness = 0.5; lightness < 1 && contrast(dark, darkTint) < READABLE; lightness += 0.02) dark = format(atLightness(base, lightness));
  return { light: hex, lightTint, dark, darkTint };
}

/** Feeds the .accented class in globals.css, which picks the light or dark pair. */
export function accentVars(hex: string): CSSProperties {
  const set = accentSet(hex);
  return {
    "--accent-light": set.light,
    "--tint-light": set.lightTint,
    "--accent-dark": set.dark,
    "--tint-dark": set.darkTint,
  } as CSSProperties;
}

export const INTEREST_ACCENT: Record<Interest, string> = {
  software: "#0b57a4",
  ai_data: "#5b3fa8",
  product: "#a13a1f",
  design: "#9b2c5e",
  consulting: "#002676",
  business_finance: "#0f6b4f",
  hardware_robotics: "#7a4f00",
  social_impact: "#0a6673",
};
