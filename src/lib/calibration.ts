import { Rgb, clampByte, clampRgb, parseHex, rgbToHex } from "./color";

export type SwitchTintId =
  | "cyan-teal"
  | "clear"
  | "blue"
  | "green"
  | "amber"
  | "pink-red"
  | "purple"
  | "smoke"
  | "custom";

export interface SwitchTintPreset {
  id: SwitchTintId;
  name: string;
  housingHex: string;
  suggestedWhite: Rgb;
}

export interface SwitchProfile {
  id: string;
  name: string;
  switchName: string;
  tintId: SwitchTintId;
  housingHex: string;
  white: Rgb;
  red: Rgb;
  green: Rgb;
  blue: Rgb;
  midGray: Rgb;
  precisionCalibrated: boolean;
  updatedAt: string;
}

export interface CalibratedResult {
  target: Rgb;
  targetHex: string;
  calibrated: Rgb;
  calibratedHex: string;
  simulatedUncalibrated: Rgb;
  simulatedUncalibratedHex: string;
  clipped: boolean;
  clippedChannels: Array<"R" | "G" | "B">;
}

export const SWITCH_TINTS: SwitchTintPreset[] = [
  { id: "cyan-teal", name: "Cyan / Teal", housingHex: "#22d3c5", suggestedWhite: { r: 255, g: 90, b: 137 } },
  { id: "clear", name: "Clear / Milky", housingHex: "#e5e7eb", suggestedWhite: { r: 255, g: 242, b: 235 } },
  { id: "blue", name: "Ice / Cobalt Blue", housingHex: "#3b82f6", suggestedWhite: { r: 255, g: 138, b: 89 } },
  { id: "green", name: "Mint / Emerald", housingHex: "#22c55e", suggestedWhite: { r: 255, g: 94, b: 184 } },
  { id: "amber", name: "Amber / Tangerine", housingHex: "#f59e0b", suggestedWhite: { r: 133, g: 168, b: 255 } },
  { id: "pink-red", name: "Rose / Coral", housingHex: "#fb7185", suggestedWhite: { r: 112, g: 232, b: 255 } },
  { id: "purple", name: "Lavender / Violet", housingHex: "#a855f7", suggestedWhite: { r: 156, g: 255, b: 102 } },
  { id: "smoke", name: "Smoke / Ink", housingHex: "#52525b", suggestedWhite: { r: 255, g: 230, b: 215 } },
  { id: "custom", name: "Custom Tint", housingHex: "#8e8e93", suggestedWhite: { r: 255, g: 255, b: 255 } },
];

export function getSwitchTint(id: SwitchTintId): SwitchTintPreset {
  return SWITCH_TINTS.find((t) => t.id === id) ?? SWITCH_TINTS[0];
}

export function defaultMidGrayForWhite(white: Rgb): Rgb {
  return {
    r: Math.round((white.r * 128) / 255),
    g: Math.round((white.g * 128) / 255),
    b: Math.round((white.b * 128) / 255),
  };
}

