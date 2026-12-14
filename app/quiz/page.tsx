"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase/config";
import { doc, getDoc } from "firebase/firestore";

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

function LoadingScreen({ message }: { message: string }) {
  return (
    <main className="relative min-h-screen flex items-center justify-center bg-transparent text-[#faf7f0]">
      <style>{`
        @keyframes spinRing {
          to { transform: rotate(360deg); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div
        className="flex flex-col items-center gap-5 rounded-2xl px-8 py-7"
        style={{
          animation: "fadeUp 0.5s ease-out",
          background: "rgba(24, 21, 18, 0.88)",
          border: "1px solid rgba(240, 196, 108, 0.25)",
          backdropFilter: "blur(16px)",
        }}
      >
        <div className="relative w-14 h-14">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: "2px solid rgba(250, 247, 240, 0.12)",
              borderTopColor: "#f0c46c",
              borderRightColor: "rgba(240, 196, 108, 0.45)",
              animation: "spinRing 0.9s linear infinite",
            }}
          />
          <div className="absolute inset-3 flex items-center justify-center text-[11px] font-mono font-bold text-[#f7d58b]">
            24FPS
          </div>
        </div>
        <p className="text-[#f0ebe1] text-xs font-mono tracking-widest uppercase">
          {message}
        </p>
      </div>
    </main>
  );
}

function ClosedScreen({
  openTime,
  closeTime,
}: {
  openTime: string;
  closeTime: string;
}) {
  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden bg-transparent text-[#faf7f0]">
      <div
        className="relative z-10 max-w-sm w-full mx-4 rounded-2xl p-8 text-center shadow-2xl"
        style={{
          background:
            "linear-gradient(145deg, rgba(28, 25, 21, 0.95) 0%, rgba(15, 13, 11, 0.98) 100%)",
          border: "1px solid rgba(255, 156, 138, 0.35)",
          backdropFilter: "blur(20px)",
        }}
      >
        <div className="text-4xl mb-4">🎞️</div>
        <div
          className="inline-block px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase mb-4"
          style={{
            background: "rgba(255, 156, 138, 0.14)",
            border: "1px solid rgba(255, 156, 138, 0.38)",
            color: "#ff9c8a",
          }}
        >
          Window Closed
        </div>
        <h1 className="text-[#faf7f0] text-xl font-black mb-3 uppercase">
          Quiz Not Available
        </h1>
        <p className="text-[#dcd5c7] text-sm leading-relaxed">
          Available between{" "}
          <span className="text-[#f7d58b] font-semibold">{openTime}</span> and{" "}
          <span className="text-[#f7d58b] font-semibold">{closeTime}</span>.
        </p>
      </div>
    </main>
  );
}

function NoQuestionsScreen() {
  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden bg-transparent text-[#faf7f0]">
      <div
        className="relative z-10 max-w-sm w-full mx-4 rounded-2xl p-8 text-center shadow-2xl"
        style={{
          background:
            "linear-gradient(145deg, rgba(28, 25, 21, 0.95) 0%, rgba(15, 13, 11, 0.98) 100%)",
          border: "1px solid rgba(240, 196, 108, 0.32)",
          backdropFilter: "blur(20px)",
        }}
      >
        <div className="text-4xl mb-4">📋</div>
        <h1 className="text-[#faf7f0] text-lg font-black mb-2 uppercase">
          No Questions Yet
        </h1>
        <p className="text-[#dcd5c7] text-sm">
          Add questions to the{" "}
          <span className="text-[#f7d58b] font-mono">&quot;questions&quot;</span>{" "}
          Firestore collection.
        </p>
      </div>
    </main>
  );
}

export default function QuizPage() {
  const router = useRouter();

  const [uid, setUid] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [config] = useState<QuizConfig | null>(null);
  const [quizState, setQuizState] = useState<QuizState>("loading");

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [answerText, setAnswerText] = useState("");
  const [isLocked, setIsLocked] = useState(false);
  const [cardKey, setCardKey] = useState(0);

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
          const startTime = data.startTime
            ? data.startTime.toDate().getTime()
            : null;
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
        setCardKey((k) => k + 1);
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

  if (quizState === "loading")
    return <LoadingScreen message="Setting up your quiz..." />;
  if (quizState === "no-questions") return <NoQuestionsScreen />;
  if (quizState === "closed") {
    const fmt = (d: string) =>
      new Date(d).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    return (
      <ClosedScreen
        openTime={config ? fmt(config.windowStart) : "--"}
        closeTime={config ? fmt(config.windowEnd) : "--"}
      />
    );
  }

  const currentQuestion: QuizQuestion | undefined = questions[currentIdx];
  if (!currentQuestion)
    return <LoadingScreen message="Loading question..." />;

  const mediaType =
    currentQuestion.mediaType || (currentQuestion as any).mideaType;
  const hasMedia =
    !!mediaType && mediaType !== "none" && !!currentQuestion.mediaUrl;
  const canSubmit = !isLocked && answerText.trim().length > 0;
  const isLastQuestion = currentIdx === questions.length - 1;

  return (
    <>
      <style>{`
        @keyframes panelIn {
          from { opacity: 0; transform: translateY(16px) scale(0.99); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes questionSlide {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .panel-in { animation: panelIn 0.45s cubic-bezier(0.22,1,0.36,1) both; }
        .q-slide  { animation: questionSlide 0.3s ease-out both; }
        .btn-submit:not(:disabled):hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(240, 196, 108, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.65) !important;
        }
        .btn-submit:not(:disabled):active { transform: translateY(0); }
        .btn-skip:not(:disabled):hover {
          background: rgba(250, 247, 240, 0.09) !important;
          border-color: rgba(240, 196, 108, 0.4) !important;
          color: #faf7f0 !important;
        }
        .quiz-answer-input::placeholder { color: rgba(220, 213, 199, 0.4); }
        .quiz-answer-input:focus {
          border-color: rgba(240, 196, 108, 0.65) !important;
          background: rgba(250, 247, 240, 0.07) !important;
          box-shadow: 0 0 0 3px rgba(240, 196, 108, 0.14), 0 0 20px rgba(240, 196, 108, 0.08);
        }
      `}</style>

      <main className="relative min-h-screen w-full flex items-center justify-center p-4 md:p-6 overflow-x-hidden bg-transparent text-[#faf7f0]">
        {tabWarning && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{
              background: "rgba(8, 7, 6, 0.84)",
              backdropFilter: "blur(8px)",
            }}
          >
            <div
              className="max-w-sm w-full rounded-2xl p-7 text-center shadow-2xl"
              style={{
                background:
                  "linear-gradient(145deg, rgba(28, 25, 21, 0.97) 0%, rgba(15, 13, 11, 0.99) 100%)",
                border: "1px solid rgba(255, 156, 138, 0.45)",
              }}
            >
              <div className="text-4xl mb-4">⚠️</div>
              <h2 className="text-[#faf7f0] text-lg font-black mb-2 tracking-tight uppercase">
                Tab Switch Detected
              </h2>
              <p className="text-[#dcd5c7] text-sm leading-relaxed mb-6">
                Leaving this tab isn&apos;t allowed during the quiz. If you
                switch tabs or windows{" "}
                <span className="text-[#ff9c8a] font-semibold">one more time</span>,
                your quiz will be{" "}
                <span className="text-[#ff9c8a] font-semibold">
                  submitted immediately
                </span>{" "}
                with only the questions you&apos;ve answered so far.
              </p>
              <button
                onClick={() => setTabWarning(false)}
                className="w-full py-3.5 rounded-xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer"
                style={{
                  background:
                    "linear-gradient(135deg, #fff4d6 0%, #f0c46c 55%, #d6962e 100%)",
                  color: "#14110e",
                  border: "1px solid rgba(255, 244, 214, 0.85)",
                }}
              >
                I Understand
              </button>
            </div>
          </div>
        )}

        <div
          className="panel-in relative z-10 w-full max-w-3xl flex flex-col rounded-2xl shadow-2xl overflow-hidden"
          style={{
            background:
              "linear-gradient(145deg, rgba(28, 25, 21, 0.95) 0%, rgba(15, 13, 11, 0.98) 100%)",
            border: "1px solid rgba(240, 196, 108, 0.32)",
            backdropFilter: "blur(24px)",
            boxShadow:
              "0 0 0 1px rgba(255, 255, 255, 0.05), 0 32px 90px rgba(0, 0, 0, 0.88)",
          }}
        >
          {/* Gold & Ivory Shimmer Bar */}
          <div
            className="h-[2.5px] w-full"
            style={{
              background:
                "linear-gradient(90deg, #b87b22 0%, #f7d58b 50%, #b87b22 100%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 4.5s linear infinite",
            }}
          />

          <div className="relative flex items-center justify-between px-4 pt-5 pb-3 md:px-8">
            <div className="w-24 flex items-center justify-start flex-shrink-0">
              <Image
                src="/quizinc.jpg"
                alt="QuizInc"
                width={85}
                height={32}
                className="object-contain rounded-sm"
              />
            </div>

            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1.5 rounded-full"
              style={{
                background: "rgba(240, 196, 108, 0.12)",
                border: "1px solid rgba(240, 196, 108, 0.38)",
              }}
            >
              <span
                className="text-[10px] md:text-xs font-black font-mono tracking-widest uppercase"
                style={{
                  background:
                    "linear-gradient(135deg, #fff0c2 15%, #e5a93c 90%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  display: "inline-block",
                }}
              >
                QUESTION-{currentIdx + 1}
              </span>
            </div>

            <div className="w-24 flex items-center justify-end flex-shrink-0">
              <Timer
                key={timerKey}
                durationSeconds={perQSeconds}
                onTimeUp={handleTimeUp}
                isRunning={!isLocked}
              />
            </div>
          </div>

          <div className="px-6 pb-4 md:px-8">
            <ProgressBar
              current={currentIdx + 1}
              total={questions.length}
              answers={answers}
            />
          </div>

          <div
            className="w-full h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(240,196,108,0.25), transparent)",
            }}
          />

          <div className="p-6 md:p-8 flex flex-col flex-1">
            <div
              key={`q-${cardKey}`}
              className="q-slide w-full rounded-xl p-5 md:p-6 mb-5 relative overflow-hidden"
              style={{
                background:
                  "linear-gradient(90deg, rgba(250, 247, 240, 0.065) 0%, rgba(250, 247, 240, 0.025) 100%)",
                border: "1px solid rgba(250, 247, 240, 0.15)",
              }}
            >
              <div
                className="absolute top-0 left-0 w-14 h-14 rounded-br-3xl opacity-45"
                style={{
                  background:
                    "radial-gradient(circle at top left, rgba(240,196,108,0.25), transparent)",
                }}
              />
              <div
                className="absolute bottom-0 right-0 w-12 h-12 rounded-tl-3xl opacity-35"
                style={{
                  background:
                    "radial-gradient(circle at bottom right, rgba(240,196,108,0.2), transparent)",
                }}
              />

              <p className="text-[#faf7f0] text-base md:text-lg font-semibold leading-relaxed text-center relative z-10">
                {currentQuestion.text ||
                  "⚠️ Question text missing — check that the field is named 'text' in Firestore."}
              </p>
            </div>

            {hasMedia && (
              <div
                className="w-full mb-5 rounded-xl overflow-hidden"
                style={{
                  background: "rgba(12, 10, 8, 0.82)",
                  border: "1px solid rgba(240, 196, 108, 0.24)",
                }}
              >
                {mediaType === "video" ? (
                  <video
                    src={currentQuestion.mediaUrl}
                    controls
                    className="w-full aspect-video object-contain"
                    preload="metadata"
                  />
                ) : (
                  <div className="w-full aspect-video flex items-center justify-center bg-[#0d0b09]/75 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentQuestion.mediaUrl!}
                      alt="Context"
                      className="max-w-full max-h-full object-contain rounded-lg"
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Free-text answer input */}
            <div key={`input-${cardKey}`} className="w-full flex flex-col gap-2">
              <label
                htmlFor={`answer-${currentQuestion.id}`}
                className="text-[10px] font-bold tracking-widest uppercase text-[#f0ebe1]"
              >
                Your Answer
              </label>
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
                className="quiz-answer-input w-full rounded-xl px-5 py-4 text-base font-medium text-[#faf7f0] outline-none transition-all duration-200"
                style={{
                  background: "rgba(250, 247, 240, 0.055)",
                  border: "1px solid rgba(250, 247, 240, 0.18)",
                  opacity: isLocked ? 0.5 : 1,
                  cursor: isLocked ? "not-allowed" : "text",
                }}
              />
            </div>

            <div
              className="w-full h-px my-6"
              style={{ background: "rgba(250, 247, 240, 0.12)" }}
            />

            <div className="flex flex-col sm:flex-row gap-3 items-center w-full">
              <button
                onClick={handleSkip}
                disabled={isLocked}
                className="btn-skip w-full sm:w-auto sm:flex-[0_0_auto] order-2 sm:order-1 py-3.5 px-7 rounded-xl text-[11px] font-bold tracking-widest uppercase transition-all duration-150"
                style={{
                  background: "rgba(250, 247, 240, 0.05)",
                  border: "1px solid rgba(250, 247, 240, 0.16)",
                  color: isLocked ? "rgba(250, 247, 240, 0.25)" : "#e6dfd1",
                  cursor: isLocked ? "not-allowed" : "pointer",
                }}
              >
                Skip
              </button>

              <button
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="btn-submit w-full sm:flex-1 order-1 sm:order-2 py-3.5 px-6 rounded-xl text-[11px] font-black tracking-widest uppercase transition-all duration-200"
                style={{
                  background: canSubmit
                    ? "linear-gradient(135deg, #fff4d6 0%, #f0c46c 55%, #d6962e 100%)"
                    : "rgba(250, 247, 240, 0.05)",
                  border: canSubmit
                    ? "1px solid rgba(255, 244, 214, 0.85)"
                    : "1px solid rgba(250, 247, 240, 0.12)",
                  color: canSubmit ? "#14110e" : "rgba(250, 247, 240, 0.35)",
                  cursor: canSubmit ? "pointer" : "not-allowed",
                  boxShadow: canSubmit
                    ? "0 8px 24px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.75)"
                    : "none",
                }}
              >
                {isLastQuestion ? (
                  "Submit Quiz"
                ) : (
                  <span className="inline-flex items-center justify-center gap-1.5">
                    <span>NEXT QUESTION</span>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="shrink-0"
                    >
                      <path
                        d="M5 12h14M13 6l6 6-6 6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
