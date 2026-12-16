"use client";

import React, { useCallback, useRef } from "react";
import { Hsv, Rgb, hsvToRgb, rgbToHsv } from "@/lib/color";

interface ColorPickerCanvasProps {
  value: Rgb;
  onChange: (rgb: Rgb) => void;
}

export default function ColorPickerCanvas({
  value,
  onChange,
}: ColorPickerCanvasProps) {
  const svRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const [preservedHue, setPreservedHue] = React.useState<number>(0);

  const hsv: Hsv = rgbToHsv(value);
  const activeHue = hsv.s > 0 && hsv.v > 0 ? hsv.h : preservedHue;

  const updateSvFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = svRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * 100;
      const v = (1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))) * 100;
      if (s > 0 && v > 0) setPreservedHue(activeHue);
      onChange(hsvToRgb({ h: activeHue, s, v }));
    },
    [activeHue, onChange]
  );

  const updateHueFromPointer = useCallback(
    (clientX: number) => {
      const el = hueRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const nextHue = Math.round(ratio * 359);
      setPreservedHue(nextHue);
      onChange(
        hsvToRgb({
          h: nextHue,
          s: hsv.s === 0 ? 100 : hsv.s,
          v: hsv.v === 0 ? 100 : hsv.v,
        })
      );
    },
    [hsv.s, hsv.v, onChange]
  );

  const handlePointerDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    updater: (clientX: number, clientY: number) => void
  ) => {
    e.preventDefault();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    updater(e.clientX, e.clientY);

    const onMove = (moveEvent: PointerEvent) => {
      updater(moveEvent.clientX, moveEvent.clientY);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const hueColor = `hsl(${activeHue}, 100%, 50%)`;

  return (
    <div className="space-y-4 py-1 px-1 select-none">
      {/* 2D Saturation / Brightness Plane */}
      <div
        ref={svRef}
        role="slider"
        aria-label="Color saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hsv.s}
        aria-valuetext={`Saturation ${hsv.s}%, Brightness ${hsv.v}%`}
        tabIndex={0}
        onPointerDown={(e) => handlePointerDrag(e, updateSvFromPointer)}
        className="relative w-full h-52 sm:h-60 cursor-crosshair touch-none"
      >
        <div
          className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none ring-1 ring-white/15"
          style={{ backgroundColor: hueColor }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: "linear-gradient(to right, #ffffff, rgba(255,255,255,0))",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: "linear-gradient(to top, #000000, rgba(0,0,0,0))",
            }}
          />
        </div>
        <div
          className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5),0_2px_8px_rgba(0,0,0,0.65)] pointer-events-none"
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: `rgb(${value.r}, ${value.g}, ${value.b})`,
          }}
        />
      </div>

      {/* Smooth Hue Bar */}
      <div
        ref={hueRef}
        role="slider"
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={activeHue}
        tabIndex={0}
        onPointerDown={(e) =>
          handlePointerDrag(e, (x) => updateHueFromPointer(x))
        }
        className="relative w-full h-3.5 cursor-pointer touch-none"
      >
        <div
          className="absolute inset-0 rounded-full overflow-hidden pointer-events-none ring-1 ring-white/15"
          style={{
            background:
              "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
          }}
        />
        <div
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.75)] pointer-events-none"
          style={{
            left: `${(activeHue / 359) * 100}%`,
            backgroundColor: hueColor,
          }}
        />
      </div>
    </div>
  );
}
