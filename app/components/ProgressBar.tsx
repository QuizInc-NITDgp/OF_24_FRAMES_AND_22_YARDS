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
        <span className="font-mono text-[10px] text-[#dcd5c7] uppercase tracking-widest flex items-center gap-1.5">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: "#f0c46c" }}
          />
          Progress
        </span>

        <span className="font-mono text-[10px] text-[#dcd5c7]">
          <span className="text-[#9fd4a3] font-bold text-xs">{answered}</span>
          <span className="text-[#faf7f0]/30"> / </span>
          <span className="text-[#faf7f0]/80">{total}</span>
          <span className="text-[#dcd5c7] ml-1">answered</span>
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
                  ? "linear-gradient(90deg, #f0c46c, #fff4d6)"
                  : isAnswered
                    ? "#9fd4a3" // Soft sage - answered
                    : isSkipped
                      ? "#ff9c8a" // Soft rust - skipped
                      : "rgba(240, 196, 108, 0.24)", // Faded gold - not visited
                boxShadow: isAnswered
                  ? "0 0 8px rgba(159, 212, 163, 0.4)"
                  : isSkipped
                    ? "0 0 8px rgba(255, 156, 138, 0.4)"
                    : "none",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
