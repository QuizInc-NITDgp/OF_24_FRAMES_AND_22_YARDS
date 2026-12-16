"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

function FilmStripTrack({
  className,
  frameCount = 28,
}: {
  className?: string;
  frameCount?: number;
}) {
  return (
    <div
      className={`flex items-center select-none will-change-transform ${className ?? ""}`}
    >
      {Array.from({ length: frameCount * 2 }).map((_, i) => (
        <div
          key={i}
          className="relative flex-shrink-0 w-32 h-20 bg-[#111114] border-y border-r border-[#f5f2eb]/15 flex flex-col justify-between py-1.5 px-2"
        >
          <div className="flex justify-between px-0.5">
            {Array.from({ length: 5 }).map((__, s) => (
              <span
                key={s}
                className="w-2 h-1.5 rounded-[1px] bg-[#08080a] border border-[#f5f2eb]/20"
              />
            ))}
          </div>

          <div className="w-full h-11 rounded-[2px] border border-[#f5f2eb]/10 bg-[#09090c]/80 flex items-center justify-between px-2">
            <span className="font-mono text-[8px] tracking-widest text-[#f5f2eb]/30">
              {String((i % frameCount) + 1).padStart(2, "0")}
            </span>
            <span className="w-1 h-1 rounded-full bg-[#f59e0b]/35" />
          </div>

          <div className="flex justify-between px-0.5">
            {Array.from({ length: 5 }).map((__, s) => (
              <span
                key={s}
                className="w-2 h-1.5 rounded-[1px] bg-[#08080a] border border-[#f5f2eb]/20"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FilmRibbonBackground() {
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".ribbon-top", {
        xPercent: -50,
        duration: 38,
        repeat: -1,
        ease: "none",
      });

      gsap.fromTo(
        ".ribbon-bottom",
        { xPercent: -50 },
        {
          xPercent: 0,
          duration: 44,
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
      className="fixed inset-0 pointer-events-none overflow-hidden bg-[#08080a]"
      style={{ zIndex: 0 }}
    >
      {/* Top diagonal ribbon */}
      <div
        className="absolute -left-[25%] top-[8%] w-[160%] opacity-35"
        style={{ transform: "rotate(12deg)" }}
      >
        <FilmStripTrack className="ribbon-top w-max" />
      </div>

      {/* Bottom diagonal ribbon */}
      <div
        className="absolute -left-[25%] top-[82%] w-[160%] opacity-35"
        style={{ transform: "rotate(-11deg)" }}
      >
        <FilmStripTrack className="ribbon-bottom w-max" />
      </div>

      {/* Soft spotlight glow behind poster side + dark center so foreground reads cleanly */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 72% 50%, rgba(245, 158, 11, 0.08) 0%, rgba(8, 8, 10, 0.55) 45%, rgba(8, 8, 10, 0.85) 100%)",
        }}
      />
    </div>
  );
}
