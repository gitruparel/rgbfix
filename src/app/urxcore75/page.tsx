"use client";

import React, { useState } from "react";
import { RotateCcw, Sliders } from "lucide-react";
import { Rgb, rgbToHex } from "@/lib/color";
import { URX_CORE75_DEFAULT_PROFILE } from "@/lib/calibration";
import { useSwitchProfiles } from "@/hooks/useSwitchProfiles";
import SetupModal from "@/components/SetupModal";
import ConverterStudio from "@/components/ConverterStudio";
import MethodologySection from "@/components/MethodologySection";
import Footer from "@/components/Footer";

const URX_STORAGE_KEY = "rgbfix.urxcore75.v4";

export default function UrxCore75Page() {
  const {
    profile,
    savedProfiles,
    updateProfile,
    saveProfile,
    deleteProfile,
  } = useSwitchProfiles(URX_STORAGE_KEY, URX_CORE75_DEFAULT_PROFILE);

  const [modalOpen, setModalOpen] = useState(false);
  const [targetColor, setTargetColor] = useState<Rgb>({ r: 255, g: 255, b: 255 });

  const whiteHex = rgbToHex(profile.white);

  return (
    <div className="bg-black text-[#f5f5f7]">
      <section className="relative overflow-hidden pb-16 sm:pb-24 pt-24 sm:pt-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_-10%,rgba(30,201,186,0.2),rgba(0,113,227,0.06)_45%,transparent_75%)]"
        />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 space-y-7">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.035em] leading-[1.05] text-white">
                URX Core75
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#a1a1a6]">
                Teal Zen switch calibration · Pure white{" "}
                <code className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono text-xs">
                  {whiteHex}
                </code>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#0071e3] hover:bg-[#0077ed] text-white transition-colors"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Fine-Tune</span>
              </button>

              <button
                type="button"
                onClick={() => updateProfile(URX_CORE75_DEFAULT_PROFILE)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-white/[0.07] hover:bg-white/[0.14] text-white transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <ConverterStudio
            profile={profile}
            savedProfiles={savedProfiles}
            targetColor={targetColor}
            onTargetColorChange={setTargetColor}
            onProfileChange={updateProfile}
            onSaveProfile={saveProfile}
            onDeleteProfile={deleteProfile}
            onOpenWizard={() => setModalOpen(true)}
          />
        </div>
      </section>

      <SetupModal
        key={modalOpen ? "open" : "closed"}
        open={modalOpen}
        profile={profile}
        initialStep={2}
        lockSwitchMeta
        onChange={updateProfile}
        onClose={() => setModalOpen(false)}
      />

      <MethodologySection />
      <Footer />
    </div>
  );
}
