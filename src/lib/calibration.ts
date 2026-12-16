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
  yellow: Rgb;
  green: Rgb;
  cyan: Rgb;
  blue: Rgb;
  magenta: Rgb;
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

export function deriveSecondaries(
  white: Rgb,
  red: Rgb,
  green: Rgb,
  blue: Rgb
): Pick<SwitchProfile, "yellow" | "cyan" | "magenta"> {
  const cyanRed = Math.round(
    (green.r * white.g) / 255 + (blue.r * white.b) / 255
  );
  return {
    yellow: clampRgb({ r: white.r, g: white.g, b: Math.max(red.b, green.b) }),
    cyan: clampRgb({ r: cyanRed, g: white.g, b: white.b }),
    magenta: clampRgb({ r: white.r, g: Math.max(red.g, blue.g), b: white.b }),
  };
}

export function createProfileFromTint(
  tintId: SwitchTintId,
  overrides: Partial<SwitchProfile> = {}
): SwitchProfile {
  const preset = getSwitchTint(tintId);
  const white = overrides.white ?? { ...preset.suggestedWhite };
  const red = overrides.red ?? { r: 255, g: 0, b: 0 };
  const green = overrides.green ?? { r: 0, g: 255, b: 0 };
  const blue = overrides.blue ?? { r: 0, g: 0, b: 255 };
  const secondaries = deriveSecondaries(white, red, green, blue);

  return {
    id: `profile-${tintId}`,
    name: `${preset.name} Switches`,
    switchName: preset.name,
    tintId: preset.id,
    housingHex: preset.housingHex,
    white,
    red,
    green,
    blue,
    ...secondaries,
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
  yellow: { r: 255, g: 90, b: 0 }, // #ff5a00
  green: { r: 155, g: 255, b: 0 }, // #9bff00
  cyan: { r: 71, g: 110, b: 113 }, // #476e71
  blue: { r: 31, g: 0, b: 255 }, // #1f00ff
  magenta: { r: 255, g: 0, b: 89 }, // #ff0059
  precisionCalibrated: true,
});

export function normalizeProfile(raw: Partial<SwitchProfile>): SwitchProfile {
  const tintId: SwitchTintId =
    raw.tintId && SWITCH_TINTS.some((t) => t.id === raw.tintId)
      ? raw.tintId
      : "custom";
  const base = createProfileFromTint(tintId, {
    id: raw.id || `profile-${tintId}`,
    name: raw.name,
    switchName: raw.switchName,
    housingHex: raw.housingHex,
    white: raw.white,
    red: raw.red,
    green: raw.green,
    blue: raw.blue,
  });
  return {
    ...base,
    yellow: raw.yellow ?? base.yellow,
    cyan: raw.cyan ?? base.cyan,
    magenta: raw.magenta ?? base.magenta,
    precisionCalibrated: Boolean(raw.precisionCalibrated),
    updatedAt: raw.updatedAt ?? base.updatedAt,
  };
}

/**
 * ICC-style tetrahedral interpolation over the 8 RGB corners
 * (Black, Red, Yellow, Green, Cyan, Blue, Magenta, White).
 */
