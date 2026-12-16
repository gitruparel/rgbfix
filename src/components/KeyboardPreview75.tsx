"use client";

import React, { useMemo, useState } from "react";
import { Volume2 } from "lucide-react";
import { Rgb, getContrastTextColor } from "@/lib/color";
import { SwitchProfile, calibrateColor } from "@/lib/calibration";

interface KeyDef {
  label: string;
  width?: number;
  isKnob?: boolean;
}

// Standard 75% exploded/compact 16u-per-row matrix
const KEY_ROWS: KeyDef[][] = [
  [
    { label: "ESC" }, { label: "F1" }, { label: "F2" }, { label: "F3" },
    { label: "F4" }, { label: "F5" }, { label: "F6" }, { label: "F7" },
    { label: "F8" }, { label: "F9" }, { label: "F10" }, { label: "F11" },
    { label: "F12" }, { label: "INS" }, { label: "DEL" }, { label: "KNOB", isKnob: true },
  ],
  [
    { label: "`" }, { label: "1" }, { label: "2" }, { label: "3" },
    { label: "4" }, { label: "5" }, { label: "6" }, { label: "7" },
    { label: "8" }, { label: "9" }, { label: "0" }, { label: "-" },
    { label: "=" }, { label: "BKSP", width: 2 }, { label: "HOME" },
  ],
  [
    { label: "TAB", width: 1.5 }, { label: "Q" }, { label: "W" }, { label: "E" },
    { label: "R" }, { label: "T" }, { label: "Y" }, { label: "U" },
    { label: "I" }, { label: "O" }, { label: "P" }, { label: "[" },
    { label: "]" }, { label: "\\", width: 1.5 }, { label: "PGUP" },
  ],
  [
    { label: "CAPS", width: 1.75 }, { label: "A" }, { label: "S" }, { label: "D" },
    { label: "F" }, { label: "G" }, { label: "H" }, { label: "J" },
    { label: "K" }, { label: "L" }, { label: ";" }, { label: "'" },
    { label: "ENTER", width: 2.25 }, { label: "PGDN" },
  ],
  [
    { label: "SHIFT", width: 2.25 }, { label: "Z" }, { label: "X" }, { label: "C" },
    { label: "V" }, { label: "B" }, { label: "N" }, { label: "M" },
    { label: "," }, { label: "." }, { label: "/" }, { label: "SHIFT", width: 1.75 },
    { label: "↑" }, { label: "END" },
  ],
  [
    { label: "CTRL", width: 1.25 }, { label: "WIN", width: 1.25 }, { label: "ALT", width: 1.25 },
    { label: "SPACE", width: 6.25 }, { label: "ALT" }, { label: "FN" },
    { label: "CTRL" }, { label: "←" }, { label: "↓" }, { label: "→" },
  ],
];

interface KeyboardPreview75Props {
  profile: SwitchProfile;
  targetColor: Rgb;
}

export default function KeyboardPreview75({
  profile,
  targetColor,
}: KeyboardPreview75Props) {
  const [viewMode, setViewMode] = useState<"calibrated" | "uncalibrated">("calibrated");

  const result = useMemo(
    () => calibrateColor(targetColor, profile),
    [targetColor, profile]
  );

  const glowRgb =
    viewMode === "calibrated" ? result.target : result.simulatedUncalibrated;
  const glowHex =
    viewMode === "calibrated" ? result.targetHex : result.simulatedUncalibratedHex;
  const legendColor = getContrastTextColor(glowRgb) === "#1d1d1f" ? "#ffffff" : glowHex;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[#a1a1a6]">
          {viewMode === "calibrated"
            ? `Sending ${result.calibratedHex} compensates for ${profile.switchName} so keys glow ${result.targetHex}.`
            : `Sending raw ${result.targetHex} shifts through ${profile.switchName} to ${result.simulatedUncalibratedHex}.`}
        </p>

        <div className="inline-flex self-start rounded-full p-1 bg-white/[0.06] border border-white/10">
          <button
            type="button"
            onClick={() => setViewMode("calibrated")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              viewMode === "calibrated"
                ? "bg-[#0071e3] text-white"
                : "text-[#a1a1a6] hover:text-white"
            }`}
          >
            Calibrated
          </button>
          <button
            type="button"
            onClick={() => setViewMode("uncalibrated")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              viewMode === "uncalibrated"
                ? "bg-white text-[#1d1d1f]"
                : "text-[#a1a1a6] hover:text-white"
            }`}
          >
            Uncalibrated
          </button>
        </div>
      </div>

      <div className="overflow-x-auto no-scrollbar">
        <div
          className="min-w-[660px] rounded-[20px] p-3.5 bg-[#0b0b0e] border border-white/12 transition-shadow duration-200"
          style={{
            boxShadow: `inset 0 0 48px ${glowHex}26`,
          }}
        >
          <div className="space-y-1.5">
            {KEY_ROWS.map((row, rowIdx) => (
              <div key={rowIdx} className="flex gap-1.5">
                {row.map((keyDef, colIdx) => {
                  const grow = keyDef.width ?? 1;

                  if (keyDef.isKnob) {
                    return (
                      <div
                        key={`${rowIdx}-${colIdx}`}
                        style={{ flexGrow: grow, flexBasis: 0 }}
                        className="h-9 flex items-center justify-center"
                      >
                        <div
                          className="w-8 h-8 rounded-full bg-zinc-800 border border-white/25 flex items-center justify-center"
                          style={{ boxShadow: `0 0 14px ${glowHex}66` }}
                          title="Rotary Knob"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-zinc-200" />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`${rowIdx}-${colIdx}`}
                      style={{
                        flexGrow: grow,
                        flexBasis: 0,
                        boxShadow: `0 2px 12px ${glowHex}50, inset 0 -3px 8px ${glowHex}40`,
                        borderColor: `${glowHex}80`,
                        color: legendColor,
                      }}
                      className="h-9 min-w-0 rounded-lg border bg-[#151519] flex items-center justify-center text-[9px] font-medium tracking-wide transition-all duration-200"
                    >
                      <span className="truncate px-1">{keyDef.label}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
