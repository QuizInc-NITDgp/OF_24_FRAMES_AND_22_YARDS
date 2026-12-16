"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { auth, db } from "@/lib/firebase/config";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { createUser, getUser } from "@/lib/firestore/user";
import gsap from "gsap";

const RULES = [
  {
    code: "01",
    title: "20 Questions · 90s Each",
    text: "The test consists of 20 questions, with 90 seconds allotted for each question.",
  },
  {
    code: "02",
    title: "Multimedia Clues",
    text: "Questions may include text, images, or video. Read and watch carefully before answering.",
  },
  {
    code: "03",
    title: "No Rewinds",
    text: "You cannot go back to a previous question once answered or skipped.",
  },
  {
    code: "04",
    title: "Single Sitting",
    text: "Complete the quiz in one sitting. Closing the tab will not save your progress.",
  },
  {
    code: "05",
    title: "Tie-Breaker",
    text: "In case of a tie, the participant with the lower cumulative time wins.",
  },
  {
    code: "06",
    title: "Zero Tab-Switch Policy",
    text: "Switching tabs or minimizing the window is not allowed. If detected, your quiz will be auto-submitted immediately.",
  },
];

type WindowStatus = "loading" | "not_started" | "open" | "closed";

const GOLD_BTN = {
  background: "linear-gradient(135deg, #fef3c7 0%, #f59e0b 55%, #d97706 100%)",
  boxShadow: "0 14px 36px rgba(245, 158, 11, 0.25)",
};

const CLAPPER_STRIP = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, #f5f2eb 0px, #f5f2eb 18px, #121215 18px, #121215 36px)",
};

export default function InstructionsPage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  const [timeLeft, setTimeLeft] = useState("--:--:--");
  const [windowStatus, setWindowStatus] = useState<WindowStatus>("loading");
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return router.replace("/");
      await createUser(user.uid, user.displayName || "Anonymous", user.email || "");
      const userData = await getUser(user.uid);
      if (userData?.isAttended) return router.replace("/final");
      if (!userData?.phone) return router.replace("/profile");
      setCheckingAccess(false);
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (checkingAccess) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(".clapper-top", { rotate: -12, transformOrigin: "left bottom", duration: 0.55, ease: "bounce.out" })
        .from(".slate-head", { y: 20, opacity: 0, duration: 0.6 }, "-=0.3")
        .from(".rule-tile", { y: 20, opacity: 0, duration: 0.45, stagger: 0.06 }, "-=0.35")
        .from(".slate-cta", { y: 16, opacity: 0, duration: 0.5 }, "-=0.25");
    }, rootRef);
    return () => ctx.revert();
  }, [checkingAccess]);

  useEffect(() => {
    if (checkingAccess) return;
    let interval: ReturnType<typeof setInterval>;

    const startClock = async () => {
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

    startClock();
    return () => clearInterval(interval);
  }, [checkingAccess]);

  if (checkingAccess) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-2 border-[#f5f2eb]/15 border-t-[#f59e0b] animate-spin" />
      </main>
    );
  }

  const canStart = windowStatus === "open";
  const clockColor =
    windowStatus === "open"
      ? "#f59e0b"
      : windowStatus === "not_started"
        ? "#fbbf24"
        : "#fb7185";

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col justify-between overflow-x-hidden">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-10 pt-6 pb-4 flex items-center justify-between gap-3 border-b border-[#f5f2eb]/10">
        <Image src="/quizinc.jpg" alt="QuizInc" width={86} height={32} className="object-contain rounded-sm shrink-0" />
        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="uppercase tracking-widest text-[#f5f2eb]/55">
            {windowStatus === "not_started" ? "OPENS IN" : windowStatus === "open" ? "CLOSES IN" : "STATUS"}
          </span>
          <span className="text-sm font-black" style={{ color: clockColor }}>
            {windowStatus === "closed" ? "CLOSED" : timeLeft}
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-6 sm:py-8 flex flex-col justify-center min-w-0">
        <div className="rounded-2xl overflow-hidden border border-[#f5f2eb]/15 bg-[#121215]/95 min-w-0">
          <div className="clapper-top h-5 w-full" style={CLAPPER_STRIP} />

          <div className="p-4 sm:p-6 md:p-8 flex flex-col gap-5 sm:gap-6 text-left min-w-0">
            <h1 className="slate-head text-2xl sm:text-5xl font-black tracking-tight text-[#f5f2eb] uppercase">
              RULES &amp; <span className="text-[#f59e0b]">REGULATIONS</span>
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
              {RULES.map((rule) => (
                <div
                  key={rule.code}
                  className="rule-tile p-4 sm:p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 hover:border-[#f59e0b]/45 transition-colors flex flex-col gap-1.5 min-w-0"
                >
                  <span className="font-mono text-xs font-black text-[#f59e0b]">{rule.code}</span>
                  <h2 className="text-sm sm:text-base font-black text-[#f5f2eb]">{rule.title}</h2>
                  <p className="text-xs sm:text-sm text-[#d6d3cb] leading-relaxed">{rule.text}</p>
                </div>
              ))}
            </div>

            <div className="slate-cta flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-5 border-t border-[#f5f2eb]/10 min-w-0">
              <p className="text-xs sm:text-sm text-[#d6d3cb]">
                {windowStatus === "not_started"
                  ? "The start button unlocks automatically once the contest window opens."
                  : "Timer starts right away on Question 01 once you begin."}
              </p>

              <button
                onClick={() => canStart && router.push("/quiz")}
                disabled={!canStart}
                className="w-full sm:w-auto shrink-0 px-10 py-4 rounded-xl font-black text-xs sm:text-sm tracking-[0.2em] uppercase transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                style={{
                  ...(canStart
                    ? GOLD_BTN
                    : { background: "rgba(245, 242, 235, 0.08)", boxShadow: "none" }),
                  color: canStart ? "#09090b" : "rgba(245, 242, 235, 0.35)",
                  cursor: canStart ? "pointer" : "not-allowed",
                }}
              >
                {windowStatus === "not_started" && "Waiting for Kickoff"}
                {windowStatus === "open" && "Start Quiz →"}
                {windowStatus === "closed" && "Window Closed"}
                {windowStatus === "loading" && "Syncing Clock..."}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
