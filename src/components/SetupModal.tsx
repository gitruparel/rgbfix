"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Maximize2,
  Sparkles,
  X,
} from "lucide-react";
import {
  Rgb,
  copyToClipboard,
  normalizeHex,
  parseHex,
  rgbToHex,
} from "@/lib/color";
import {
  SWITCH_TINTS,
  SwitchProfile,
  SwitchTintId,
  createProfileFromTint,
  deriveSecondaries,
} from "@/lib/calibration";
import {
  HueAnchor,
  WHITE_NUDGES,
  getPrecisionGuide,
} from "@/data/guides";

interface SetupModalProps {
  open: boolean;
  profile: SwitchProfile;
  initialStep?: 1 | 2 | 3;
  lockSwitchMeta?: boolean;
  onChange: (next: SwitchProfile) => void;
  onClose: () => void;
}

const HUE_TABS: Array<{ key: HueAnchor; label: string; dotHex: string }> = [
  { key: "red", label: "Red", dotHex: "#ff0000" },
  { key: "yellow", label: "Yellow", dotHex: "#ffff00" },
  { key: "green", label: "Green", dotHex: "#00ff00" },
  { key: "cyan", label: "Cyan", dotHex: "#00ffff" },
  { key: "blue", label: "Blue", dotHex: "#0000ff" },
  { key: "magenta", label: "Magenta", dotHex: "#ff00ff" },
];

