"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { auth } from "@/lib/firebase/config";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
} from "firebase/auth";
import { createUser, getUser } from "@/lib/firestore/user";
import gsap from "gsap";

const POPUP_BLOCKED_MESSAGE =
  "⚠️ Popup was blocked. Please click the popup icon in your address bar and allow popups for this site, turn off your ad blocker or VPN if any, then try again.";

const GOLD_BTN = {
  background: "linear-gradient(135deg, #fef3c7 0%, #f59e0b 55%, #d97706 100%)",
  boxShadow: "0 14px 36px rgba(245, 158, 11, 0.25)",
};

const CLAPPER_STRIP = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, #f5f2eb 0px, #f5f2eb 18px, #121215 18px, #121215 36px)",
};

export default function HomePage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCheckingAuth(false);
        return;
      }

      await createUser(
        user.uid,
        user.displayName || "Anonymous",
        user.email || ""
      );
      const userData = await getUser(user.uid);

      if (userData?.isAttended) return router.replace("/final");
      if (userData?.phone) return router.replace("/instructions");
      router.replace("/profile");
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (checkingAuth) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(".clapper-top", {
          rotate: -12,
          transformOrigin: "left bottom",
          duration: 0.55,
          ease: "bounce.out",
        })
        .from(".hero-copy", { y: 20, opacity: 0, duration: 0.6 }, "-=0.3")
        .from(".hero-poster", { y: 20, opacity: 0, duration: 0.6 }, "-=0.4");
    }, rootRef);
    return () => ctx.revert();
  }, [checkingAuth]);

  const handleGoogleSignIn = async () => {
    setError("");
    setSigningIn(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      await createUser(
        user.uid,
        user.displayName || "Anonymous",
        user.email || ""
      );
      const userData = await getUser(user.uid);

      if (userData?.isAttended) return router.push("/final");
      if (userData?.phone) return router.push("/instructions");
      router.push("/profile");
    } catch (err: unknown) {
      console.error(err);
      const firebaseError = err as { code?: string; message?: string };
      const isPopupBlocked =
        firebaseError?.code === "auth/popup-blocked" ||
        firebaseError?.message?.toLowerCase().includes("popup");

      setError(
        isPopupBlocked
          ? POPUP_BLOCKED_MESSAGE
          : "Sign-in failed. Please try again."
      );
      setSigningIn(false);
    }
  };

  if (checkingAuth) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-transparent">
        <div className="w-10 h-10 rounded-full border-2 border-[#f5f2eb]/15 border-t-[#f59e0b] animate-spin" />
      </main>
    );
  }

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen flex flex-col justify-between overflow-x-hidden"
    >
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-10 pt-6 pb-4 flex items-center justify-between gap-3 border-b border-[#f5f2eb]/10">
        <Image
          src="/quizinc.jpg"
          alt="QuizInc"
          width={86}
          height={32}
          className="object-contain rounded-sm shrink-0"
        />
        <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.2em] text-[#f59e0b] uppercase">
          CINEMA × CRICKET
        </span>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-6 sm:py-8 flex flex-col justify-center min-w-0">
        <div className="rounded-2xl overflow-hidden border border-[#f5f2eb]/15 bg-[#121215]/95 min-w-0">
          <div className="clapper-top h-5 w-full" style={CLAPPER_STRIP} />

          <div className="p-5 sm:p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-w-0">
            <div className="hero-copy lg:col-span-7 flex flex-col gap-5 text-left min-w-0">
              <p className="font-mono text-[11px] font-bold tracking-[0.25em] text-[#f59e0b] uppercase">
                CINEMA × CRICKET QUIZ
              </p>

              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-[#f5f2eb] uppercase leading-[1.05]">
                OF 24 FRAMES
                <br />
                &amp; <span className="text-[#f59e0b]">22 YARDS</span>
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-[#d6d3cb] leading-relaxed max-w-xl">
                From cult camera angles to last-ball chases on the 22 yards.
                Decode iconic frames, trace legendary spells, and race the shot
                clock to the finals.
              </p>

              <div className="max-w-xl border-t border-[#f5f2eb]/12 divide-y divide-[#f5f2eb]/12 text-xs sm:text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-bold text-[#f59e0b]">Prelims</span>
                  <span className="text-[#f5f2eb] text-right">
                    19 Dec 2026 on Website
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-bold text-[#f59e0b]">Finals</span>
                  <span className="text-[#f5f2eb] text-right">
                    20 Dec 2026 on Google Meet
                  </span>
                </div>
              </div>

              <div className="pt-1 flex flex-col items-start gap-2.5">
                <button
                  onClick={handleGoogleSignIn}
                  disabled={signingIn}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl font-black text-xs sm:text-sm tracking-[0.2em] uppercase text-[#09090b] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer disabled:opacity-60"
                  style={GOLD_BTN}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.24 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02C.37 7.47 0 8.91 0 10.44s.37 2.97 1.02 4.26l4.01-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
                    />
                  </svg>
                  <span>
                    {signingIn ? "Signing in..." : "Continue with Google"}
                  </span>
                </button>

                {error && (
                  <p className="text-[#fda4af] text-xs font-medium">
                    {error}
                  </p>
                )}
              </div>
            </div>

            <div className="hero-poster lg:col-span-5 flex justify-center lg:justify-end min-w-0">
              <div className="w-full max-w-sm rounded-2xl overflow-hidden border border-[#f5f2eb]/15 bg-[#09090b] p-2">
                <Image
                  src="/of24.webp"
                  alt="Of 24 Frames & 22 Yards"
                  width={480}
                  height={480}
                  priority
                  className="w-full h-auto rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}