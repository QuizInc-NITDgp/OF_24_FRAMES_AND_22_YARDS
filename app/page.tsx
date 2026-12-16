"use client";

import Image from "next/image";
import { auth } from "@/lib/firebase/config";
import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { createUser, getUser } from "@/lib/firestore/user";
import { useState, useEffect, useRef } from "react";
import toast, { Toaster } from "react-hot-toast";
import gsap from "gsap";

export default function LoginPage() {
  const router = useRouter();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setPopupBlocked(false);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await createUser(
        result.user.uid,
        result.user.displayName || "Anonymous",
        result.user.email || ""
      );
      const userData = await getUser(result.user.uid);

      if (userData?.isAttended) {
        router.push("/final");
      } else if (!userData?.phone) {
        router.push("/profile");
      } else {
        router.push("/instructions");
      }
    } catch (error: any) {
      if (error.code === "auth/cancelled-popup-request") return;
      if (error.code === "auth/popup-closed-by-user") {
        setIsSigningIn(false);
        return;
      }
      if (error.code === "auth/popup-blocked") {
        setPopupBlocked(true);
        setIsSigningIn(false);
        return;
      }
      console.error("Sign in failed:", error);
      setIsSigningIn(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      await createUser(user.uid, user.displayName || "Anonymous", user.email || "");
      const userData = await getUser(user.uid);

      if (userData?.isAttended) {
        toast.success("Already attended! Redirecting...", { icon: "🏆" });
        setTimeout(() => router.push("/final"), 1500);
        return;
      }
      if (!userData?.phone) {
        toast("Complete your profile first!", { icon: "👤" });
        setTimeout(() => router.push("/profile"), 1500);
        return;
      }
      toast.success("Already logged in! Moving to instructions...", { icon: "🎬" });
      setTimeout(() => router.push("/instructions"), 1500);
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from(".login-card", {
        y: 22,
        opacity: 0,
        duration: 0.65,
      })
        .from(
          ".hero-line",
          { y: 18, opacity: 0, duration: 0.5, stagger: 0.08 },
          "-=0.35"
        )
        .from(
          ".poster-frame",
          { scale: 0.94, opacity: 0, duration: 0.65 },
          "-=0.5"
        );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const handlePosterMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!posterRef.current) return;
    const rect = posterRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(posterRef.current, {
      rotateY: x * 12,
      rotateX: -y * 12,
      duration: 0.4,
      ease: "power2.out",
      transformPerspective: 900,
    });
  };

  const handlePosterLeave = () => {
    if (!posterRef.current) return;
    gsap.to(posterRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.6,
      ease: "elastic.out(1, 0.5)",
    });
  };

  return (
    <div ref={rootRef} className="relative min-h-screen flex flex-col justify-between overflow-hidden">
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#121215",
            color: "#f5f2eb",
            border: "1px solid rgba(245, 158, 11, 0.45)",
            fontSize: "13px",
            fontWeight: "600",
          },
          duration: 3000,
        }}
      />

      {/* Top Header (Matches Instructions Page) */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-6 md:px-10 pt-6 pb-4 flex items-center justify-between border-b border-[#f5f2eb]/10">
        <div className="flex items-center gap-3">
          <Image
            src="/quizinc.jpg"
            alt="QuizInc"
            width={86}
            height={32}
            className="object-contain rounded-sm"
          />
          <span className="hidden sm:inline-block h-4 w-px bg-[#f5f2eb]/20" />
          <span className="hidden sm:inline-block font-mono text-[11px] tracking-[0.22em] text-[#f5f2eb]/55 uppercase">
            NIT DURGAPUR
          </span>
        </div>

        <span className="font-mono text-[11px] tracking-[0.22em] text-[#f59e0b] uppercase">
          QUIZINC PRESENTS
        </span>
      </header>

      {/* Main Stage Container */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 md:px-10 py-8 flex items-center">
        <div className="login-card w-full rounded-2xl overflow-hidden border border-[#f5f2eb]/15 bg-[#121215] shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
          {/* Matching Clapperboard Top Strip */}
          <div
            className="h-5 w-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #f5f2eb 0px, #f5f2eb 18px, #121215 18px, #121215 36px)",
            }}
          />

          <div className="p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left 7 Cols */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <p className="hero-line font-mono text-[11px] font-bold tracking-[0.25em] text-[#f59e0b] uppercase">
                CINEMA × CRICKET QUIZ
              </p>

              <div className="space-y-1">
  <h1 className="hero-line text-4xl sm:text-6xl font-black tracking-tight text-[#f5f2eb] leading-[0.98] uppercase">
    OF 24 FRAMES
  </h1>
  <div className="hero-line flex items-baseline gap-3">
    <span className="text-4xl sm:text-6xl font-black tracking-tight leading-[0.98] text-[#f5f2eb]/40">
      &amp;
    </span>
    <span className="text-4xl sm:text-6xl font-black tracking-tight leading-[0.98] text-[#f59e0b] uppercase">
      22 YARDS
    </span>
  </div>
</div>


              <p className="hero-line text-sm sm:text-base text-[#d6d3cb] max-w-xl leading-relaxed">
                From cult camera angles to last-ball chases on the 22 yards. Decode iconic frames, trace legendary spells, and race the shot clock to the finals.
              </p>

              <div className="hero-line pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
                <button
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl font-black text-xs sm:text-sm tracking-[0.2em] uppercase text-[#09090b] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer disabled:opacity-60"
                  style={{
                    background: "linear-gradient(135deg, #fef3c7 0%, #f59e0b 55%, #d97706 100%)",
                    boxShadow: "0 14px 36px rgba(245, 158, 11, 0.25)",
                  }}
                >
                  {isSigningIn ? (
                    <>
                      <span className="w-4 h-4 border-2 border-[#09090b]/30 border-t-[#09090b] rounded-full animate-spin" />
                      Entering Arena...
                    </>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 48 48">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.35-8.16 2.35-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      </svg>
                      Continue with Google
                    </>
                  )}
                </button>
              </div>

              {popupBlocked && (
                <p className="text-[#fda4af] text-xs font-medium">
                  ⚠️ Popup was blocked. Allow popups in your browser address bar and try again.
                </p>
              )}
            </div>

            {/* Right 5 Cols: Poster */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div
                ref={posterRef}
                onMouseMove={handlePosterMove}
                onMouseLeave={handlePosterLeave}
                className="poster-frame relative w-full max-w-[380px] aspect-square rounded-2xl p-2 bg-[#09090b] border border-[#f5f2eb]/15 shadow-2xl cursor-pointer"
              >
                <div className="relative w-full h-full rounded-xl overflow-hidden">
                  <Image
                    src="/of24.png"
                    alt="OF 24 Frames and 22 Yards"
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
