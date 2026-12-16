"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  Download,
  Plus,
  Share2,
  Sliders,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  Rgb,
  copyToClipboard,
  getContrastTextColor,
  parseHex,
  rgbToHex,
} from "@/lib/color";
import {
  SwitchProfile,
  calibrateColor,
  encodeProfileToQuery,
  invertCalibration,
  invertSwitchOutput,
  normalizeProfile,
} from "@/lib/calibration";
import { useSavedColors } from "@/hooks/useSavedColors";
import ColorPickerCanvas from "./ColorPickerCanvas";
import KeyboardPreview75 from "./KeyboardPreview75";

const QUICK_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: "Pure White", hex: "#ffffff" },
  { label: "Warm White", hex: "#ffebd4" },
  { label: "Blue", hex: "#0071e3" },
  { label: "Red", hex: "#ff3b30" },
  { label: "Amber", hex: "#ff9500" },
  { label: "Green", hex: "#34c759" },
];

interface ConverterStudioProps {
  profile: SwitchProfile;
  savedProfiles: SwitchProfile[];
  targetColor: Rgb;
  onTargetColorChange: (rgb: Rgb) => void;
  onProfileChange: (next: SwitchProfile) => void;
  onSaveProfile: (profile: SwitchProfile) => void;
  onDeleteProfile: (id: string) => void;
  onOpenWizard: () => void;
}

type StudioTab = "keyboard" | "profiles";
type EditableBox = "calibrated" | "target" | "uncalibrated";

