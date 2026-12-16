import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "rgbfix — RGB Switch Color Calibrator",
  description:
    "Calibrate mechanical keyboard RGB hex values to compensate for tinted switch housings. Features guided white & primary calibration, per-channel LED gamma, and a dedicated URX Core75 Teal Zen studio.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-black text-[#f5f5f7] antialiased min-h-dvh flex flex-col selection:bg-[#0071e3]/30 selection:text-white">
        <Navbar />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
