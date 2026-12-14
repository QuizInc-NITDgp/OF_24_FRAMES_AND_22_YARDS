"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase/config";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { createUser, getUser } from "@/lib/firestore/user";

const RULES = [
  { text: "1. The test consists of 20 questions, with 90 seconds allotted for each question" },
  { text: "2. Questions may include text, images, or video. Read and watch carefully before answering" },
  { text: "3. You cannot go back to a previous question once answered or skipped" },
  { text: "4. Complete the quiz in one sitting. Closing the tab will not save your progress" },
  { text: "5. In case of a tie, the participant with the lower cumulative time wins" },
  { text: "6. Switching tabs or minimizing the window is not allowed. If detected, your quiz will be auto-submitted immediately" },
];

type WindowStatus = "loading" | "not_started" | "open" | "closed";

export default function InstructionsPage() {
  const router = useRouter();
  const [timeLeft, setTimeLeft] = useState("--:--:--");
  const [windowStatus, setWindowStatus] = useState<WindowStatus>("loading");
  const [checkingAccess, setCheckingAccess] = useState(true);

  // Auth guard
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/");
        return;
      }
      await createUser(user.uid, user.displayName || "Anonymous", user.email || "");
      const userData = await getUser(user.uid);
      if (userData?.isAttended) {
        router.replace("/final");
        return;
      }
      if (!userData?.phone) {
        router.replace("/profile");
        return;
      }
      setCheckingAccess(false);
    });
    return () => unsub();
  }, [router]);

  // Timer logic
  useEffect(() => {
    if (checkingAccess) return;

    let interval: ReturnType<typeof setInterval>;

    const fetchAndStartTimer = async () => {
      const snap = await getDoc(doc(db, "config", "quizWindow"));
      if (!snap.exists()) return;

      const data = snap.data();
      const startTime: Date | null = data.startTime ? data.startTime.toDate() : null;
      const endTime: Date = data.endTime.toDate();

      interval = setInterval(() => {
        const now = Date.now();
        const end = endTime.getTime();
        const start = startTime ? startTime.getTime() : null;

        if (now > end) {
          setWindowStatus("closed");
          setTimeLeft("00:00:00");
          clearInterval(interval);
          return;
        }

        if (start && now < start) {
          setWindowStatus("not_started");
          const diff = start - now;
          const h = Math.floor(diff / 3600000);
          const m = Math.floor((diff % 3600000) / 60000);
          const s = Math.floor((diff % 60000) / 1000);
          setTimeLeft(
            `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
          );
          return;
        }

        setWindowStatus("open");
        const diff = end - now;
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        setTimeLeft(
          `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
        );
      }, 1000);
    };

    fetchAndStartTimer();
    return () => clearInterval(interval);
  }, [checkingAccess]);

  if (checkingAccess) {
    return (
      <main className="relative min-h-screen flex items-center justify-center bg-transparent">
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <div
          className="w-9 h-9 rounded-full"
          style={{
            border: "2px solid rgba(250, 247, 240, 0.14)",
            borderTopColor: "#f0c46c",
            animation: "spin 0.9s linear infinite",
          }}
        />
      </main>
    );
  }

  const statusConfig = {
    loading: {
      color: "#f0ebe1",
      label: "Checking...",
      bg: "rgba(250, 247, 240, 0.06)",
      border: "rgba(250, 247, 240, 0.2)",
    },
    not_started: {
      color: "#f7d58b",
      label: "Quiz goes live in",
      bg: "rgba(240, 196, 108, 0.12)",
      border: "rgba(240, 196, 108, 0.36)",
    },
    open: {
      color: "#9fd4a3",
      label: "Closes in",
      bg: "rgba(159, 212, 163, 0.12)",
      border: "rgba(159, 212, 163, 0.35)",
    },
    closed: {
      color: "#ff9c8a",
      label: "Quiz Closed",
      bg: "rgba(255, 156, 138, 0.12)",
      border: "rgba(255, 156, 138, 0.35)",
    },
  }[windowStatus];

  const canStart = windowStatus === "open";

  return (
    <>
      <style>{`
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
        @keyframes panelIn {
          from { opacity: 0; transform: translateY(20px) scale(0.99); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes ruleIn {
          from { opacity: 0; transform: translateX(-12px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes timerTick {
          0%,100% { transform: scale(1); }
          50%     { transform: scale(1.04); }
        }
        @keyframes pulse {
          0%,100% { opacity: 1; }
          50%     { opacity: 0.45; }
        }
        .panel-in  { animation: panelIn 0.5s cubic-bezier(0.22,1,0.36,1) both; }
        .rule-item { animation: ruleIn 0.4s ease-out both; }
        ${RULES.map((_, i) => `.rule-item:nth-child(${i + 1}) { animation-delay: ${0.08 + i * 0.06}s; }`).join("\n")}
        .timer-tick { animation: timerTick 1s ease-in-out infinite; }
        .pulse-dot  { animation: pulse 1.5s ease-in-out infinite; }
        .start-btn:not(:disabled):hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(240, 196, 108, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.65) !important;
        }
      `}</style>

      <main className="relative min-h-screen flex items-center justify-center overflow-hidden p-4 bg-transparent text-[#faf7f0]">
        <div
          className="panel-in relative z-10 w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl"
          style={{
            background:
              "linear-gradient(145deg, rgba(28, 25, 21, 0.95) 0%, rgba(15, 13, 11, 0.98) 100%)",
            border: "1px solid rgba(240, 196, 108, 0.3)",
            backdropFilter: "blur(20px)",
            boxShadow:
              "0 0 0 1px rgba(255, 255, 255, 0.05), 0 32px 90px rgba(0, 0, 0, 0.88)",
          }}
        >
          {/* Gold & Ivory Shimmer Bar */}
          <div
            className="h-[2.5px]"
            style={{
              background:
                "linear-gradient(90deg, #b87b22 0%, #f7d58b 50%, #b87b22 100%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 4.5s linear infinite",
            }}
          />

          <div className="p-7 md:p-9 flex flex-col gap-7">
            {/* Header row */}
            <div className="flex items-center justify-between gap-3">
              <Image
                src="/quizinc.jpg"
                alt="QuizInc"
                width={85}
                height={32}
                className="object-contain rounded-sm"
              />

              {/* Status + Countdown badge */}
              <div
                className="flex items-center gap-3 rounded-xl px-4 py-2.5 border transition-all"
                style={{ background: statusConfig.bg, borderColor: statusConfig.border }}
              >
                <div className="flex flex-col items-end">
                  <span
                    className="text-[9px] font-bold tracking-widest uppercase"
                    style={{ color: statusConfig.color, opacity: 0.85 }}
                  >
                    {statusConfig.label}
                  </span>
                  {windowStatus !== "closed" && (
                    <span
                      className="font-black text-base leading-tight font-mono timer-tick"
                      style={{ color: statusConfig.color }}
                    >
                      {timeLeft}
                    </span>
                  )}
                  {windowStatus === "closed" && (
                    <span
                      className="font-black text-sm leading-tight"
                      style={{ color: statusConfig.color }}
                    >
                      Ended
                    </span>
                  )}
                </div>
                {windowStatus === "open" && (
                  <span
                    className="w-2 h-2 rounded-full pulse-dot"
                    style={{ background: "#9fd4a3", boxShadow: "0 0 8px #9fd4a3" }}
                  />
                )}
                {windowStatus === "not_started" && (
                  <span
                    className="w-2 h-2 rounded-full pulse-dot"
                    style={{ background: "#f7d58b", boxShadow: "0 0 8px #f7d58b" }}
                  />
                )}
              </div>
            </div>

            {/* Not started banner */}
            {windowStatus === "not_started" && (
              <div
                className="rounded-xl px-5 py-4 border flex items-start gap-3"
                style={{
                  background: "rgba(240, 196, 108, 0.09)",
                  borderColor: "rgba(240, 196, 108, 0.32)",
                }}
              >
                <div>
                  <p className="text-[#f7d58b] font-bold text-sm">
                    Quiz hasn&apos;t started yet
                  </p>
                  <p className="text-[#e6dfd1] text-xs mt-0.5 leading-relaxed">
                    The quiz window opens soon. Stay on this page—the button will activate automatically when it begins.
                  </p>
                </div>
              </div>
            )}

            {/* Title */}
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#f0c46c] font-bold mb-1.5">
                OF 24 FRAMES &amp; 22 YARDS
              </p>
              <h1 className="text-3xl md:text-4xl font-black tracking-tight text-[#faf7f0] leading-none uppercase">
                RULES AND
                <span
                  className="ml-2 italic font-serif font-semibold tracking-normal text-3xl md:text-[2.5rem] leading-none"
                  style={{
                    background:
                      "linear-gradient(135deg, #fff0c2 15%, #e5a93c 90%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  REGULATIONS
                </span>
              </h1>
            </div>

            {/* Rules */}
            <div className="flex flex-col gap-2.5">
              {RULES.map((rule, i) => (
                <div
                  key={i}
                  className="rule-item flex items-start gap-3.5 rounded-xl px-4 py-3.5 group transition-all duration-200 hover:border-[#f0c46c]/45"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(250, 247, 240, 0.065) 0%, rgba(250, 247, 240, 0.025) 100%)",
                    border: "1px solid rgba(250, 247, 240, 0.14)",
                  }}
                >
                  <p className="text-[#e6dfd1] text-sm leading-relaxed group-hover:text-[#faf7f0] transition-colors">
                    {rule.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Start Button */}
            <div className="flex gap-3 mt-1">
              <button
                onClick={() => canStart && router.push("/quiz")}
                disabled={!canStart}
                className="start-btn flex-[2] py-3.5 rounded-xl font-black text-sm tracking-widest uppercase transition-all duration-200 active:scale-[0.99]"
                style={{
                  background: canStart
                    ? "linear-gradient(135deg, #fff4d6 0%, #f0c46c 55%, #d6962e 100%)"
                    : "rgba(250, 247, 240, 0.05)",
                  border: canStart
                    ? "1px solid rgba(255, 244, 214, 0.85)"
                    : "1px solid rgba(250, 247, 240, 0.12)",
                  color: canStart ? "#14110e" : "rgba(250, 247, 240, 0.35)",
                  cursor: canStart ? "pointer" : "not-allowed",
                  boxShadow: canStart
                    ? "0 8px 24px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.75)"
                    : "none",
                }}
              >
                {windowStatus === "not_started" && "⏳ Quiz Not Started"}
                {windowStatus === "open" && "🎬 Roll Camera & Play →"}
                {windowStatus === "closed" && "Quiz Closed"}
                {windowStatus === "loading" && "Loading..."}
              </button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
