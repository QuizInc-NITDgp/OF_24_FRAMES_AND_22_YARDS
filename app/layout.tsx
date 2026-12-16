import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import CursorGlow from "@/app/components/Cursorglow";
import FilmRibbonBackground from "@/app/components/FilmRibbonBackground";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OF 24 Frames & 22 Yards | QuizInc",
  description: "Cinema & Cricket Quiz — Organized by QuizInc",
  icons: {
    icon: "/quizinc.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#09090b] text-[#f5f2eb] relative selection:bg-[#f59e0b] selection:text-[#09090b]">
        <FilmRibbonBackground />
        <CursorGlow />
        <div className="relative z-10 flex-1 flex flex-col">{children}</div>
      </body>
    </html>
  );
}
