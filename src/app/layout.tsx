import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "BriefReady — Evidence-Backed Project Briefs",
  description:
    "Turn vague client requests into evidence-backed briefs with quote verification and divergence probing.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
