import { SwitchTintId } from "@/lib/calibration";

export type HueAnchor = "red" | "yellow" | "green" | "cyan" | "blue" | "magenta";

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

const NUDGES: Record<HueAnchor, VisualNudge[]> = {
  red: [
    { label: "Too Orange", dotHex: "#fb923c", delta: [0, -10, 12] },
    { label: "Too Pink", dotHex: "#f472b6", delta: [0, 0, -12] },
    { label: "Too Magenta", dotHex: "#e879f9", delta: [0, 12, -12] },
  ],
  yellow: [
    { label: "Too Green", dotHex: "#4ade80", delta: [12, -12, 0] },
    { label: "Too Orange", dotHex: "#fb923c", delta: [-10, 12, 0] },
  ],
  green: [
    { label: "Too Aqua", dotHex: "#2dd4bf", delta: [18, 0, -12] },
    { label: "Too Lime", dotHex: "#a3e635", delta: [-18, 0, 10] },
  ],
  cyan: [
    { label: "Too Green", dotHex: "#34d399", delta: [0, -10, 12] },
    { label: "Too Blue", dotHex: "#60a5fa", delta: [0, 10, -12] },
  ],
  blue: [
    { label: "Too Teal", dotHex: "#06b6d4", delta: [12, -12, 0] },
    { label: "Too Violet", dotHex: "#a855f7", delta: [-12, 10, 0] },
  ],
  magenta: [
    { label: "Too Pink/Blue", dotHex: "#c084fc", delta: [10, 0, -16] },
    { label: "Too Red", dotHex: "#f87171", delta: [-10, 0, 16] },
  ],
};

const TARGET_META: Record<HueAnchor, { label: string; targetHex: string }> = {
  red: { label: "Red", targetHex: "#ff0000" },
  yellow: { label: "Yellow", targetHex: "#ffff00" },
  green: { label: "Green", targetHex: "#00ff00" },
  cyan: { label: "Cyan", targetHex: "#00ffff" },
  blue: { label: "Blue", targetHex: "#0000ff" },
  magenta: { label: "Magenta", targetHex: "#ff00ff" },
};

const HINTS: Partial<Record<SwitchTintId, Partial<Record<HueAnchor, string>>>> = {
  "cyan-teal": {
    red: "Usually stays #ff0000. Add tiny Blue only if it shifts orange.",
    yellow: "If yellow looks greenish, keep Red at 255 and lower Green (e.g. #ff5a00).",
    green: "If green looks mint/aqua, raise Red (e.g. #9bff00) until true grass green.",
    cyan: "Balance Green and Blue; add slight Red (e.g. #476e71) if too neon teal.",
    blue: "If blue looks teal/cyan, raise Red slightly (e.g. #1f00ff) until true royal blue.",
    magenta: "Teal housings let Blue dominate — lower Blue (e.g. #ff0059) until true magenta.",
  },
  blue: {
    yellow: "Keep Red at 255 and lower Blue to 0; raise Green if yellow looks too orange.",
    green: "If blue housing shifts green teal, raise Red (e.g. #60ff00) and keep Blue at 0.",
    blue: "Usually stays #0000ff. Lower Green to 0.",
    magenta: "Lower Blue until Red + Blue balances cleanly without leaning purple.",
  },
  green: {
    yellow: "Lower Green until Red + Green hits pure yellow without a lime cast.",
    blue: "Raise Red slightly (e.g. #2800ff) if green housing pulls blue toward cyan.",
    magenta: "Boost Red & Blue while keeping Green at 0.",
  },
  amber: {
    red: "Add tiny Blue (#ff0016) if amber housing makes red look orange.",
    yellow: "Lower Green slightly if yellow looks too lime, or keep Red at 255.",
    blue: "Keep Blue at 255; add tiny Green (#0014ff) only if it leans violet.",
    cyan: "Keep Blue at 255 and lower Green until clean cyan.",
  },
  "pink-red": {
    red: "Add tiny Green (#ff1200) if red leans magenta.",
    yellow: "Lower Red or raise Green until pure yellow instead of orange.",
    blue: "Keep Red at 0 and add tiny Green (#0020ff) if rose tint shifts blue violet.",
    magenta: "Lower Red so Red doesn't overpower Blue into hot pink.",
  },
  purple: {
    red: "Add tiny Green (#ff1400) if violet housing cools red toward magenta.",
    blue: "Keep Red at 0 and add tiny Green (#0024ff) if blue looks purple.",
    magenta: "Pull Blue down slightly if magenta shifts violet.",
  },
};

const DEFAULT_HINTS: Record<HueAnchor, string> = {
  red: "Match pure red on screen. Keep Green & Blue at 0 unless hue shifts.",
  yellow: "Match pure yellow. Lower Green if lime; lower Red if orange.",
  green: "Match pure grass green. Raise Red if aqua; raise Blue if lime.",
  cyan: "Match pure sky cyan. Adjust Green vs Blue balance.",
  blue: "Match royal blue. Raise Red if teal; add tiny Green if violet.",
  magenta: "Match pure magenta. Lower Blue if violet; lower Red if hot pink.",
};

export function getPrecisionGuide(
  tintId: SwitchTintId,
  anchor: HueAnchor
): AnchorGuide {
  const meta = TARGET_META[anchor];
  return {
    label: meta.label,
    targetHex: meta.targetHex,
    hint: HINTS[tintId]?.[anchor] ?? DEFAULT_HINTS[anchor],
    nudges: NUDGES[anchor],
  };
}
