import type { Metadata } from "next";
import { Geist, Geist_Mono, Alegreya } from "next/font/google";
import { GameProvider } from "./context/GameContext";
import Navbar from "./components/Navbar";
import { LanguageProvider } from "./context/LanguageContext";
import QuestGuardian from "./components/Questguardian";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  orientation: "portrait",
};
const alegreya = Alegreya({
  variable: "--font-alegreya",
  subsets: ["latin"],
  weight: ["600", "700"],
});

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
      {/* No bg-* class here: the background comes from globals.css. */}
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${alegreya.variable} antialiased`}
      >
        <LanguageProvider>
          <GameProvider>
  <Navbar />
  <main className="mx-auto max-w-6xl p-6">{children}</main>
  <QuestGuardian />
</GameProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}