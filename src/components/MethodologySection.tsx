import React from "react";

export default function MethodologySection() {
  const steps = [
    {
      num: "01",
      title: "Switch Tint = Filter",
      body: "Cyan housings absorb red, so #ffffff shifts mint unless corrected (e.g. #ff5a89).",
    },
    {
      num: "02",
      title: "White Locks Balance",
      body: "Matching pure white fixes neutral grays and the overall RGB channel balance.",
    },
    {
      num: "03",
      title: "6 Hue Corners",
      body: "Tetrahedral interpolation across Red, Yellow, Green, Cyan, Blue, and Magenta keeps mixes accurate.",
    },
  ];

  return (
    <section
      id="methodology"
      className="w-full bg-black text-[#f5f5f7] border-t border-white/[0.08] py-14 sm:py-16 scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white">
          How it works
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {steps.map((item) => (
            <div
              key={item.num}
              className="rounded-2xl p-5 bg-white/[0.035] border border-white/[0.08]"
            >
              <span className="font-mono text-xs font-semibold text-[#2997ff]">
                {item.num}
              </span>
              <h3 className="mt-1.5 font-display text-base font-semibold tracking-[-0.02em] text-white">
                {item.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#a1a1a6] leading-relaxed">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
