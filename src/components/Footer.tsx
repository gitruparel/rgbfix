import React from "react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full bg-black text-[#86868b] border-t border-white/[0.08] py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <p>
          <span className="text-[#f5f5f7] font-medium">rgbfix</span> · Inspired by{" "}
          <a
            href="https://mmischitelli.github.io/2021/01/13/calibrating-rgb-keyboard/"
            target="_blank"
            rel="noreferrer"
            className="text-[#2997ff] hover:underline"
          >
            Michele Mischitelli&apos;s RGB calibration
          </a>
        </p>
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:text-white transition-colors">
            Calibrator
          </Link>
          <Link href="/urxcore75" className="hover:text-white transition-colors">
            URX Core75
          </Link>
        </div>
      </div>
    </footer>
  );
}
