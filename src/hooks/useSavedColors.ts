"use client";

import { useCallback, useSyncExternalStore } from "react";
import { normalizeHex } from "@/lib/color";

export interface SavedColor {
  id: string;
  label: string;
  hex: string;
}

const SAVED_COLORS_KEY = "rgbfix.saved_colors.v1";
const COLORS_EVENT = "rgbfix-saved-colors";
const EMPTY_COLORS: SavedColor[] = [];

let cachedRaw: string | null = null;
let cachedParsed: SavedColor[] = EMPTY_COLORS;

function subscribeColors(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(COLORS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(COLORS_EVENT, handler);
  };
}

function emitColorsChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(COLORS_EVENT));
  }
}

function readColorsSnapshot(): SavedColor[] {
  try {
    const raw = localStorage.getItem(SAVED_COLORS_KEY);
    if (cachedRaw === raw) return cachedParsed;

    let next = EMPTY_COLORS;
    if (raw) {
      const parsed = JSON.parse(raw) as Array<Partial<SavedColor>>;
      if (Array.isArray(parsed)) {
        next = parsed
          .filter((item) => item && typeof item.hex === "string")
          .map((item) => ({
            id: item.id || `color-${item.hex}`,
            label: (item.label || item.hex || "").toString(),
            hex: normalizeHex(item.hex ?? "") ?? "#ffffff",
          }));
      }
    }
    cachedRaw = raw;
    cachedParsed = next;
    return next;
  } catch {
    return EMPTY_COLORS;
  }
}

export function useSavedColors() {
  const savedColors = useSyncExternalStore(
    subscribeColors,
    readColorsSnapshot,
    () => EMPTY_COLORS
  );

  const saveColor = useCallback((rawHex: string, customLabel?: string) => {
    const hex = normalizeHex(rawHex);
    if (!hex) return;
    const label = customLabel?.trim() || hex;
    const entry: SavedColor = {
      id: `color-${Date.now()}`,
      label,
      hex,
    };
    const current = readColorsSnapshot();
    const filtered = current.filter((item) => item.hex !== hex);
    const nextList = [entry, ...filtered];
    try {
      localStorage.setItem(SAVED_COLORS_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore quota errors
    }
    emitColorsChange();
  }, []);

  const deleteColor = useCallback((id: string) => {
    const current = readColorsSnapshot();
    const nextList = current.filter((item) => item.id !== id);
    try {
      localStorage.setItem(SAVED_COLORS_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore quota errors
    }
    emitColorsChange();
  }, []);

  return { savedColors, saveColor, deleteColor };
}
