import { SwitchTintId } from "@/lib/calibration";

export type PrecisionAnchor = "red" | "green" | "blue" | "midGray";

export interface VisualNudge {
  label: string;
  dotHex: string;
  delta: [number, number, number];
}

export interface AnchorGuide {
  label: string;
  targetHex: string;
  hint: string;
  nudges: VisualNudge[];
}

export const WHITE_NUDGES: VisualNudge[] = [
  { label: "Too Cyan", dotHex: "#22d3c5", delta: [10, -10, -8] },
  { label: "Too Pink", dotHex: "#fb7185", delta: [-10, 8, -8] },
  { label: "Too Green", dotHex: "#22c55e", delta: [8, -12, 8] },
  { label: "Too Blue", dotHex: "#3b82f6", delta: [10, 8, -12] },
  { label: "Too Warm", dotHex: "#f59e0b", delta: [-10, -8, 12] },
];

const RED_NUDGES: VisualNudge[] = [
  { label: "Too Orange", dotHex: "#fb923c", delta: [0, -10, 12] },
  { label: "Too Pink", dotHex: "#f472b6", delta: [0, 0, -12] },
  { label: "Too Magenta", dotHex: "#e879f9", delta: [0, 12, -12] },
];

const GREEN_NUDGES: VisualNudge[] = [
  { label: "Too Aqua", dotHex: "#2dd4bf", delta: [18, 0, -12] },
  { label: "Too Lime", dotHex: "#a3e635", delta: [-18, 0, 10] },
  { label: "Too Cool", dotHex: "#38bdf8", delta: [12, 0, -16] },
];

const BLUE_NUDGES: VisualNudge[] = [
  { label: "Too Teal", dotHex: "#06b6d4", delta: [12, -12, 0] },
  { label: "Too Violet", dotHex: "#a855f7", delta: [-12, 10, 0] },
];

const GRAY_NUDGES: VisualNudge[] = [
  { label: "Too Bright", dotHex: "#e5e7eb", delta: [-10, -6, -8] },
  { label: "Too Dark", dotHex: "#3f3f46", delta: [10, 6, 8] },
  { label: "Too Cyan", dotHex: "#22d3c5", delta: [8, -8, -6] },
  { label: "Too Warm", dotHex: "#f59e0b", delta: [-8, -6, 10] },
];

const RED_HINTS: Record<SwitchTintId, string> = {
  "cyan-teal": "Usually stays #ff0000. If slightly orange, add tiny Blue (e.g. #ff0010).",
  blue: "Usually stays #ff0000. Keep Green & Blue at 0 unless it leans orange.",
  green: "Usually stays #ff0000. Add tiny Blue only if it shifts toward orange.",
  amber: "If amber pushes red toward orange, add tiny Blue (e.g. #ff0016) to deepen it.",
  "pink-red": "If red looks slightly magenta/pink, add tiny Green (e.g. #ff1200) until true red.",
  purple: "If violet housing cools red into magenta, add tiny Green (e.g. #ff1400) and zero Blue.",
  clear: "Usually stays #ff0000. Nudge only if raw LEDs lean warm or magenta.",
  smoke: "Usually stays #ff0000. Lower slightly only if red overpowers other primaries.",
  custom: "Match pure red on screen. Keep Green & Blue at 0 unless hue shifts.",
};

const GREEN_HINTS: Record<SwitchTintId, string> = {
  "cyan-teal": "If green looks mint/aqua, raise Red (e.g. #9bff00) until true grass green.",
  blue: "If blue housing turns green cyan/teal, raise Red (e.g. #60ff00) and keep Blue at 0.",
  green: "Usually stays #00ff00. Add tiny Red only if it looks cool/minty.",
  amber: "If amber warms green into yellow-lime, add tiny Blue (e.g. #00ff20) and zero Red.",
  "pink-red": "Keep Green at 255. Add tiny Blue (e.g. #00ff18) if it looks too yellow-lime.",
  purple: "Keep Green at 255. Nudge Blue slightly only if green shifts yellow.",
  clear: "If raw green LED looks slightly cool/mint, add tiny Red (e.g. #18ff00).",
  smoke: "Keep Green at 255; add tiny Red or Blue if hue shifts.",
  custom: "If green looks aqua, raise Red; if too lime/yellow, raise Blue slightly.",
};

const BLUE_HINTS: Record<SwitchTintId, string> = {
  "cyan-teal": "If blue looks teal/cyan, raise Red slightly (e.g. #1f00ff) until true royal blue.",
  green: "If green housing turns blue cyan, raise Red slightly (e.g. #2800ff) until true blue.",
  blue: "Usually stays #0000ff. Lower Green to 0 and add tiny Red only if it looks cyan.",
  amber: "Blue is heavily absorbed; keep Blue at 255 and add tiny Green (#0014ff) only if violet.",
  "pink-red": "If rose tint makes blue look violet/purple, zero Red and add tiny Green (e.g. #0020ff).",
  purple: "If purple housing makes blue look violet, keep Red at 0 and add tiny Green (e.g. #0024ff).",
  clear: "If blue looks slightly icy/cyan, raise Red slightly (e.g. #1000ff).",
  smoke: "Usually stays #0000ff. Raise Red slightly only if it looks cyan.",
  custom: "If blue looks teal/cyan, raise Red slightly; if violet, add tiny Green.",
};

export function getPrecisionGuide(
  tintId: SwitchTintId,
  anchor: PrecisionAnchor
): AnchorGuide {
  if (anchor === "red") {
    return {
      label: "Red",
      targetHex: "#ff0000",
      hint: RED_HINTS[tintId],
      nudges: RED_NUDGES,
    };
  }
  if (anchor === "green") {
    return {
      label: "Green",
      targetHex: "#00ff00",
      hint: GREEN_HINTS[tintId],
      nudges: GREEN_NUDGES,
    };
  }
  if (anchor === "blue") {
    return {
      label: "Blue",
      targetHex: "#0000ff",
      hint: BLUE_HINTS[tintId],
      nudges: BLUE_NUDGES,
    };
  }
  return {
    label: "50% Gray",
    targetHex: "#808080",
    hint: "Start near half of your White hex (e.g. #802d45). Match screen gray brightness so midtones stay accurate.",
    nudges: GRAY_NUDGES,
  };
}
