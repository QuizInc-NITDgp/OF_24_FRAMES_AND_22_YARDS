"use client";

import { useEffect, useRef, useState } from "react";

// Drop this ONE component into app/layout.tsx.
// Renders a warm gold/ivory cinema-archival cursor ring & soft trailing glow
// while keeping the real system cursor visible.

export default function CursorGlow() {
  const ringRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);

  const pos = useRef({ x: -100, y: -100 });
  const target = useRef({ x: -100, y: -100 });
  const visible = useRef(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const isTouchDevice =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window);
    if (isTouchDevice) {
      setEnabled(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleMove = (e: MouseEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
      if (!visible.current) {
        pos.current = { x: e.clientX, y: e.clientY };
        visible.current = true;
      }
      if (ringRef.current) ringRef.current.style.opacity = "1";
      if (auraRef.current) auraRef.current.style.opacity = "1";
    };

    const handleLeave = () => {
      visible.current = false;
      if (ringRef.current) ringRef.current.style.opacity = "0";
      if (auraRef.current) auraRef.current.style.opacity = "0";
    };

    const handleDown = () => {
      if (ringRef.current) {
        ringRef.current.dataset.pressed = "true";
      }
    };

    const handleUp = () => {
      if (ringRef.current) {
        ringRef.current.dataset.pressed = "false";
      }
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseleave", handleLeave);
    window.addEventListener("mousedown", handleDown);
    window.addEventListener("mouseup", handleUp);

    let raf: number;
    const animate = () => {
      const dx = target.current.x - pos.current.x;
      const dy = target.current.y - pos.current.y;

      pos.current.x += dx * 0.16;
      pos.current.y += dy * 0.16;

      const speed = Math.min(Math.hypot(dx, dy) / 60, 1);
      const pressed = ringRef.current?.dataset.pressed === "true";
      const ringScale = pressed ? 0.82 : 1 + speed * 0.14;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
      }

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${target.current.x}px, ${target.current.y}px, 0) translate(-50%, -50%)`;
      }

      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      {/* Soft warm gold spotlight aura */}
      <div
        ref={auraRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "120px",
          height: "120px",
          borderRadius: "50%",
          pointerEvents: "none",
          zIndex: 9997,
          opacity: 0,
          transition: "opacity 0.25s ease",
          willChange: "transform, opacity",
          background:
            "radial-gradient(circle, rgba(240, 196, 108, 0.11) 0%, rgba(212, 162, 76, 0.04) 45%, transparent 72%)",
        }}
      />

      {/* Crisp trailing archival reticle ring */}
      <div
        ref={ringRef}
        data-pressed="false"
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "28px",
          height: "28px",
          borderRadius: "50%",
          pointerEvents: "none",
          zIndex: 9998,
          opacity: 0,
          transition: "opacity 0.2s ease",
          willChange: "transform, opacity",
          border: "1px solid rgba(245, 213, 138, 0.55)",
          boxShadow:
            "0 0 12px rgba(240, 196, 108, 0.18), inset 0 0 8px rgba(245, 237, 224, 0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            width: "4px",
            height: "4px",
            borderRadius: "50%",
            backgroundColor: "#f7d58b",
            boxShadow: "0 0 6px rgba(247, 213, 139, 0.85)",
          }}
        />
      </div>
    </>
  );
}
