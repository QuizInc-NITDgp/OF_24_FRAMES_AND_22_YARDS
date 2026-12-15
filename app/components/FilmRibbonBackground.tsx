"use client";

import Image from "next/image";

export default function FilmRibbonBackground() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{
        zIndex: 0,
        background: "#191714",
      }}
    >
      {/* Shadow-toned archival sketch backdrop */}
      <Image
        src="/WhatsApp Image 2026-12-15 at 9.12.18 PM.jpeg"
        alt=""
        fill
        className="object-cover grayscale contrast-125 brightness-[0.74] opacity-70"
        priority
      />

      {/* Moody shadow vignette so the sketch reads like ink in dim cinema light */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(15, 14, 12, 0.22) 0%, rgba(12, 11, 9, 0.56) 68%, rgba(6, 5, 5, 0.84) 100%)",
        }}
      />
    </div>
  );
}
