"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Sliders } from "lucide-react";
import { Rgb } from "@/lib/color";
import {
  SwitchProfile,
  createProfileFromTint,
  decodeProfileFromQuery,
} from "@/lib/calibration";
import { useSwitchProfiles } from "@/hooks/useSwitchProfiles";
import SetupModal from "@/components/SetupModal";
import ConverterStudio from "@/components/ConverterStudio";
import MethodologySection from "@/components/MethodologySection";
import Footer from "@/components/Footer";

const HOME_ACTIVE_KEY = "rgbfix.home_active.v2";
const SETUP_DONE_KEY = "rgbfix.home_setup_done.v1";
const INITIAL_PROFILE = createProfileFromTint("cyan-teal", {
  id: "custom-board",
  name: "Custom Keyboard",
  switchName: "Cyan / Teal",
});

let cachedSearchString = "";
let cachedSharedProfile: SwitchProfile | null = null;

function subscribeEmpty() {
  return () => {};
}

function subscribeUrlSearch(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}

function getSharedProfileSnapshot(): SwitchProfile | null {
  if (typeof window === "undefined") return null;
  const search = window.location.search;
  if (search !== cachedSearchString) {
    cachedSearchString = search;
    cachedSharedProfile = search ? decodeProfileFromQuery(search) : null;
  }
  return cachedSharedProfile;
}

function getNeedsSetupSnapshot(): boolean {
  try {
    return !localStorage.getItem(SETUP_DONE_KEY);
  } catch {
    return true;
  }
}

export default function HomePage() {
  const {
    profile,
    savedProfiles,
    updateProfile,
    saveProfile,
    deleteProfile,
  } = useSwitchProfiles(HOME_ACTIVE_KEY, INITIAL_PROFILE);

  const sharedProfile = useSyncExternalStore(
    subscribeUrlSearch,
    getSharedProfileSnapshot,
    () => null
  );

  const needsSetup = useSyncExternalStore(
    subscribeEmpty,
    getNeedsSetupSnapshot,
    () => false
  );

  const [manualModal, setManualModal] = useState<boolean | null>(null);
  const [dismissedShared, setDismissedShared] = useState(false);
  const [targetColor, setTargetColor] = useState<Rgb>({ r: 255, g: 255, b: 255 });

  const usingShared = Boolean(sharedProfile && !dismissedShared);
  const activeProfile = usingShared && sharedProfile ? sharedProfile : profile;
  const modalOpen = manualModal ?? (needsSetup && !usingShared);

  const handleProfileChange = (next: SwitchProfile) => {
    if (usingShared) setDismissedShared(true);
    updateProfile(next);
  };

  const handleCloseModal = () => {
    try {
      localStorage.setItem(SETUP_DONE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setManualModal(false);
  };

  return (
    <div className="bg-black text-[#f5f5f7]">
      <section className="relative overflow-hidden pb-16 sm:pb-24 pt-24 sm:pt-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_-10%,rgba(0,113,227,0.2),rgba(34,211,197,0.05)_45%,transparent_75%)]"
        />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.035em] leading-[1.05] text-white">
                True RGB, through any switch.
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#a1a1a6]">
                Pick your switch tint, calibrate white, and convert any hex.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setManualModal(true)}
              className="inline-flex self-start sm:self-auto items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white transition-colors shrink-0"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Setup / Calibrate</span>
            </button>
          </div>

          <ConverterStudio
            profile={activeProfile}
            savedProfiles={savedProfiles}
            targetColor={targetColor}
            onTargetColorChange={setTargetColor}
            onProfileChange={handleProfileChange}
            onSaveProfile={saveProfile}
            onDeleteProfile={deleteProfile}
            onOpenWizard={() => setManualModal(true)}
          />
        </div>
      </section>

      <SetupModal
        key={modalOpen ? "open" : "closed"}
        open={modalOpen}
        profile={activeProfile}
        initialStep={1}
        onChange={handleProfileChange}
        onClose={handleCloseModal}
      />

      <MethodologySection />
      <Footer />
    </div>
  );
}