function tetrahedralInterpolate(
  tr: number,
  tg: number,
  tb: number,
  profile: SwitchProfile
): [number, number, number] {
  const safe =
    profile.yellow && profile.cyan && profile.magenta
      ? profile
      : normalizeProfile(profile);
  const R = safe.red;
  const Y = safe.yellow;
  const G = safe.green;
  const C = safe.cyan;
  const B = safe.blue;
  const M = safe.magenta;
  const W = safe.white;

  const mix3 = (
    w1: number,
    p1: Rgb,
    w2: number,
    p2: Rgb,
    w3: number,
    p3: Rgb
  ): [number, number, number] => [
    w1 * p1.r + w2 * p2.r + w3 * p3.r,
    w1 * p1.g + w2 * p2.g + w3 * p3.g,
    w1 * p1.b + w2 * p2.b + w3 * p3.b,
  ];

  if (tr >= tg && tg >= tb) return mix3(tb, W, tg - tb, Y, tr - tg, R);
  if (tr >= tb && tb >= tg) return mix3(tg, W, tb - tg, M, tr - tb, R);
  if (tg >= tr && tr >= tb) return mix3(tb, W, tr - tb, Y, tg - tr, G);
  if (tg >= tb && tb >= tr) return mix3(tr, W, tb - tr, C, tg - tb, G);
  if (tb >= tr && tr >= tg) return mix3(tg, W, tr - tg, M, tb - tr, B);
  return mix3(tr, W, tg - tr, C, tb - tg, B);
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

  const rawR = (inR / 255) * (minW / wr);
  const rawG = (inG / 255) * (minW / wg);
  const rawB = (inB / 255) * (minW / wb);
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
  const tr = cleanTarget.r / 255;
  const tg = cleanTarget.g / 255;
  const tb = cleanTarget.b / 255;

  const [rawR, rawG, rawB] = tetrahedralInterpolate(tr, tg, tb, profile);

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

/**
 * Inverse of simulateSwitchOutput: given an uncalibrated perceived switch color,
 * recovers the raw RGB target whose uncalibrated output matches it.
 */
export function invertSwitchOutput(seen: Rgb, profile: SwitchProfile): Rgb {
  const sR = clampByte(seen.r);
  const sG = clampByte(seen.g);
  const sB = clampByte(seen.b);
  const seenPeak = Math.max(sR, sG, sB) / 255;
  if (seenPeak === 0) return { r: 0, g: 0, b: 0 };

  const wr = Math.max(12, clampByte(profile.white.r));
  const wg = Math.max(12, clampByte(profile.white.g));
  const wb = Math.max(12, clampByte(profile.white.b));
  const minW = Math.min(wr, wg, wb);

  const relR = (sR / 255) * (wr / minW);
  const relG = (sG / 255) * (wg / minW);
  const relB = (sB / 255) * (wb / minW);
  const relPeak = Math.max(relR, relG, relB);
  if (relPeak === 0) return { r: 0, g: 0, b: 0 };

  const scale = (seenPeak / relPeak) * 255;
  return clampRgb({ r: relR * scale, g: relG * scale, b: relB * scale });
}

function solve3x3(c1: Rgb, c2: Rgb, c3: Rgb, target: Rgb): [number, number, number] | null {
  const a = c1.r, b = c2.r, c = c3.r;
  const d = c1.g, e = c2.g, f = c3.g;
  const g = c1.b, h = c2.b, i = c3.b;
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

  return [
    (A * target.r + D * target.g + G * target.b) / det,
    (B * target.r + E * target.g + H * target.b) / det,
    (C * target.r + F * target.g + I * target.b) / det,
  ];
}

/**
 * Inverse of tetrahedral calibration: given a hex already entered on the keyboard,
 * estimates the corresponding target screen RGB.
 */
export function invertCalibration(keyboardInput: Rgb, profile: SwitchProfile): Rgb {
  const safe =
    profile.yellow && profile.cyan && profile.magenta
      ? profile
      : normalizeProfile(profile);
  const k = clampRgb(keyboardInput);
  const W = safe.white;
  const R = safe.red;
  const Y = safe.yellow;
  const G = safe.green;
  const C = safe.cyan;
  const B = safe.blue;
  const M = safe.magenta;

  // Each tetrahedron maps [wW, wSec, wPri] -> (tr, tg, tb)
  const cases: Array<{
    basis: [Rgb, Rgb, Rgb];
    toRgb: (w1: number, w2: number, w3: number) => [number, number, number];
  }> = [
    { basis: [W, Y, R], toRgb: (w1, w2, w3) => [w1 + w2 + w3, w1 + w2, w1] },
    { basis: [W, M, R], toRgb: (w1, w2, w3) => [w1 + w2 + w3, w1, w1 + w2] },
    { basis: [W, Y, G], toRgb: (w1, w2, w3) => [w1 + w2, w1 + w2 + w3, w1] },
    { basis: [W, C, G], toRgb: (w1, w2, w3) => [w1, w1 + w2 + w3, w1 + w2] },
    { basis: [W, M, B], toRgb: (w1, w2, w3) => [w1 + w2, w1, w1 + w2 + w3] },
    { basis: [W, C, B], toRgb: (w1, w2, w3) => [w1, w1 + w2, w1 + w2 + w3] },
  ];

  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestRgb: Rgb = k;

  for (const item of cases) {
    const solved = solve3x3(item.basis[0], item.basis[1], item.basis[2], k);
    if (!solved) continue;
    const [raw1, raw2, raw3] = solved;
    const sum = raw1 + raw2 + raw3;
    const penalty =
      Math.max(0, -raw1) +
      Math.max(0, -raw2) +
      Math.max(0, -raw3) +
      Math.max(0, sum - 1);

    const w1 = Math.max(0, Math.min(1, raw1));
    const w2 = Math.max(0, Math.min(1 - w1, raw2));
    const w3 = Math.max(0, Math.min(1 - w1 - w2, raw3));

    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      const [tr, tg, tb] = item.toRgb(w1, w2, w3);
      bestRgb = clampRgb({ r: tr * 255, g: tg * 255, b: tb * 255 });
    }
  }

  return bestRgb;
}

export function encodeProfileToQuery(profile: SwitchProfile): string {
  const safe = normalizeProfile(profile);
  const params = new URLSearchParams();
  params.set("n", safe.name.slice(0, 48));
  params.set("t", safe.tintId);
  params.set("w", rgbToHex(safe.white).slice(1));
  params.set("r", rgbToHex(safe.red).slice(1));
  params.set("y", rgbToHex(safe.yellow).slice(1));
  params.set("g", rgbToHex(safe.green).slice(1));
  params.set("c", rgbToHex(safe.cyan).slice(1));
  params.set("b", rgbToHex(safe.blue).slice(1));
  params.set("m", rgbToHex(safe.magenta).slice(1));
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

  const red = parseHex(params.get("r") ?? "") ?? { r: 255, g: 0, b: 0 };
  const green = parseHex(params.get("g") ?? "") ?? { r: 0, g: 255, b: 0 };
  const blue = parseHex(params.get("b") ?? "") ?? { r: 0, g: 0, b: 255 };
  const secondaries = deriveSecondaries(white, red, green, blue);

  return createProfileFromTint(validTint, {
    id: `shared-${wHex}`,
    name: params.get("n") || "Shared Switch Profile",
    white,
    red,
    green,
    blue,
    yellow: parseHex(params.get("y") ?? "") ?? secondaries.yellow,
    cyan: parseHex(params.get("c") ?? "") ?? secondaries.cyan,
    magenta: parseHex(params.get("m") ?? "") ?? secondaries.magenta,
    precisionCalibrated: Boolean(params.get("y") || params.get("c") || params.get("m") || params.get("r")),
  });
}