function SliderRow({
  label,
  value,
  accent,
  onChange,
}: {
  label: string;
  value: number;
  accent: string;
  onChange: (next: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#a1a1a6]">{label}</span>
        <span className="font-mono tabular-nums text-white">{value}</span>
      </div>
      <input
        type="range"
        min={0}
        max={255}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-white/15"
        style={{ accentColor: accent }}
      />
    </div>
  );
}

export default function SetupModal({
  open,
  profile,
  initialStep = 1,
  lockSwitchMeta = false,
  onChange,
  onClose,
}: SetupModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [activeAnchor, setActiveAnchor] = useState<HueAnchor>("red");
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [darkRoomHex, setDarkRoomHex] = useState<string | null>(null);

  useEffect(() => {
    if (!darkRoomHex) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDarkRoomHex(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [darkRoomHex]);

  if (!open) return null;

  const whiteHex = rgbToHex(profile.white);
  const anchorGuide = getPrecisionGuide(profile.tintId, activeAnchor);
  const fallbackSecondaries = deriveSecondaries(
    profile.white,
    profile.red,
    profile.green,
    profile.blue
  );
  const anchorRgb =
    profile[activeAnchor] ??
    ({
      ...fallbackSecondaries,
      red: profile.red,
      green: profile.green,
      blue: profile.blue,
    }[activeAnchor] as Rgb);
  const anchorHex = rgbToHex(anchorRgb);

  const copyHex = async (hex: string) => {
    await copyToClipboard(hex.replace(/^#/, ""));
    setCopiedHex(hex);
    window.setTimeout(() => setCopiedHex(null), 1400);
  };

  const applyWhite = (nextWhite: Rgb) => {
    const nextSecondaries = profile.precisionCalibrated
      ? {}
      : deriveSecondaries(nextWhite, profile.red, profile.green, profile.blue);
    onChange({
      ...profile,
      white: nextWhite,
      ...nextSecondaries,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSelectTint = (tintId: SwitchTintId) => {
    onChange(
      createProfileFromTint(tintId, {
        id: lockSwitchMeta ? profile.id : `profile-${tintId}`,
        name: lockSwitchMeta ? profile.name : undefined,
        switchName: lockSwitchMeta ? profile.switchName : undefined,
      })
    );
  };

  const updateWhiteChannel = (ch: keyof Rgb, val: number) => {
    applyWhite({ ...profile.white, [ch]: Math.max(0, Math.min(255, val)) });
  };

  const updateWhiteHex = (raw: string) => {
    const parsed = parseHex(raw);
    if (parsed) applyWhite(parsed);
  };

  const nudgeRgb = (base: Rgb, [dr, dg, db]: [number, number, number]): Rgb => ({
    r: Math.max(0, Math.min(255, base.r + dr)),
    g: Math.max(0, Math.min(255, base.g + dg)),
    b: Math.max(0, Math.min(255, base.b + db)),
  });

  const updateAnchor = (nextRgb: Rgb) => {
    onChange({
      ...profile,
      [activeAnchor]: nextRgb,
      precisionCalibrated: true,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard RGB Setup"
        className="fixed inset-x-0 top-14 bottom-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md overflow-y-auto"
      >
        <div className="relative w-full max-w-xl max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-[28px] bg-[#0b0b0e] border border-white/[0.12] p-6 sm:p-7 shadow-[0_32px_90px_rgba(0,0,0,0.9)] space-y-5 my-auto">
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#86868b]">
              <span className={step === 1 ? "text-white" : ""}>1. Switch</span>
              <span>/</span>
              <span className={step === 2 ? "text-white" : ""}>2. White</span>
              <span>/</span>
              <span className={step === 3 ? "text-white" : ""}>3. 6 Hues</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close setup"
              className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#a1a1a6] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step 1: Switch Color */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-white">
                  What color are your switches?
                </h2>
                <p className="mt-1 text-sm text-[#a1a1a6]">
                  Pick the closest housing tint to load a starting profile.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SWITCH_TINTS.map((tint) => {
                  const selected = profile.tintId === tint.id;
                  return (
                    <button
                      key={tint.id}
                      type="button"
                      onClick={() => handleSelectTint(tint.id)}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-all ${
                        selected
                          ? "bg-white/[0.12] border-[#0071e3]"
                          : "bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.07]"
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-lg border border-white/20 shrink-0"
                        style={{
                          backgroundColor: tint.housingHex,
                          boxShadow: `0 0 12px ${tint.housingHex}55`,
                        }}
                      />
                      <span className="text-xs font-medium text-white truncate">
                        {tint.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white transition-colors"
                >
                  <span>Next: Calibrate White</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Calibrate White */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-white">
                  Calibrate pure white
                </h2>
                <p className="mt-1 text-sm text-[#a1a1a6]">
                  Paste a working white hex or tap what tint you see until a key glows
                  neutral white.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl p-4 bg-white text-[#1d1d1f] flex flex-col justify-between min-h-24">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-zinc-500">
                      Target
                    </span>
                    <button
                      type="button"
                      onClick={() => setDarkRoomHex("#ffffff")}
                      className="p-1 rounded bg-black/5 hover:bg-black/10"
                      title="Open fullscreen white reference (Esc to exit)"
                    >
                      <Maximize2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="font-mono text-sm font-semibold">#ffffff</div>
                </div>

                <div
                  className="rounded-2xl p-4 border border-white/20 flex flex-col justify-between min-h-24"
                  style={{ backgroundColor: whiteHex }}
                >
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-black/55 text-white self-start">
                    Keyboard
                  </span>
                  <div className="flex items-center justify-between rounded-lg px-2 py-1 bg-black/60 text-white">
                    <span className="font-mono text-sm font-semibold">{whiteHex}</span>
                    <button
                      type="button"
                      onClick={() => copyHex(whiteHex)}
                      aria-label="Copy white hex"
                    >
                      {copiedHex === whiteHex ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <input
                type="text"
                aria-label="Paste calibrated white hex"
                key={whiteHex}
                defaultValue={whiteHex}
                onChange={(e) => {
                  if (normalizeHex(e.target.value)) updateWhiteHex(e.target.value);
                }}
                onBlur={(e) => updateWhiteHex(e.target.value)}
                placeholder="#ff5a89"
                className="w-full px-3.5 py-2 rounded-xl bg-white/[0.06] border border-white/12 font-mono text-sm text-white focus:outline-none focus:border-[#0071e3]"
              />

              <div className="space-y-1.5">
                <div className="text-[11px] text-[#86868b]">
                  Key looks tinted? Tap what you see:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {WHITE_NUDGES.map((nudge) => (
                    <button
                      key={nudge.label}
                      type="button"
                      onClick={() => applyWhite(nudgeRgb(profile.white, nudge.delta))}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] bg-white/[0.06] hover:bg-white/[0.12] text-white transition-colors"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/25"
                        style={{ backgroundColor: nudge.dotHex }}
                      />
                      <span>{nudge.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl p-4 bg-white/[0.03] border border-white/[0.08] space-y-3">
                <SliderRow
                  label="Red"
                  value={profile.white.r}
                  accent="#ff453a"
                  onChange={(v) => updateWhiteChannel("r", v)}
                />
                <SliderRow
                  label="Green"
                  value={profile.white.g}
                  accent="#30d158"
                  onChange={(v) => updateWhiteChannel("g", v)}
                />
                <SliderRow
                  label="Blue"
                  value={profile.white.b}
                  accent="#0a84ff"
                  onChange={(v) => updateWhiteChannel("b", v)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {!lockSwitchMeta ? (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-white"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-white/[0.08] hover:bg-white/[0.15] text-white transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#2997ff]" />
                    <span>Boost Accuracy (6 Hues)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Use White &amp; Convert</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: 6 Hue Corners */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-white">
                  Calibrate the 6 hue corners
                </h2>
                <p className="mt-1 text-sm text-[#a1a1a6]">
                  Match Red, Yellow, Green, Cyan, Blue, and Magenta for accurate color
                  mixes.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {HUE_TABS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveAnchor(item.key)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                      activeAnchor === item.key
                        ? "bg-[#0071e3] text-white"
                        : "bg-white/[0.06] text-[#a1a1a6] hover:text-white"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/25"
                      style={{ backgroundColor: item.dotHex }}
                    />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl p-3.5 bg-white/[0.04] border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-9 h-9 rounded-xl border border-white/20 shrink-0"
                      style={{ backgroundColor: anchorGuide.targetHex }}
                    />
                    <div>
                      <div className="text-xs font-medium text-white">
                        Target {anchorGuide.label} ({anchorGuide.targetHex})
                      </div>
                      <div className="text-[11px] text-[#a1a1a6]">
                        {anchorGuide.hint}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDarkRoomHex(anchorGuide.targetHex)}
                    className="p-2 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-white shrink-0"
                    title="Open fullscreen target color (Esc to exit)"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.07]">
                  <span className="text-[11px] text-[#86868b] mr-1">Key looks:</span>
                  {anchorGuide.nudges.map((nudge) => (
                    <button
                      key={nudge.label}
                      type="button"
                      onClick={() => updateAnchor(nudgeRgb(anchorRgb, nudge.delta))}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] bg-white/[0.06] hover:bg-white/[0.12] text-white transition-colors"
                    >
                      <span
                        className="w-2 h-2 rounded-full border border-white/25"
                        style={{ backgroundColor: nudge.dotHex }}
                      />
                      <span>{nudge.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="w-9 h-9 rounded-xl border border-white/20 shrink-0"
                  style={{ backgroundColor: anchorHex }}
                />
                <input
                  type="text"
                  aria-label={`Paste calibrated ${anchorGuide.label} hex`}
                  key={activeAnchor + anchorHex}
                  defaultValue={anchorHex}
                  onChange={(e) => {
                    if (normalizeHex(e.target.value)) {
                      const parsed = parseHex(e.target.value);
                      if (parsed) updateAnchor(parsed);
                    }
                  }}
                  onBlur={(e) => {
                    const parsed = parseHex(e.target.value);
                    if (parsed) updateAnchor(parsed);
                  }}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-white/[0.06] border border-white/12 font-mono text-sm text-white focus:outline-none focus:border-[#0071e3]"
                />
                <button
                  type="button"
                  onClick={() => copyHex(anchorHex)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white"
                >
                  {copiedHex === anchorHex ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedHex === anchorHex ? "Copied" : "Copy"}</span>
                </button>
              </div>

              <div className="rounded-2xl p-4 bg-white/[0.03] border border-white/[0.08] space-y-3">
                <SliderRow
                  label="Red"
                  value={anchorRgb.r}
                  accent="#ff453a"
                  onChange={(v) => updateAnchor({ ...anchorRgb, r: v })}
                />
                <SliderRow
                  label="Green"
                  value={anchorRgb.g}
                  accent="#30d158"
                  onChange={(v) => updateAnchor({ ...anchorRgb, g: v })}
                />
                <SliderRow
                  label="Blue"
                  value={anchorRgb.b}
                  accent="#0a84ff"
                  onChange={(v) => updateAnchor({ ...anchorRgb, b: v })}
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save &amp; Convert</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {darkRoomHex && (
        <div
          className="fixed inset-x-0 top-14 bottom-0 z-[60] flex items-center justify-center p-6"
          style={{ backgroundColor: darkRoomHex }}
        >
          <button
            type="button"
            onClick={() => setDarkRoomHex(null)}
            className="fixed top-20 right-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-black/75 text-white text-xs font-medium backdrop-blur-md border border-white/20"
          >
            <X className="w-4 h-4" />
            Exit ({darkRoomHex}) · Esc
          </button>
        </div>
      )}
    </>
  );
}
