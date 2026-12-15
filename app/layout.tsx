
import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Alegreya,
  VT323,
  Silkscreen,
} from "next/font/google";

import { GameProvider } from "./context/GameContext";
import { LanguageProvider } from "./context/LanguageContext";
import Navbar from "./components/Navbar";
import QuestGuardian from "./components/Questguardian";
import "./globals.css";
import PreLoad from "./components/PreLoad";
import LoadingScreen from "./components/LoadingScreen";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const alegreya = Alegreya({
  variable: "--font-alegreya",
  subsets: ["latin"],
  weight: ["600", "700"],
});

// Retro RPG body font
const rpgPixel = VT323({
  variable: "--font-rpg-pixel",
  subsets: ["latin"],
  weight: "400",
});

// Pixel-style RPG heading font
const rpgDisplay = Silkscreen({
  variable: "--font-rpg-display",
  subsets: ["latin"],
  weight: "400",
});

// Mobile portrait settings
export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  orientation: "portrait",
};

export const metadata: Metadata = {
  title: "QuestForge",
  description: "AI-Powered Gamified Habit Formation System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`
          ${geistSans.variable}
          ${geistMono.variable}
          ${alegreya.variable}
          ${rpgPixel.variable}
          ${rpgDisplay.variable}
          antialiased
        `}
      >
        <LanguageProvider>
          <GameProvider>
            <PreLoad />
            <Navbar />
            <LoadingScreen />

            <main className="mx-auto max-w-6xl p-6">
              {children}
            </main>

            <QuestGuardian />
          </GameProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
