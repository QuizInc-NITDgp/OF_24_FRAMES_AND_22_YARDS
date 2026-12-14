"use client";
import Image from "next/image";
import { auth } from "@/lib/firebase/config";
import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { createUser, getUser } from "@/lib/firestore/user";
import { useState, useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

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
  }, []);

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#1a1714",
            color: "#faf7f0",
            border: "1px solid rgba(240, 196, 108, 0.45)",
            fontSize: "13px",
            fontWeight: "600",
          },
          duration: 3000,
        }}
      />
      <style>{`
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
        @keyframes panelIn {
          from { opacity: 0; transform: translateY(20px) scale(0.99); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes itemIn {
          from { opacity: 0; transform: translateX(-12px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .panel-in   { animation: panelIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .login-item { animation: itemIn 0.4s ease-out both; }
        .login-item:nth-child(1) { animation-delay: 0.1s; }
        .login-item:nth-child(2) { animation-delay: 0.17s; }
        .login-item:nth-child(3) { animation-delay: 0.24s; }

        .cta-btn:not(:disabled):hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(240, 196, 108, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.65) !important;
        }
      `}</style>

      <main className="relative min-h-screen flex items-center justify-center overflow-hidden p-4 bg-transparent text-[#faf7f0]">
        <div
          className="panel-in relative z-10 flex flex-col md:flex-row max-w-3xl w-full rounded-2xl overflow-hidden shadow-2xl"
          style={{
            background:
              "linear-gradient(145deg, rgba(28, 25, 21, 0.95) 0%, rgba(15, 13, 11, 0.98) 100%)",
            border: "1px solid rgba(240, 196, 108, 0.32)",
            backdropFilter: "blur(20px)",
            boxShadow:
              "0 0 0 1px rgba(255, 255, 255, 0.05), 0 32px 90px rgba(0, 0, 0, 0.88)",
          }}
        >
          {/* Crisp Gold & Warm Ivory Top Foil Bar */}
          <div
            className="absolute top-0 left-0 right-0 h-[2.5px] z-20"
            style={{
              background:
                "linear-gradient(90deg, #b87b22 0%, #f7d58b 50%, #b87b22 100%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 4.5s linear infinite",
            }}
          />

          {/* Left Column: 35mm Filmstrip Frame */}
          <div className="relative w-full md:flex-1 md:min-h-[470px] bg-[#0b0a09] flex">
            <div className="w-3.5 flex-shrink-0 border-r border-white/10 px-0.5 py-2">
              <div className="w-full h-full film-sprockets opacity-90" />
            </div>

            <div className="relative flex-1 min-h-[260px] md:min-h-full overflow-hidden">
              <Image
                src="/of24.png"
                alt="OF 24 Frames and 22 Yards"
                width={800}
                height={1200}
                className="w-full h-auto md:absolute md:inset-0 md:h-full md:object-cover contrast-115 opacity-95"
                priority
              />
              <div
                className="hidden md:block absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(to right, rgba(10,10,9,0.05), rgba(15,13,11,0.45))",
                }}
              />
            </div>

            <div className="w-3.5 flex-shrink-0 border-l border-white/10 px-0.5 py-2">
              <div className="w-full h-full film-sprockets opacity-90" />
            </div>
          </div>

          {/* Right Column: High-Contrast Editorial Content */}
          <div className="flex-1 flex flex-col justify-center gap-6 p-7 md:p-9">
            <div className="flex items-center justify-between gap-2">
              <Image
                src="/quizinc.jpg"
                alt="QuizInc logo"
                width={85}
                height={32}
                className="object-contain rounded-sm"
              />
              <span
                className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.16em]"
                style={{
                  background: "rgba(240, 196, 108, 0.14)",
                  border: "1px solid rgba(240, 196, 108, 0.42)",
                  color: "#f7d58b",
                }}
              >
                QUIZINC PRESENTS
              </span>
            </div>

            <div>
              <h1 className="text-3xl md:text-[2.15rem] font-black tracking-tight text-[#faf7f0] leading-[1.04] uppercase">
                OF 24 FRAMES
                <span className="block mt-1.5">
                  <span className="text-[#d6cec0] font-bold text-xl md:text-2xl mr-2">
                    &amp;
                  </span>
                  <span
                    className="italic font-serif font-semibold tracking-normal text-3xl md:text-[2.25rem]"
                    style={{
                      background:
                        "linear-gradient(135deg, #fff0c2 15%, #e5a93c 90%)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      backgroundClip: "text",
                    }}
                  >
                    22 Yards
                  </span>
                </span>
              </h1>
              <p className="text-[#dcd5c7] text-[14px] mt-3 font-normal leading-relaxed">
                Where timeless cinema meets classic cricket. Step into the arena, lock your answers, and claim your spot in the finals.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {[
                "Cult cinema stills, frames & directors",
                "Iconic 22-yard spells, knocks & trivia",
                "Rapid-fire rounds & live standings",
              ].map((text, i) => (
                <div
                  key={i}
                  className="login-item flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-all duration-200 hover:border-[#f0c46c]/45"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(250, 247, 240, 0.07) 0%, rgba(250, 247, 240, 0.025) 100%)",
                    border: "1px solid rgba(250, 247, 240, 0.14)",
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full inline-block flex-shrink-0"
                    style={{
                      background:
                        "linear-gradient(135deg, #fff0c2 0%, #e5a93c 100%)",
                      boxShadow: "0 0 8px rgba(229, 169, 60, 0.65)",
                    }}
                  />
                  <p className="text-[#f0ebe1] text-xs font-medium tracking-wide">
                    {text}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 mt-1">
              <button
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="cta-btn w-full flex items-center justify-center gap-3 font-black text-xs tracking-widest uppercase rounded-full py-3.5 transition-all duration-200 active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  background:
                    "linear-gradient(135deg, #fff4d6 0%, #f0c46c 55%, #d6962e 100%)",
                  color: "#14110e",
                  border: "1px solid rgba(255, 244, 214, 0.85)",
                  boxShadow:
                    "0 8px 24px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.75)",
                }}
              >
                {isSigningIn ? (
                  <>
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        border: "2px solid rgba(20, 17, 14, 0.25)",
                        borderTopColor: "#14110e",
                        borderRadius: "50%",
                        animation: "spin 0.8s linear infinite",
                      }}
                    />
                    Signing in...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 48 48">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.35-8.16 2.35-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    Sign in with Google
                  </>
                )}
              </button>

              {popupBlocked && (
                <p className="text-[#ff9c8a] text-[11px] text-center leading-relaxed font-medium">
                  ⚠️ Popup was blocked. Please click the popup icon in your address bar and allow popups for this site, then try again.
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
