"use client";

import Image from "next/image";

// All original parallel strips kept + one small strip at top and one small strip at bottom
const FILM_STRIPS = [
  { offset: -445, width: 30, opacity: 0.24 }, // small top strip
  { offset: -290, width: 42, opacity: 0.28 },
  { offset: -155, width: 48, opacity: 0.38 },
  { offset: 0,    width: 56, opacity: 0.56 },
  { offset: 155,  width: 48, opacity: 0.38 },
  { offset: 290,  width: 42, opacity: 0.28 },
  { offset: 445,  width: 30, opacity: 0.24 }, // small bottom strip
];

export default function FilmRibbonBackground() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{
        zIndex: 0,
        background:
          "radial-gradient(ellipse at 52% 45%, #191815 0%, #0b0b0a 60%, #050505 100%)",
      }}
    >
      {/* Subtle vintage grain texture */}
      <Image
        src="/bg.jpg"
        alt=""
        fill
        className="object-cover grayscale contrast-125 brightness-[0.12]"
        priority
      />

      {/* Parallel Non-Overlapping 35mm Celluloid Filmstrip Ribbons */}
      <svg
        className="ribbon-wave absolute inset-0 w-full h-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="filmStripBorder" x1="0%" y1="90%" x2="100%" y2="10%">
            <stop offset="0%" stopColor="#857c6c" stopOpacity="0.18" />
            <stop offset="28%" stopColor="#d4c9b2" stopOpacity="0.65" />
            <stop offset="52%" stopColor="#f5ede0" stopOpacity="0.88" />
            <stop offset="78%" stopColor="#bfb39c" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#756d60" stopOpacity="0.16" />
          </linearGradient>

          <linearGradient id="filmStripBody" x1="0%" y1="90%" x2="100%" y2="10%">
            <stop offset="0%" stopColor="#12100e" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#24201b" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#12100e" stopOpacity="0.45" />
          </linearGradient>

          <linearGradient id="filmCellTint" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e8dec8" stopOpacity="0.06" />
            <stop offset="50%" stopColor="#cbbd9f" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#1c1915" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {FILM_STRIPS.map((strip, idx) => {
          const half = strip.width / 2;
          const sprocketOffset = Math.max(3, half - 5);
          const y = 520 + strip.offset;

          const makeParallelCurve = (dy: number) =>
            `M -160 ${y + 160 + dy} C 260 ${y + 125 + dy}, 460 ${y + 40 + dy}, 720 ${y - 55 + dy} C 980 ${y - 150 + dy}, 1180 ${y - 210 + dy}, 1600 ${y - 245 + dy}`;

          const dCenter = makeParallelCurve(0);
          const dTopEdge = makeParallelCurve(-half);
          const dBottomEdge = makeParallelCurve(half);
          const dTopSprockets = makeParallelCurve(-sprocketOffset);
          const dBottomSprockets = makeParallelCurve(sprocketOffset);

          return (
            <g key={idx} opacity={strip.opacity}>
              <path
                d={dCenter}
                stroke="url(#filmStripBody)"
                strokeWidth={strip.width}
                strokeLinecap="round"
              />
              <path
                d={dCenter}
                stroke="url(#filmCellTint)"
                strokeWidth={Math.max(8, strip.width - 14)}
                strokeDasharray="64 8"
              />
              <path d={dTopEdge} stroke="url(#filmStripBorder)" strokeWidth="1.5" />
              <path d={dBottomEdge} stroke="url(#filmStripBorder)" strokeWidth="1.5" />
              <path
                d={dTopSprockets}
                stroke="#efe5d1"
                strokeOpacity="0.72"
                strokeWidth="4.2"
                strokeDasharray="6 10"
              />
              <path
                d={dBottomSprockets}
                stroke="#efe5d1"
                strokeOpacity="0.72"
                strokeWidth="4.2"
                strokeDasharray="6 10"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
