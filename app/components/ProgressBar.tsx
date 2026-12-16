"use client";

interface ProgressBarProps {
  current: number;
  total: number;
  answers: (string | null)[];
}

export default function ProgressBar({
  current,
  total,
  answers,
}: ProgressBarProps) {
  const answered = answers.filter((a) => a !== null).length;

  return (
    <div className="flex flex-col gap-2 w-full">
      <style>{`
        @keyframes segmentPop {
          0% { transform: scaleY(0.5); opacity: 0.4; }
          60% { transform: scaleY(1.3); }
          100% { transform: scaleY(1); opacity: 1; }
        }

        .seg-active {
          animation: segmentPop 0.3s ease-out forwards;
        }
      `}</style>

      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] text-[#f5f2eb]/70 uppercase tracking-widest flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse bg-[#f59e0b]" />
          Progress
        </span>

        <span className="font-mono text-[10px] text-[#f5f2eb]/70">
          <span className="text-[#f59e0b] font-bold text-xs">{answered}</span>
          <span className="text-[#f5f2eb]/30"> / </span>
          <span className="text-[#f5f2eb]/85">{total}</span>
          <span className="text-[#f5f2eb]/65 ml-1">answered</span>
        </span>
      </div>

      <div className="flex gap-[3px] items-center">
        {Array.from({ length: total }).map((_, i) => {
          const isActive = i + 1 === current;
          const isAnswered = answers[i] !== null;
          const isSkipped = answers[i] === null && i + 1 < current;

          return (
            <div
              key={i}
              className={`flex-1 rounded-full transition-all duration-300 ${
                isActive ? "seg-active" : ""
              }`}
              style={{
                height: isActive ? "6px" : "4px",
                background: isActive
                  ? "linear-gradient(90deg, #f59e0b, #fef3c7)"
                  : isAnswered
                    ? "#f59e0b"
                    : isSkipped
                      ? "#fb7185"
                      : "rgba(245, 242, 235, 0.16)",
                boxShadow: isAnswered
                  ? "0 0 8px rgba(245, 158, 11, 0.35)"
                  : isSkipped
                    ? "0 0 8px rgba(251, 113, 133, 0.35)"
                    : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
