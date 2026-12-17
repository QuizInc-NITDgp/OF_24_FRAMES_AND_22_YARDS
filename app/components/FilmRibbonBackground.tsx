"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

function FilmStripTrack({
  className,
  frameCount = 24,
}: {
  className?: string;
  frameCount?: number;
}) {
  return (
    <div
      className={`flex items-center select-none will-change-transform ${className ?? ""}`}
    >
      {Array.from({ length: frameCount * 2 }).map((_, i) => {
        const frameNum = (i % frameCount) + 1;
        return (
          <div
            key={i}
            className="relative flex-shrink-0 w-36 h-24 bg-[#111113] border-y border-[#f5f2eb]/20 flex flex-col justify-between py-1 px-1"
          >
            {/* Top sprocket rail + edge markings */}
            <div className="flex items-center justify-between px-1">
              <div className="flex gap-2.5">
                {Array.from({ length: 4 }).map((__, s) => (
                  <span
                    key={s}
                    className="w-3.5 h-2 rounded-[1px] bg-[#060608] border border-[#f5f2eb]/15"
                  />
                ))}
              </div>
              <span className="font-mono text-[6px] tracking-[0.2em] text-[#f5f2eb]/35 uppercase">
                {frameNum % 2 === 0 ? "35MM" : "500T"}
              </span>
            </div>

            {/* Exposure frame */}
            <div className="w-full h-[52px] bg-[#070709] border border-[#f5f2eb]/10" />

            {/* Bottom sprocket rail + frame number */}
            <div className="flex items-center justify-between px-1">
              <span className="font-mono text-[7px] tracking-widest text-[#f5f2eb]/40">
                {String(frameNum).padStart(2, "0")}A
              </span>
              <div className="flex gap-2.5">
                {Array.from({ length: 4 }).map((__, s) => (
                  <span
                    key={s}
                    className="w-3.5 h-2 rounded-[1px] bg-[#060608] border border-[#f5f2eb]/15"
                  />
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function FilmRibbonBackground() {
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".ribbon-top", {
        xPercent: -50,
        duration: 42,
        repeat: -1,
        ease: "none",
      });

      gsap.fromTo(
        ".ribbon-bottom",
        { xPercent: -50 },
        {
          xPercent: 0,
          duration: 48,
          repeat: -1,
          ease: "none",
        }
      );
    }, bgRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={bgRef}
      className="fixed inset-0 pointer-events-none overflow-hidden bg-[#060608]"
      style={{ zIndex: 0 }}
    >
      {/* Top diagonal film strip */}
      <div
        className="absolute -left-[25%] top-[8%] w-[160%] opacity-60"
        style={{ transform: "rotate(12deg)" }}
      >
        <FilmStripTrack className="ribbon-top w-max" />
      </div>

      {/* Bottom diagonal film strip */}
      <div
        className="absolute -left-[25%] top-[80%] w-[160%] opacity-60"
        style={{ transform: "rotate(-11deg)" }}
      >
        <FilmStripTrack className="ribbon-bottom w-max" />
      </div>

      {/* Subtle vignette to keep foreground readable */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 72% 50%, rgba(245, 158, 11, 0.06) 0%, rgba(6, 6, 8, 0.35) 50%, rgba(6, 6, 8, 0.72) 100%)",
        }}
      />
    </div>
  );
}
