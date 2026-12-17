"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";
import gsap from "gsap";

import {
  fetchQuestions,
  QuizQuestion,
  QuizConfig,
} from "@/lib/firestore/questions";
import { getUser, saveAnswer, submitQuiz } from "@/lib/firestore/user";
import ProgressBar from "@/app/components/ProgressBar";
import Timer from "@/app/components/Timer";

const FALLBACK_PER_Q_SECONDS = 90;
type QuizState = "loading" | "closed" | "active" | "done" | "no-questions";

const TAB_SWITCH_STORAGE_PREFIX = "of24frames-22yards-quiz:tabSwitchCount:";

function getTabSwitchCount(uid: string): number {
  if (typeof window === "undefined") return 0;
  return parseInt(
    sessionStorage.getItem(`${TAB_SWITCH_STORAGE_PREFIX}${uid}`) || "0",
    10
  );
}

function bumpTabSwitchCount(uid: string): number {
  const next = getTabSwitchCount(uid) + 1;
  if (typeof window !== "undefined") {
    sessionStorage.setItem(`${TAB_SWITCH_STORAGE_PREFIX}${uid}`, String(next));
  }
  return next;
}

export default function QuizPage() {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);

  const [uid, setUid] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [config] = useState<QuizConfig | null>(null);
  const [quizState, setQuizState] = useState<QuizState>("loading");

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [answerText, setAnswerText] = useState("");
  const [isLocked, setIsLocked] = useState(false);

  const questionStartMs = useRef<number>(Date.now());
  const cumulativeMs = useRef<number>(0);
  const [perQSeconds, setPerQSeconds] = useState(FALLBACK_PER_Q_SECONDS);
  const [timerKey, setTimerKey] = useState(0);

  const [tabWarning, setTabWarning] = useState(false);
  const endingDueToViolation = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/");
        return;
      }
      const userData = await getUser(user.uid);
      if (userData?.isAttended) {
        router.replace("/final");
        return;
      }
      if (!userData?.phone) {
        router.replace("/profile");
        return;
      }

      setUid(user.uid);

      try {
        const snap = await getDoc(doc(db, "config", "quizWindow"));
        if (snap.exists()) {
          const data = snap.data();
          const now = Date.now();
          const startTime = data.startTime ? data.startTime.toDate().getTime() : null;
          const endTime = data.endTime ? data.endTime.toDate().getTime() : null;

          if (startTime && now < startTime) {
            router.replace("/instructions");
            return;
          }
          if (endTime && now > endTime) {
            router.replace("/instructions");
            return;
          }

          setPerQSeconds(data.perQuestionSeconds ?? FALLBACK_PER_Q_SECONDS);
        }

        const qs = await fetchQuestions();
        if (qs.length === 0) {
          setQuizState("no-questions");
          return;
        }

        setQuestions(qs);
        setAnswers(Array(qs.length).fill(null));
        questionStartMs.current = Date.now();
        setQuizState("active");
      } catch (err) {
        console.error("Failed to load quiz:", err);
        setQuizState("closed");
      }
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (quizState !== "active" || !stageRef.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.set(".clapper-top", { rotate: 0, transformOrigin: "left bottom" })
        .to(".clapper-top", { rotate: -22, duration: 0.24, ease: "power2.out" })
        .to(".clapper-top", { rotate: 0, duration: 0.32, ease: "bounce.out" })
        .fromTo(
          ".frame-stage",
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.38 },
          "-=0.2"
        );
    }, stageRef);
    return () => ctx.revert();
  }, [currentIdx, quizState]);

  const advanceOrFinish = useCallback(
    async (chosenAnswer: string | null) => {
      if (!uid || questions.length === 0) return;
      const elapsedMs = Date.now() - questionStartMs.current;
      cumulativeMs.current += elapsedMs;

      await saveAnswer(uid, currentIdx, chosenAnswer, elapsedMs);

      const updatedAnswers = [...answers];
      updatedAnswers[currentIdx] = chosenAnswer;
      setAnswers(updatedAnswers);

      const nextIdx = currentIdx + 1;
      if (nextIdx >= questions.length) {
        await submitQuiz(uid, updatedAnswers, cumulativeMs.current);
        setQuizState("done");
        router.replace("/final");
      } else {
        setAnswerText("");
        setIsLocked(false);
        setCurrentIdx(nextIdx);
        questionStartMs.current = Date.now();
        setTimerKey((k) => k + 1);
        setQuizState("active");
      }
    },
    [uid, currentIdx, answers, questions.length, router]
  );

  const forceEndQuiz = useCallback(async () => {
    if (!uid || questions.length === 0 || endingDueToViolation.current) return;
    endingDueToViolation.current = true;
    setIsLocked(true);

    const elapsedMs = Date.now() - questionStartMs.current;
    const trimmed = answerText.trim();
    const updatedAnswers = [...answers];
    if (trimmed.length > 0) updatedAnswers[currentIdx] = trimmed;
    const totalTimeMs = cumulativeMs.current + elapsedMs;

    try {
      await submitQuiz(uid, updatedAnswers, totalTimeMs);
    } catch (err) {
      console.error("Auto-submit after tab-switch violation failed:", err);
    }

    setAnswers(updatedAnswers);
    setQuizState("done");
    router.replace("/final");
  }, [uid, questions.length, answerText, answers, currentIdx, router]);

  const handleSubmit = useCallback(() => {
    const trimmed = answerText.trim();
    if (isLocked || !trimmed) return;
    setIsLocked(true);
    advanceOrFinish(trimmed);
  }, [isLocked, answerText, advanceOrFinish]);

  const handleSkip = useCallback(() => {
    if (isLocked) return;
    setIsLocked(true);
    advanceOrFinish(null);
  }, [isLocked, advanceOrFinish]);

  const handleTimeUp = useCallback(() => {
    if (isLocked) return;
    setIsLocked(true);
    const trimmed = answerText.trim();
    advanceOrFinish(trimmed.length > 0 ? trimmed : null);
  }, [isLocked, answerText, advanceOrFinish]);

  useEffect(() => {
    if (quizState !== "active" || !uid) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "hidden") return;
      const count = bumpTabSwitchCount(uid);
      if (count === 1) {
        setTabWarning(true);
      } else if (count >= 2) {
        setTabWarning(false);
        forceEndQuiz();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [quizState, uid, forceEndQuiz]);

  if (quizState === "loading") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-[#f5f2eb]/15 border-t-[#f59e0b] animate-spin" />
          <span className="font-mono text-xs tracking-[0.25em] text-[#fbbf24] uppercase">
            LOADING QUIZ...
          </span>
        </div>
      </main>
    );
  }

  if (quizState === "no-questions" || quizState === "closed") {
    const fmt = (d: string) =>
      new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-transparent">
        <div className="max-w-md w-full rounded-2xl overflow-hidden bg-[#121215]/95 border border-[#f5f2eb]/15 text-center">
          <div
            className="h-5 w-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #f5f2eb 0px, #f5f2eb 18px, #121215 18px, #121215 36px)",
            }}
          />
          <div className="p-8">
            <h1 className="text-2xl font-black text-[#f5f2eb] uppercase">
              {quizState === "no-questions" ? "No Questions Loaded" : "Quiz Closed"}
            </h1>
            <p className="text-sm text-[#d6d3cb] mt-2">
              {quizState === "no-questions"
                ? 'Add questions to the "questions" collection in Firestore.'
                : `Open between ${config ? fmt(config.windowStart) : "--"} and ${config ? fmt(config.windowEnd) : "--"}.`}
            </p>
          </div>
        </div>
      </main>
    );
  }

  const currentQuestion: QuizQuestion | undefined = questions[currentIdx];
  if (!currentQuestion) return null;

  const mediaType =
    currentQuestion.mediaType || (currentQuestion as any).mideaType;
  const hasMedia =
    !!mediaType && mediaType !== "none" && !!currentQuestion.mediaUrl;
  const canSubmit = !isLocked && answerText.trim().length > 0;
  const isLastQuestion = currentIdx === questions.length - 1;

  return (
    <div ref={stageRef} className="relative min-h-screen flex flex-col justify-between">
      {tabWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="max-w-md w-full rounded-2xl overflow-hidden bg-[#121215] border border-[#e11d48]">
            <div
              className="h-5 w-full"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(-45deg, #e11d48 0px, #e11d48 18px, #121215 18px, #121215 36px)",
              }}
            />
            <div className="p-6 md:p-8 flex flex-col gap-4 text-left">
              <h2 className="text-xl font-black text-[#f5f2eb] uppercase">
                Tab Switch Detected
              </h2>
              <p className="text-xs sm:text-sm text-[#d6d3cb] leading-relaxed">
                Leaving this window is not allowed.{" "}
                <span className="text-[#fda4af] font-bold">One more tab switch</span>{" "}
                will immediately submit your quiz.
              </p>
              <button
                onClick={() => setTabWarning(false)}
                className="w-full mt-2 py-3.5 rounded-xl font-black text-xs tracking-[0.2em] uppercase text-[#09090b] cursor-pointer"
                style={{
                  background: "linear-gradient(135deg, #fef3c7 0%, #f59e0b 60%, #d97706 100%)",
                }}
              >
                Resume Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="w-full max-w-6xl mx-auto px-6 md:px-10 pt-5 pb-4 flex items-center justify-between gap-4 border-b border-[#f5f2eb]/10">
        <Image src="/quizinc.jpg" alt="QuizInc" width={86} height={32} className="object-contain rounded-sm" />

        <div className="hidden md:block flex-1 max-w-md">
          <ProgressBar current={currentIdx + 1} total={questions.length} answers={answers} />
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="hidden sm:inline uppercase tracking-widest text-[#f5f2eb]/55">
            TIMER
          </span>
          <div className="-my-3">
            <Timer
              key={timerKey}
              durationSeconds={perQSeconds}
              onTimeUp={handleTimeUp}
              isRunning={!isLocked}
            />
          </div>
        </div>
      </header>

      <div className="md:hidden px-6 pt-3">
        <ProgressBar current={currentIdx + 1} total={questions.length} answers={answers} />
      </div>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 md:px-10 py-8 flex flex-col justify-center">
        <div className="rounded-2xl overflow-visible border border-[#f5f2eb]/15 bg-[#121215]/95">
          <div
            className="clapper-top h-5 w-full rounded-t-2xl"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #f5f2eb 0px, #f5f2eb 18px, #121215 18px, #121215 36px)",
            }}
          />

          <div className="frame-stage p-6 md:p-8 flex flex-col gap-5 text-left">
            <div className="flex flex-col gap-1.5">
              <p className="font-mono text-[11px] font-bold tracking-[0.25em] text-[#f59e0b] uppercase">
                QUESTION {String(currentIdx + 1).padStart(2, "0")} OF {String(questions.length).padStart(2, "0")}
              </p>
              <h1 className="text-base sm:text-lg font-bold text-[#f5f2eb] leading-relaxed">
                {currentQuestion.text || "⚠️ Question text missing in Firestore."}
              </h1>
            </div>

            {hasMedia && (
              <div className="p-4 sm:p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 flex flex-col gap-3">
                <span className="text-sm font-black text-[#f5f2eb]">
                  Media Clue
                </span>
                {mediaType === "video" ? (
                  <video
                    src={currentQuestion.mediaUrl}
                    controls
                    className="w-full max-h-[380px] object-contain rounded-xl bg-[#09090b] border border-[#f5f2eb]/10"
                    preload="metadata"
                  />
                ) : (
                  <div className="w-full max-h-[380px] flex items-center justify-center bg-[#09090b] rounded-xl overflow-hidden border border-[#f5f2eb]/10 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentQuestion.mediaUrl!}
                      alt="Question clue"
                      className="max-w-full max-h-[360px] object-contain rounded-lg"
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="p-4 sm:p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`answer-${currentQuestion.id}`}
                  className="text-sm sm:text-base font-black text-[#f5f2eb]"
                >
                  Your Answer
                </label>
                <span className="font-mono text-[10px] tracking-widest text-[#f5f2eb]/45 uppercase">
                  ENTER TO SUBMIT
                </span>
              </div>

              <input
                id={`answer-${currentQuestion.id}`}
                type="text"
                value={answerText}
                onChange={(e) => !isLocked && setAnswerText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canSubmit) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                disabled={isLocked}
                placeholder="Type your answer here..."
                autoComplete="off"
                className="w-full rounded-xl px-4 py-3 text-sm sm:text-base bg-[#09090b] text-[#f5f2eb] placeholder-[#f5f2eb]/35 border border-[#f5f2eb]/15 focus:border-[#f59e0b] outline-none transition-colors disabled:opacity-50"
              />

              <p className="text-xs text-[#d6d3cb]">
                You cannot go back to a previous question once answered or skipped.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-5 border-t border-[#f5f2eb]/10">
              <button
                onClick={handleSkip}
                disabled={isLocked}
                className="w-full sm:w-auto px-6 py-3 rounded-xl font-mono text-xs font-bold tracking-[0.18em] uppercase text-[#f5f2eb] bg-[#121215] border border-[#f5f2eb]/15 hover:border-[#f59e0b]/45 hover:text-[#fbbf24] transition-colors cursor-pointer disabled:opacity-40"
              >
                Skip Question
              </button>

              <button
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="w-full sm:w-auto shrink-0 px-10 py-4 rounded-xl font-black text-xs sm:text-sm tracking-[0.2em] uppercase transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                style={{
                  background: canSubmit
                    ? "linear-gradient(135deg, #fef3c7 0%, #f59e0b 55%, #d97706 100%)"
                    : "rgba(245, 242, 235, 0.08)",
                  color: canSubmit ? "#09090b" : "rgba(245, 242, 235, 0.35)",
                  cursor: canSubmit ? "pointer" : "not-allowed",
                  boxShadow: canSubmit ? "0 14px 36px rgba(245, 158, 11, 0.25)" : "none",
                }}
              >
                {isLastQuestion ? "Submit Quiz ✓" : "Next Question →"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