export default function ConverterStudio({
  profile,
  savedProfiles,
  targetColor,
  onTargetColorChange,
  onProfileChange,
  onSaveProfile,
  onDeleteProfile,
  onOpenWizard,
}: ConverterStudioProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab | null>(null);
  const [showColorSaveInput, setShowColorSaveInput] = useState(false);
  const [editingBox, setEditingBox] = useState<EditableBox | null>(null);
  const [boxDraft, setBoxDraft] = useState("");
  const [overrideCalHex, setOverrideCalHex] = useState<string | null>(null);
  const [overrideUncalHex, setOverrideUncalHex] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const profileNameInputRef = useRef<HTMLInputElement | null>(null);
  const colorLabelInputRef = useRef<HTMLInputElement | null>(null);
  const { savedColors, saveColor, deleteColor } = useSavedColors();

  const result = useMemo(
    () => calibrateColor(targetColor, profile),
    [targetColor, profile]
  );

  const copyWithBadge = async (id: string, text: string) => {
    await copyToClipboard(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleShareUrl = () => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/?${encodeProfileToQuery(profile)}`;
    copyWithBadge("share-url", shareUrl);
  };

  const downloadJson = (filename: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    downloadJson(
      `${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`,
      profile
    );
  };

  const handleExportColorsJson = () => {
    const colors = savedColors.map((saved) => {
      const rgb = parseHex(saved.hex);
      const calibrated = rgb ? calibrateColor(rgb, profile) : null;
      return {
        label: saved.label,
        targetHex: saved.hex,
        calibratedHex: calibrated?.calibratedHex ?? null,
        calibratedRgb: calibrated?.calibrated ?? null,
      };
    });
    downloadJson("rgbfix-colors.json", {
      profile: profile.name,
      whiteHex: rgbToHex(profile.white),
      colors,
    });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<SwitchProfile>;
      if (parsed && parsed.white && typeof parsed.white.r === "number") {
        onProfileChange(
          normalizeProfile({
            ...parsed,
            id: parsed.id || `imported-${Date.now()}`,
            updatedAt: new Date().toISOString(),
          })
        );
      }
    } catch {
      // Ignore invalid JSON
    }
    e.target.value = "";
  };

  const handleSaveCustomProfile = () => {
    const customName =
      profileNameInputRef.current?.value.trim() || profile.name;
    const existingMatch = savedProfiles.find(
      (item) => item.id === profile.id && item.name === customName
    );
    const nextProfile: SwitchProfile = {
      ...profile,
      id: existingMatch ? profile.id : `profile-${Date.now()}`,
      name: customName,
      updatedAt: new Date().toISOString(),
    };
    onSaveProfile(nextProfile);
    onProfileChange(nextProfile);
    setCopiedId("saved-profile");
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const setTargetFromPickerOrPreset = (rgb: Rgb) => {
    setOverrideCalHex(null);
    setOverrideUncalHex(null);
    onTargetColorChange(rgb);
  };

  const applyBoxHex = (box: EditableBox, raw: string, fullSixOnly = false) => {
    const cleaned = raw.trim().replace(/^#/, "");
    if (fullSixOnly && !/^[0-9a-fA-F]{6}$/.test(cleaned)) return;
    const parsed = parseHex(raw);
    if (!parsed) return;
    const normalized = rgbToHex(parsed);
    if (box === "target") {
      setOverrideCalHex(null);
      setOverrideUncalHex(null);
      onTargetColorChange(parsed);
    } else if (box === "uncalibrated") {
      setOverrideCalHex(null);
      setOverrideUncalHex(normalized);
      onTargetColorChange(invertSwitchOutput(parsed, profile));
    } else {
      setOverrideUncalHex(null);
      setOverrideCalHex(normalized);
      onTargetColorChange(invertCalibration(parsed, profile));
    }
  };

  const startEditingBox = (box: EditableBox, currentHex: string) => {
    setEditingBox(box);
    setBoxDraft(currentHex.replace(/^#/, ""));
  };

  const displayedCalHex = overrideCalHex ?? result.calibratedHex;
  const displayedCalRgb = parseHex(displayedCalHex) ?? result.calibrated;
  const displayedUncalHex = overrideUncalHex ?? result.simulatedUncalibratedHex;
  const displayedUncalRgb =
    parseHex(displayedUncalHex) ?? result.simulatedUncalibrated;
  const whiteHex = rgbToHex(profile.white);
  const calibratedRgbString = `${displayedCalRgb.r}, ${displayedCalRgb.g}, ${displayedCalRgb.b}`;

  return (
    <div className="space-y-6">
      {/* Main Converter Card */}
      <div className="liquid-glass rounded-[28px] p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 text-xs">
            <span
              className="w-3.5 h-3.5 rounded-full border border-white/25"
              style={{ backgroundColor: profile.housingHex }}
            />
            <span className="font-medium text-white">{profile.name}</span>
            <span className="text-[#86868b] font-mono">White → {whiteHex}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.07] text-[#a1a1a6]">
              {profile.precisionCalibrated ? "6-Hue Calibrated" : "White only"}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenWizard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/[0.07] hover:bg-white/[0.13] text-white transition-colors"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Recalibrate</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Pick Desired Color */}
          <div className="lg:col-span-5 space-y-3.5">
            <ColorPickerCanvas
              value={targetColor}
              onChange={setTargetFromPickerOrPreset}
            />

            <div className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Target Hex"
                key={result.targetHex}
                defaultValue={result.targetHex}
                onBlur={(e) => {
                  const parsed = parseHex(e.target.value);
                  if (parsed) setTargetFromPickerOrPreset(parsed);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const parsed = parseHex(e.currentTarget.value);
                    if (parsed) setTargetFromPickerOrPreset(parsed);
                  }
                }}
                className="w-28 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/12 font-mono text-xs text-white focus:outline-none focus:border-[#0071e3]"
              />

              <div className="flex items-center gap-1.5 flex-wrap">
                {QUICK_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    aria-label={swatch.label}
                    onClick={() => {
                      const parsed = parseHex(swatch.hex);
                      if (parsed) setTargetFromPickerOrPreset(parsed);
                    }}
                    className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 ${
                      result.targetHex === swatch.hex
                        ? "border-white scale-110"
                        : "border-white/25"
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}

                <button
                  type="button"
                  onClick={() => setShowColorSaveInput((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/[0.07] hover:bg-white/[0.14] text-white transition-colors"
                  title="Save current color"
                >
                  <Plus className="w-3 h-3" />
                  <span>Save</span>
                </button>
              </div>
            </div>

            {showColorSaveInput && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveColor(
                    result.targetHex,
                    colorLabelInputRef.current?.value
                  );
                  if (colorLabelInputRef.current) {
                    colorLabelInputRef.current.value = "";
                  }
                  setShowColorSaveInput(false);
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={colorLabelInputRef}
                  type="text"
                  placeholder={`Label for ${result.targetHex} (optional)`}
                  aria-label="Custom color name"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#0071e3]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white transition-colors"
                >
                  Save
                </button>
              </form>
            )}

            {savedColors.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {savedColors.map((saved) => {
                  const active = result.targetHex === saved.hex;
                  const savedRgb = parseHex(saved.hex);
                  const calHex = savedRgb
                    ? calibrateColor(savedRgb, profile).calibratedHex.slice(1)
                    : "";
                  return (
                    <div
                      key={saved.id}
                      className={`inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-full text-[11px] border transition-colors ${
                        active
                          ? "bg-[#0071e3]/15 border-[#0071e3] text-white"
                          : "bg-white/[0.04] border-white/10 text-[#d1d1d6] hover:bg-white/[0.08]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (savedRgb) setTargetFromPickerOrPreset(savedRgb);
                        }}
                        className="inline-flex items-center gap-1.5"
                        title={`Target ${saved.hex} → ${calHex}`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: saved.hex }}
                        />
                        <span className="max-w-[100px] truncate font-medium">
                          {saved.label}
                        </span>
                        <span className="font-mono text-[10px] text-[#86868b]">
                          {calHex}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteColor(saved.id)}
                        aria-label={`Remove ${saved.label}`}
                        className="p-0.5 rounded-full text-[#86868b] hover:text-rose-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={handleExportColorsJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/[0.06] hover:bg-white/[0.13] text-[#d1d1d6] hover:text-white transition-colors"
                  title="Export saved colors as JSON"
                >
                  <Download className="w-3 h-3" />
                  <span>Export JSON</span>
                </button>
              </div>
            )}
          </div>

          {/* Right: Calibrated Hex Output */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className="rounded-2xl p-5 sm:p-6 border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{
                background: `linear-gradient(135deg, ${displayedCalHex}2e 0%, rgba(255,255,255,0.03) 60%)`,
              }}
            >
              <div
                onClick={() => {
                  if (editingBox !== "calibrated") {
                    startEditingBox("calibrated", displayedCalHex);
                  }
                }}
                className="flex items-center gap-4 cursor-text"
              >
                <div
                  className="w-14 h-14 rounded-2xl border border-white/25 shrink-0"
                  style={{ backgroundColor: displayedCalHex }}
                />
                <div>
                  <div className="text-xs text-[#a1a1a6]">
                    Enter on keyboard (click to reverse)
                  </div>
                  {editingBox === "calibrated" ? (
                    <input
                      type="text"
                      autoFocus
                      aria-label="Enter calibrated keyboard hex"
                      value={boxDraft}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        setBoxDraft(e.target.value);
                        applyBoxHex("calibrated", e.target.value, true);
                      }}
                      onBlur={() => {
                        applyBoxHex("calibrated", boxDraft);
                        setEditingBox(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          applyBoxHex("calibrated", boxDraft);
                          setEditingBox(null);
                        } else if (e.key === "Escape") {
                          setEditingBox(null);
                        }
                      }}
                      className="mt-1 w-44 px-2.5 py-1 rounded-xl bg-black/50 border border-[#0071e3] font-mono text-2xl sm:text-3xl font-bold tracking-tight text-white focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditingBox("calibrated", displayedCalHex);
                      }}
                      title="Click to enter a calibrated keyboard hex"
                      className="text-left font-mono text-3xl sm:text-4xl font-bold tracking-tight text-white hover:text-[#2997ff] transition-colors cursor-text"
                    >
                      {displayedCalHex}
                    </button>
                  )}
                  <div className="font-mono text-xs text-[#a1a1a6] tabular-nums">
                    rgb({calibratedRgbString})
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-col gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyWithBadge("cal-hex", displayedCalHex.replace(/^#/, ""))
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-xs font-medium text-white transition-colors"
                >
                  {copiedId === "cal-hex" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === "cal-hex" ? "Copied" : "Copy Hex"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => copyWithBadge("cal-rgb", calibratedRgbString)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-white transition-colors"
                >
                  <span>{copiedId === "cal-rgb" ? "Copied RGB" : "Copy RGB"}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div
                onClick={() => {
                  if (editingBox !== "target") {
                    startEditingBox("target", result.targetHex);
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && editingBox !== "target") {
                    startEditingBox("target", result.targetHex);
                  }
                }}
                className="rounded-2xl p-4 border border-white/15 flex flex-col justify-between min-h-24 cursor-text hover:ring-1 hover:ring-white/40 transition-shadow"
                style={{
                  backgroundColor: result.targetHex,
                  color: getContrastTextColor(result.target),
                }}
                title="Click to enter target hex"
              >
                <span className="text-[11px] font-medium opacity-75">
                  Target color (click to edit)
                </span>
                {editingBox === "target" ? (
                  <input
                    type="text"
                    autoFocus
                    aria-label="Target hex input"
                    value={boxDraft}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      setBoxDraft(e.target.value);
                      applyBoxHex("target", e.target.value, true);
                    }}
                    onBlur={() => {
                      applyBoxHex("target", boxDraft);
                      setEditingBox(null);
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") {
                        applyBoxHex("target", boxDraft);
                        setEditingBox(null);
                      } else if (e.key === "Escape") {
                        setEditingBox(null);
                      }
                    }}
                    className="w-full px-2 py-1 rounded-lg bg-black/25 border border-current/40 font-mono text-sm font-semibold focus:outline-none"
                  />
                ) : (
                  <span className="font-mono text-sm font-semibold">
                    {result.targetHex}
                  </span>
                )}
              </div>

              <div
                onClick={() => {
                  if (editingBox !== "uncalibrated") {
                    startEditingBox("uncalibrated", displayedUncalHex);
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && editingBox !== "uncalibrated") {
                    startEditingBox("uncalibrated", displayedUncalHex);
                  }
                }}
                className="rounded-2xl p-4 border border-white/15 flex flex-col justify-between min-h-24 cursor-text hover:ring-1 hover:ring-white/40 transition-shadow"
                style={{
                  backgroundColor: displayedUncalHex,
                  color: getContrastTextColor(displayedUncalRgb),
                }}
                title="Click to enter uncalibrated hex"
              >
                <span className="text-[11px] font-medium opacity-75">
                  Without calibration (click to edit)
                </span>
                {editingBox === "uncalibrated" ? (
                  <input
                    type="text"
                    autoFocus
                    aria-label="Without calibration hex input"
                    value={boxDraft}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      setBoxDraft(e.target.value);
                      applyBoxHex("uncalibrated", e.target.value, true);
                    }}
                    onBlur={() => {
                      applyBoxHex("uncalibrated", boxDraft);
                      setEditingBox(null);
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === "Enter") {
                        applyBoxHex("uncalibrated", boxDraft);
                        setEditingBox(null);
                      } else if (e.key === "Escape") {
                        setEditingBox(null);
                      }
                    }}
                    className="w-full px-2 py-1 rounded-lg bg-black/25 border border-current/40 font-mono text-sm font-semibold focus:outline-none"
                  />
                ) : (
                  <span className="font-mono text-sm font-semibold">
                    {displayedUncalHex}
                  </span>
                )}
              </div>
            </div>

            {result.clipped && (
              <p className="flex items-center gap-2 text-xs text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Clamped at LED 0–255 limit ({result.clippedChannels.join(", ")}).
                </span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Compact Collapsible Tools Strip */}
      <div className="liquid-glass rounded-[24px] p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-full p-1 bg-white/[0.06] border border-white/10">
            {[
              { id: "keyboard" as const, label: "Keyboard Preview" },
              { id: "profiles" as const, label: "Save & Share" },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(isActive ? null : tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-[#0071e3] text-white"
                      : "text-[#a1a1a6] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab && (
            <button
              type="button"
              onClick={() => setActiveTab(null)}
              className="text-xs text-[#86868b] hover:text-white transition-colors"
            >
              Hide
            </button>
          )}
        </div>

        {activeTab === "keyboard" && (
          <KeyboardPreview75 profile={profile} targetColor={targetColor} />
        )}

        {activeTab === "profiles" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={profileNameInputRef}
                type="text"
                key={profile.id + profile.name}
                defaultValue={profile.name}
                aria-label="Profile name"
                placeholder="Profile name (e.g. Work Desk)"
                className="flex-1 min-w-[180px] px-3.5 py-2 rounded-full bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#0071e3]"
              />

              <button
                type="button"
                onClick={handleSaveCustomProfile}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white transition-colors"
              >
                {copiedId === "saved-profile" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === "saved-profile" ? "Saved" : "Save Profile"}</span>
              </button>

              <button
                type="button"
                onClick={handleShareUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.07] hover:bg-white/[0.13] text-white"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{copiedId === "share-url" ? "Link Copied" : "Share URL"}</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.07] hover:bg-white/[0.13] text-white"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.07] hover:bg-white/[0.13] text-white"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            {savedProfiles.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {savedProfiles.map((saved) => {
                  const isActive = saved.id === profile.id;
                  return (
                    <div
                      key={saved.id}
                      className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-colors ${
                        isActive
                          ? "bg-[#0071e3]/15 border-[#0071e3]"
                          : "bg-white/[0.04] border-white/10 hover:bg-white/[0.07]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onProfileChange(saved)}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                      >
                        <span
                          className="w-5 h-5 rounded-md border border-white/20 shrink-0"
                          style={{ backgroundColor: saved.housingHex }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-white truncate">
                              {saved.name}
                            </span>
                            {isActive && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-[#0071e3] text-white shrink-0">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[#86868b]">
                            {rgbToHex(saved.white)}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProfile(saved.id)}
                        className="p-1 text-[#86868b] hover:text-rose-400"
                        aria-label={`Delete ${saved.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
