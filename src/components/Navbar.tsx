"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, SlidersHorizontal, X } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerRendered, setDrawerRendered] = useState(false);

  useEffect(() => {
    if (drawerOpen) {
      document.body.classList.add("menu-open");
      return;
    }
    document.body.classList.remove("menu-open");
    const timer = window.setTimeout(() => setDrawerRendered(false), 260);
    return () => window.clearTimeout(timer);
  }, [drawerOpen]);

  const toggleDrawer = () => {
    if (!drawerOpen) {
      setDrawerRendered(true);
      setDrawerOpen(true);
    } else {
      setDrawerOpen(false);
    }
  };

  const links = [
    { href: "/", label: "Calibrator" },
    { href: "/urxcore75", label: "URX Core75" },
  ];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 h-14 bg-black/55 backdrop-blur-xl backdrop-saturate-150 border-b border-white/[0.1] text-[#f5f5f7]">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
            <span className="w-7 h-7 rounded-lg flex items-center justify-center border bg-white/10 text-white border-white/15">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </span>
            <span className="font-display text-[15px] font-semibold tracking-[-0.02em] text-white">
              rgbfix
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-2" aria-label="Primary">
            {links.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#0071e3] text-white"
                      : "text-[#a1a1a6] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={toggleDrawer}
            aria-label="Toggle navigation menu"
            className="sm:hidden p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {drawerRendered && (
        <div
          className={`fixed inset-x-0 top-14 bottom-0 z-40 sm:hidden bg-black/95 backdrop-blur-2xl pt-6 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] transition-opacity duration-200 ${
            drawerOpen ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          <div className="flex flex-col gap-3">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className="py-3.5 border-b border-white/10 text-xl font-display font-medium tracking-[-0.02em] text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
