"use client";

import { useEffect, useRef, useState } from "react";

interface TimerProps {
  durationSeconds: number;
  onTimeUp: () => void;
  isRunning?: boolean;
  onTick?: (secondsLeft: number) => void;
}

export default function Timer({
  durationSeconds,
  onTimeUp,
  isRunning = true,
  onTick,
}: TimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const onTimeUpRef = useRef(onTimeUp);
  const onTickRef = useRef(onTick);

  useEffect(() => { onTimeUpRef.current = onTimeUp; }, [onTimeUp]);
  useEffect(() => { onTickRef.current = onTick; }, [onTick]);
  useEffect(() => { setSecondsLeft(durationSeconds); }, [durationSeconds]);

  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft <= 0) {
      const t = setTimeout(() => onTimeUpRef.current(), 0);
      return () => clearTimeout(t);
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1;
        onTickRef.current?.(next);
        if (next <= 0) {
          clearInterval(id);
          setTimeout(() => onTimeUpRef.current(), 0);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, durationSeconds, secondsLeft]);

  const isUrgent = secondsLeft <= 10;
  const isWarning = secondsLeft <= 20 && !isUrgent;
  const pct = secondsLeft / durationSeconds;

  const radius = 26;
  const circ = 2 * Math.PI * radius;
  const dash = circ * pct;

  const ringColor = isUrgent ? "#ff9c8a" : isWarning ? "#f7d58b" : "#f0c46c";
  const textColor = isUrgent ? "#ff9c8a" : isWarning ? "#f7d58b" : "#faf7f0";
  const glowColor = isUrgent
    ? "rgba(255, 156, 138, 0.45)"
    : isWarning
      ? "rgba(247, 213, 139, 0.4)"
      : "rgba(240, 196, 108, 0.35)";

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className={`flex items-center justify-center p-4 ${isUrgent ? "is-urgent" : ""}`}>
      <div className="relative" style={{ width: 72, height: 72 }}>
        <svg
          className="absolute inset-0"
          width="72"
          height="72"
          style={{ transform: "rotate(-90deg)" }}
        >
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke="rgba(250, 247, 240, 0.1)"
            strokeWidth="3"
          />
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            style={{ filter: `drop-shadow(0 0 6px ${glowColor})` }}
          />
        </svg>

        <div
          className="absolute inset-0 flex items-center justify-center text-sm font-mono font-bold tabular-nums leading-none"
          style={{ color: textColor }}
        >
          {mm}:{ss}
        </div>
      </div>
    </div>
  );
}
