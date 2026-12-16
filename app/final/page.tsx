"use client";

import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/config";
import { getUser, QuizUser } from "@/lib/firestore/user";
import { useRouter } from "next/navigation";
import gsap from "gsap";

const SOCIALS = [
  {
    label: "WhatsApp Group",
    href: "https://chat.whatsapp.com/GzKPpQmJYFV7ag5sAgwUqS?s=sw&p=a&mlu=1",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/quizincnitdgp/",
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/quizinc.nitd/",
  },
  {
    label: "LinkedIn",
    href: "https://in.linkedin.com/company/quizinc",
  },
];

export default function FinalPage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<QuizUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        router.replace("/");
        return;
      }
      const data = await getUser(firebaseUser.uid);
      if (!data?.isAttended) {
        router.replace("/quiz");
        return;
      }
      setUser(data);
      setLoading(false);
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (loading) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".clapper-top", {
        rotate: -12,
        transformOrigin: "left bottom",
        duration: 0.55,
        ease: "bounce.out",
      })
        .from(".wrap-head", { y: 20, opacity: 0, duration: 0.6 }, "-=0.3")
        .from(".score-tile", { y: 20, opacity: 0, duration: 0.45, stagger: 0.06 }, "-=0.35")
        .from(".wrap-footer", { y: 14, opacity: 0, duration: 0.45 }, "-=0.2");
    }, rootRef);
    return () => ctx.revert();
  }, [loading]);

  const handleSignOut = async () => {
    await signOut(auth);
    router.replace("/");
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="w-10 h-10 rounded-full border-2 border-[#f5f2eb]/15 border-t-[#f59e0b] animate-spin" />
      </main>
    );
  }

  const totalQuestions = user?.answers?.length ?? 20;
  const answeredCount = user?.answers
    ? user.answers.filter((a) => a !== null).length
    : 0;
  const skipped = totalQuestions - answeredCount;

  const totalSec = Math.round((user?.cumulativeTimeMs ?? 0) / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  const firstName = user?.displayName?.split(" ")[0] ?? "Champ";

  return (
    <div ref={rootRef} className="relative min-h-screen flex flex-col justify-between">
      <header className="w-full max-w-6xl mx-auto px-6 md:px-10 pt-6 pb-4 flex items-center justify-between border-b border-[#f5f2eb]/10">
        <Image src="/quizinc.jpg" alt="QuizInc" width={86} height={32} className="object-contain rounded-sm" />
        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="uppercase tracking-widest text-[#f5f2eb]/55">STATUS</span>
          <span className="text-sm font-black text-[#f59e0b]">SUBMITTED</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 md:px-10 py-8 flex flex-col justify-center">
        <div className="rounded-2xl overflow-hidden border border-[#f5f2eb]/15 bg-[#121215]/95">
          <div
            className="clapper-top h-5 w-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #f5f2eb 0px, #f5f2eb 18px, #121215 18px, #121215 36px)",
            }}
          />

          <div className="p-6 md:p-8 flex flex-col gap-6">
            <h1 className="wrap-head text-3xl sm:text-5xl font-black tracking-tight text-[#f5f2eb] uppercase">
              WELL PLAYED,{" "}
              <span className="text-[#f59e0b]">
                {firstName}
              </span>
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="score-tile p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 hover:border-[#f59e0b]/45 transition-colors flex flex-col gap-1.5">
                <span className="font-mono text-xs font-black text-[#f59e0b]">
                  ANSWERED
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#f5f2eb] tabular-nums">
                  {answeredCount}{" "}
                  <span className="text-base font-semibold text-[#f5f2eb]/45">
                    / {totalQuestions}
                  </span>
                </p>
                <p className="text-xs sm:text-sm text-[#d6d3cb] leading-relaxed">
                  Responses locked and recorded for evaluation.
                </p>
              </div>

              <div className="score-tile p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 hover:border-[#f59e0b]/45 transition-colors flex flex-col gap-1.5">
                <span className="font-mono text-xs font-black text-[#fb7185]">
                  SKIPPED
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#f5f2eb] tabular-nums">
                  {skipped}
                </p>
                <p className="text-xs sm:text-sm text-[#d6d3cb] leading-relaxed">
                  Unanswered frames passed during the round.
                </p>
              </div>

              <div className="score-tile p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 hover:border-[#f59e0b]/45 transition-colors flex flex-col gap-1.5">
                <span className="font-mono text-xs font-black text-[#f59e0b]">
                  TOTAL CLOCK
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#f5f2eb] tabular-nums">
                  {mm}:{ss}
                </p>
                <p className="text-xs sm:text-sm text-[#d6d3cb] leading-relaxed">
                  Cumulative time used for tie-breaker standings.
                </p>
              </div>
            </div>

            <div className="wrap-footer grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-5 border-t border-[#f5f2eb]/10">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3 rounded-xl bg-[#121215] border border-[#f5f2eb]/12 hover:border-[#f59e0b]/45 transition-colors text-xs sm:text-sm font-bold text-[#f5f2eb] flex items-center justify-between gap-2"
                >
                  <span>{s.label}</span>
                  <span className="font-mono text-[#f59e0b]">→</span>
                </a>
              ))}
            </div>

            <div className="wrap-footer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-5 border-t border-[#f5f2eb]/10">
              <p className="text-xs sm:text-sm text-[#d6d3cb]">
                Final standings and tie-breaker results will be shared on WhatsApp and Instagram.
              </p>

              <button
                onClick={handleSignOut}
                className="w-full sm:w-auto px-6 py-3 rounded-xl font-mono text-xs font-bold tracking-[0.18em] uppercase text-[#f5f2eb] bg-[#121215] border border-[#f5f2eb]/15 hover:border-[#f59e0b]/45 hover:text-[#fbbf24] transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
