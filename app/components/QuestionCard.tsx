"use client";

import { QuizQuestion } from "@/lib/firestore/questions";

interface QuestionCardProps {
  question: QuizQuestion;
  value: string;
  onChange: (value: string) => void;
  isLocked?: boolean;
}

export default function QuestionCard({
  question,
  value,
  onChange,
  isLocked = false,
}: QuestionCardProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <label
        htmlFor={`answer-${question.id}`}
        className="text-sm sm:text-base font-black text-[#f5f2eb]"
      >
        Your Answer
      </label>
      <input
        id={`answer-${question.id}`}
        type="text"
        value={value}
        onChange={(e) => !isLocked && onChange(e.target.value)}
        disabled={isLocked}
        placeholder="Type your answer here..."
        autoComplete="off"
        className="w-full rounded-xl px-4 py-3 text-sm sm:text-base bg-[#09090b] text-[#f5f2eb] placeholder-[#f5f2eb]/35 border border-[#f5f2eb]/15 focus:border-[#f59e0b] outline-none transition-colors disabled:opacity-50"
      />
    </div>
  );
}
