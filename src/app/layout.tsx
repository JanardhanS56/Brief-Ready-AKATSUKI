import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const manrope = localFont({
  src: "../../public/fonts/Manrope.woff2",
  weight: "400 800",
  display: "swap",
  variable: "--font-manrope",
});

const dmSerifDisplay = localFont({
  src: [
    { path: "../../public/fonts/DMSerifDisplay.woff2", style: "normal", weight: "400" },
    { path: "../../public/fonts/DMSerifDisplay-Italic.woff2", style: "italic", weight: "400" },
  ],
  display: "swap",
  variable: "--font-dm-serif",
});

export const metadata = {
  title: "BriefReady — Evidence-Backed Project Briefs",
  description:
    "Turn vague client requests into evidence-backed briefs with quote verification and divergence probing.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} ${dmSerifDisplay.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
