"use client";

import { useCallback, useSyncExternalStore } from "react";
import { SwitchProfile, normalizeProfile } from "@/lib/calibration";

const SAVED_PROFILES_KEY = "rgbfix.saved_profiles.v1";
const STORE_EVENT = "rgbfix-local-store";
const EMPTY_LIST: SwitchProfile[] = [];

interface CacheEntry<T> {
  raw: string | null;
  parsed: T;
}

const activeCache = new Map<string, CacheEntry<SwitchProfile>>();
let savedCache: CacheEntry<SwitchProfile[]> = { raw: null, parsed: EMPTY_LIST };

function subscribeStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(STORE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORE_EVENT, handler);
  };
}

function emitStoreChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORE_EVENT));
  }
}

function readActiveSnapshot(
  storageKey: string,
  defaultProfile: SwitchProfile
): SwitchProfile {
  try {
    const raw = localStorage.getItem(storageKey);
    const cached = activeCache.get(storageKey);
    if (cached && cached.raw === raw) return cached.parsed;

    let next = defaultProfile;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SwitchProfile>;
      if (parsed && parsed.white) next = normalizeProfile(parsed);
    }
    activeCache.set(storageKey, { raw, parsed: next });
    return next;
  } catch {
    return defaultProfile;
  }
}

function readSavedSnapshot(): SwitchProfile[] {
  try {
    const raw = localStorage.getItem(SAVED_PROFILES_KEY);
    if (savedCache.raw === raw) return savedCache.parsed;

    let next = EMPTY_LIST;
    if (raw) {
      const parsed = JSON.parse(raw) as Array<Partial<SwitchProfile>>;
      if (Array.isArray(parsed)) {
        next = parsed.filter((p) => p && p.white).map(normalizeProfile);
      }
    }
    savedCache = { raw, parsed: next };
    return next;
  } catch {
    return EMPTY_LIST;
  }
}

export function useSwitchProfiles(
  activeStorageKey: string,
  defaultProfile: SwitchProfile
) {
  const profile = useSyncExternalStore(
    subscribeStore,
    () => readActiveSnapshot(activeStorageKey, defaultProfile),
    () => defaultProfile
  );

  const savedProfiles = useSyncExternalStore(
    subscribeStore,
    readSavedSnapshot,
    () => EMPTY_LIST
  );

  const updateProfile = useCallback(
    (next: SwitchProfile) => {
      try {
        localStorage.setItem(activeStorageKey, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      emitStoreChange();
    },
    [activeStorageKey]
  );

  const saveProfile = useCallback((target: SwitchProfile) => {
    const stamped: SwitchProfile = {
      ...target,
      id: target.id || `profile-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    const current = readSavedSnapshot();
    const filtered = current.filter((item) => item.id !== stamped.id);
    const nextList = [stamped, ...filtered];
    try {
      localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore quota errors
    }
    emitStoreChange();
  }, []);

  const deleteProfile = useCallback((id: string) => {
    const current = readSavedSnapshot();
    const nextList = current.filter((item) => item.id !== id);
    try {
      localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore quota errors
    }
    emitStoreChange();
  }, []);

  return {
    profile,
    savedProfiles,
    updateProfile,
    saveProfile,
    deleteProfile,
  };
}