export function createProfileFromTint(
  tintId: SwitchTintId,
  overrides: Partial<SwitchProfile> = {}
): SwitchProfile {
  const preset = getSwitchTint(tintId);
  const white = overrides.white ?? { ...preset.suggestedWhite };
  return {
    id: `profile-${tintId}`,
    name: `${preset.name} Switches`,
    switchName: preset.name,
    tintId: preset.id,
    housingHex: preset.housingHex,
    white,
    red: { r: 255, g: 0, b: 0 },
    green: { r: 0, g: 255, b: 0 },
    blue: { r: 0, g: 0, b: 255 },
    midGray: defaultMidGrayForWhite(white),
    precisionCalibrated: false,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

export const URX_CORE75_DEFAULT_PROFILE: SwitchProfile = createProfileFromTint("cyan-teal", {
  id: "urx-core75-teal-zen",
  name: "URX Core75 — Teal Zen",
  switchName: "Teal Zen",
  housingHex: "#1ec9ba",
  white: { r: 255, g: 90, b: 137 }, // #ff5a89
  red: { r: 255, g: 0, b: 0 }, // #ff0000
  green: { r: 155, g: 255, b: 0 }, // #9bff00
  blue: { r: 31, g: 0, b: 255 }, // #1f00ff
  midGray: { r: 128, g: 45, b: 69 }, // #802d45
  precisionCalibrated: true,
});

function invert3x3(m: number[][]): number[][] | null {
  const [a, b, c] = m[0];
  const [d, e, f] = m[1];
  const [g, h, i] = m[2];
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const D = -(b * i - c * h);
  const E = a * i - c * g;
  const F = -(a * h - b * g);
  const G = b * f - c * e;
  const H = -(a * f - c * d);
  const I = a * e - b * d;
  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-6) return null;

  const invDet = 1 / det;
  return [
    [A * invDet, D * invDet, G * invDet],
    [B * invDet, E * invDet, H * invDet],
    [C * invDet, F * invDet, I * invDet],
  ];
}

function computeChannelMatrix(profile: SwitchProfile): number[][] {
  const w = [profile.white.r / 255, profile.white.g / 255, profile.white.b / 255];
  const cR = [profile.red.r / 255, profile.red.g / 255, profile.red.b / 255];
  const cG = [profile.green.r / 255, profile.green.g / 255, profile.green.b / 255];
  const cB = [profile.blue.r / 255, profile.blue.g / 255, profile.blue.b / 255];

  const inv = invert3x3([
    [cR[0], cG[0], cB[0]],
    [cR[1], cG[1], cB[1]],
    [cR[2], cG[2], cB[2]],
  ]);

  if (inv) {
    const aR = inv[0][0] * w[0] + inv[0][1] * w[1] + inv[0][2] * w[2];
    const aG = inv[1][0] * w[0] + inv[1][1] * w[1] + inv[1][2] * w[2];
    const aB = inv[2][0] * w[0] + inv[2][1] * w[1] + inv[2][2] * w[2];
    if (aR > 0.01 && aG > 0.01 && aB > 0.01) {
      return [
        [cR[0] * aR, cG[0] * aG, cB[0] * aB],
        [cR[1] * aR, cG[1] * aG, cB[1] * aB],
        [cR[2] * aR, cG[2] * aG, cB[2] * aB],
      ];
    }
  }

  return [
    [w[0], 0, 0],
    [0, w[1], 0],
    [0, 0, w[2]],
  ];
}

export function computeChannelGammas(profile: SwitchProfile): [number, number, number] {
  const lnHalf = Math.log(128 / 255);
  const solve = (midVal: number, whiteVal: number): number => {
    if (whiteVal < 8 || midVal <= 0 || midVal >= whiteVal) return 1.0;
    const g = Math.log(midVal / whiteVal) / lnHalf;
    return Number.isFinite(g) ? Math.max(0.45, Math.min(2.6, g)) : 1.0;
  };

  return [
    solve(profile.midGray?.r ?? 0, profile.white.r),
    solve(profile.midGray?.g ?? 0, profile.white.g),
    solve(profile.midGray?.b ?? 0, profile.white.b),
  ];
}

export function simulateSwitchOutput(ledInput: Rgb, profile: SwitchProfile): Rgb {
  const inR = clampByte(ledInput.r);
  const inG = clampByte(ledInput.g);
  const inB = clampByte(ledInput.b);
  const inputPeak = Math.max(inR, inG, inB) / 255;
  if (inputPeak === 0) return { r: 0, g: 0, b: 0 };

  const wr = Math.max(12, clampByte(profile.white.r));
  const wg = Math.max(12, clampByte(profile.white.g));
  const wb = Math.max(12, clampByte(profile.white.b));
  const minW = Math.min(wr, wg, wb);

  const [gammaR, gammaG, gammaB] = computeChannelGammas(profile);
  const rawR = Math.pow((inR / 255) * (minW / wr), 1 / gammaR);
  const rawG = Math.pow((inG / 255) * (minW / wg), 1 / gammaG);
  const rawB = Math.pow((inB / 255) * (minW / wb), 1 / gammaB);
  const rawPeak = Math.max(rawR, rawG, rawB);
  if (rawPeak === 0) return { r: 0, g: 0, b: 0 };

  const scale = (inputPeak / rawPeak) * 255;
  return {
    r: clampByte(rawR * scale),
    g: clampByte(rawG * scale),
    b: clampByte(rawB * scale),
  };
}

export function calibrateColor(target: Rgb, profile: SwitchProfile): CalibratedResult {
  const cleanTarget = clampRgb(target);
  const [gammaR, gammaG, gammaB] = computeChannelGammas(profile);
  const tr = Math.pow(cleanTarget.r / 255, gammaR);
  const tg = Math.pow(cleanTarget.g / 255, gammaG);
  const tb = Math.pow(cleanTarget.b / 255, gammaB);

  const mat = computeChannelMatrix(profile);
  const rawR = (mat[0][0] * tr + mat[0][1] * tg + mat[0][2] * tb) * 255;
  const rawG = (mat[1][0] * tr + mat[1][1] * tg + mat[1][2] * tb) * 255;
  const rawB = (mat[2][0] * tr + mat[2][1] * tg + mat[2][2] * tb) * 255;

  const clippedChannels: Array<"R" | "G" | "B"> = [];
  if (rawR < -0.5 || rawR > 255.5) clippedChannels.push("R");
  if (rawG < -0.5 || rawG > 255.5) clippedChannels.push("G");
  if (rawB < -0.5 || rawB > 255.5) clippedChannels.push("B");

  const calibrated = clampRgb({ r: rawR, g: rawG, b: rawB });
  const simulatedUncalibrated = simulateSwitchOutput(cleanTarget, profile);

  return {
    target: cleanTarget,
    targetHex: rgbToHex(cleanTarget),
    calibrated,
    calibratedHex: rgbToHex(calibrated),
    simulatedUncalibrated,
    simulatedUncalibratedHex: rgbToHex(simulatedUncalibrated),
    clipped: clippedChannels.length > 0,
    clippedChannels,
  };
}

export function encodeProfileToQuery(profile: SwitchProfile): string {
  const params = new URLSearchParams();
  params.set("n", profile.name.slice(0, 48));
  params.set("t", profile.tintId);
  params.set("w", rgbToHex(profile.white).slice(1));
  params.set("r", rgbToHex(profile.red).slice(1));
  params.set("g", rgbToHex(profile.green).slice(1));
  params.set("b", rgbToHex(profile.blue).slice(1));
  params.set("m", rgbToHex(profile.midGray ?? defaultMidGrayForWhite(profile.white)).slice(1));
  return params.toString();
}

export function decodeProfileFromQuery(search: string): SwitchProfile | null {
  const params = new URLSearchParams(search);
  const wHex = params.get("w");
  if (!wHex) return null;
  const white = parseHex(wHex);
  if (!white) return null;

  const tintParam = (params.get("t") as SwitchTintId) || "custom";
  const validTint = SWITCH_TINTS.some((t) => t.id === tintParam) ? tintParam : "custom";

  return createProfileFromTint(validTint, {
    id: `shared-${wHex}`,
    name: params.get("n") || "Shared Switch Profile",
    white,
    red: parseHex(params.get("r") ?? "") ?? { r: 255, g: 0, b: 0 },
    green: parseHex(params.get("g") ?? "") ?? { r: 0, g: 255, b: 0 },
    blue: parseHex(params.get("b") ?? "") ?? { r: 0, g: 0, b: 255 },
    midGray: parseHex(params.get("m") ?? "") ?? defaultMidGrayForWhite(white),
    precisionCalibrated: Boolean(params.get("m") || params.get("r")),
  });
}
