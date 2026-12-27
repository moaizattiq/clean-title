import type { Metadata, Viewport } from "next";
import { Overpass, Public_Sans } from "next/font/google";
import "./globals.css";

const publicSans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin"] });
// Drawn from the lettering on US road signs.
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Clean Title", template: "%s | Clean Title" },
  description: "Turn messy property files into one clean list. Every fix is shown, and nothing is guessed.",
};

export const viewport: Viewport = { themeColor: "#0b5a41" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${publicSans.variable} ${overpass.variable}`}>
      <body>{children}</body>
    </html>
  );
}
