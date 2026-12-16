"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { auth } from "@/lib/firebase/config";
import { onAuthStateChanged } from "firebase/auth";
import { createUser, getUser, saveProfile } from "@/lib/firestore/user";
import gsap from "gsap";

const COUNTRY_CODES = [
  { code: "+91", flag: "🇮🇳", name: "India" },
  { code: "+1", flag: "🇺🇸", name: "USA" },
  { code: "+44", flag: "🇬🇧", name: "UK" },
  { code: "+61", flag: "🇦🇺", name: "Australia" },
  { code: "+971", flag: "🇦🇪", name: "UAE" },
  { code: "+65", flag: "🇸🇬", name: "Singapore" },
  { code: "+60", flag: "🇲🇾", name: "Malaysia" },
  { code: "+880", flag: "🇧🇩", name: "Bangladesh" },
  { code: "+92", flag: "🇵🇰", name: "Pakistan" },
  { code: "+94", flag: "🇱🇰", name: "Sri Lanka" },
  { code: "+977", flag: "🇳🇵", name: "Nepal" },
  { code: "+49", flag: "🇩🇪", name: "Germany" },
  { code: "+33", flag: "🇫🇷", name: "France" },
  { code: "+39", flag: "🇮🇹", name: "Italy" },
  { code: "+34", flag: "🇪🇸", name: "Spain" },
  { code: "+55", flag: "🇧🇷", name: "Brazil" },
  { code: "+81", flag: "🇯🇵", name: "Japan" },
  { code: "+82", flag: "🇰🇷", name: "South Korea" },
  { code: "+233", flag: "🇬🇭", name: "Ghana" },
];

const CUSTOM_CODE_VALUE = "CUSTOM";

export default function ProfilePage() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  const [uid, setUid] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState("+91");
  const [customCode, setCustomCode] = useState("");
  const [phone, setPhone] = useState("");
  const [college, setCollege] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [checkingAccess, setCheckingAccess] = useState(true);

  const isCustom = countryCode === CUSTOM_CODE_VALUE;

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
      if (userData?.phone) {
        router.replace("/instructions");
        return;
      }

      setUid(user.uid);
      setCheckingAccess(false);
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (checkingAccess) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".clapper-top", {
        rotate: -12,
        transformOrigin: "left bottom",
        duration: 0.55,
        ease: "bounce.out",
      })
        .from(".profile-head", { y: 18, opacity: 0, duration: 0.55 }, "-=0.3")
        .from(".profile-tile", { y: 18, opacity: 0, duration: 0.45, stagger: 0.07 }, "-=0.3")
        .from(".profile-cta", { y: 16, opacity: 0, duration: 0.45 }, "-=0.2");
    }, rootRef);
    return () => ctx.revert();
  }, [checkingAccess]);

  const handleSubmit = async () => {
    setError("");

    let resolvedCode = countryCode;
    if (isCustom) {
      const digitsOnly = customCode.replace(/\D/g, "");
      if (digitsOnly.length < 1 || digitsOnly.length > 4) {
        setError("Please enter a valid country code (e.g. +351).");
        return;
      }
      resolvedCode = `+${digitsOnly}`;
    }

    const phoneDigits = phone.replace(/\D/g, "");
    const minDigits = resolvedCode === "+91" ? 10 : 1;
    const selectedCountry = COUNTRY_CODES.find((c) => c.code === countryCode);
    if (phoneDigits.length < minDigits) {
      setError(
        resolvedCode === "+91"
          ? "Please enter a valid 10-digit phone number."
          : `Please enter a valid ${isCustom ? "" : selectedCountry?.name || ""} phone number.`
      );
      return;
    }
    if (college.trim().length < 2) {
      setError("Please enter your college or organisation.");
      return;
    }

    setSaving(true);
    try {
      await saveProfile(uid!, `${resolvedCode}${phoneDigits}`, college.trim());
      router.push("/instructions");
    } catch (e) {
      console.error(e);
      setError("Something went wrong. Please try again.");
      setSaving(false);
    }
  };

  if (checkingAccess) {
    return (
      <main className="relative min-h-screen flex items-center justify-center bg-transparent">
        <div className="w-10 h-10 rounded-full border-2 border-[#f5f2eb]/15 border-t-[#f59e0b] animate-spin" />
      </main>
    );
  }

  return (
    <div ref={rootRef} className="relative min-h-screen flex flex-col justify-between overflow-x-hidden">
      <style>{`
        .phone-row {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 0;
        }
        .code-box {
          position: relative;
          width: 100%;
          min-width: 0;
        }
        .wa-mobile-link {
          display: flex;
        }
        .wa-desktop-row {
          display: none;
        }
        @media (min-width: 768px) {
          .phone-row {
            flex-direction: row;
            align-items: stretch;
          }
          .code-box {
            width: 108px;
            flex-shrink: 0;
          }
          .wa-mobile-link {
            display: none;
          }
          .wa-desktop-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
          }
        }
      `}</style>

      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-10 pt-6 pb-4 flex items-center justify-between gap-3 border-b border-[#f5f2eb]/10">
        <Image src="/quizinc.jpg" alt="QuizInc" width={86} height={32} className="object-contain rounded-sm shrink-0" />
        <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.18em] sm:tracking-[0.22em] text-[#f59e0b] uppercase text-right">
          STEP 01 · PROFILE
        </span>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-6 sm:py-8 flex flex-col justify-center min-w-0">
        <div className="rounded-2xl overflow-hidden border border-[#f5f2eb]/15 bg-[#121215]/95 min-w-0">
          <div
            className="clapper-top h-5 w-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #f5f2eb 0px, #f5f2eb 18px, #121215 18px, #121215 36px)",
            }}
          />

          <div className="p-4 sm:p-6 md:p-8 flex flex-col gap-5 sm:gap-6 text-left min-w-0">
            <h1 className="profile-head text-2xl sm:text-5xl font-black tracking-tight text-[#f5f2eb] uppercase text-left">
              PLAYER <span className="text-[#f59e0b]">PROFILE</span>
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <div className="profile-tile p-4 sm:p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 flex flex-col gap-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="whatsapp-input" className="text-sm sm:text-base font-black text-[#f5f2eb] text-left">
                    WhatsApp Number
                  </label>
                  <span className="font-mono text-[10px] tracking-widest text-[#e11d48] uppercase text-right shrink-0">
                    REQUIRED
                  </span>
                </div>

                <div className="phone-row">
                  <div className="code-box">
                    {!isCustom ? (
                      <>
                        <select
                          aria-label="Country code"
                          value={countryCode}
                          onChange={(e) => {
                            setCountryCode(e.target.value);
                            setPhone("");
                            setCustomCode("");
                          }}
                          className="w-full h-full rounded-xl pl-3 pr-7 py-3 text-sm font-mono bg-[#09090b] text-[#f5f2eb] border border-[#f5f2eb]/15 focus:border-[#f59e0b] outline-none appearance-none cursor-pointer"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code} className="bg-[#121215]">
                              {c.flag} {c.code}
                            </option>
                          ))}
                          <option value={CUSTOM_CODE_VALUE} className="bg-[#121215]">
                            🌐 Other
                          </option>
                        </select>
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#f5f2eb]/60 pointer-events-none">
                          ▾
                        </span>
                      </>
                    ) : (
                      <div className="relative h-full">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#f59e0b] font-mono text-sm">
                          +
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          autoFocus
                          value={customCode}
                          onChange={(e) =>
                            setCustomCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                          }
                          placeholder="code"
                          className="w-full h-full rounded-xl pl-6 pr-7 py-3 text-sm font-mono bg-[#09090b] text-[#f5f2eb] border border-[#f59e0b] outline-none min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setCountryCode("+91");
                            setCustomCode("");
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#f5f2eb]/60 hover:text-white cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>

                  <input
                    id="whatsapp-input"
                    type="tel"
                    placeholder={countryCode === "+91" ? "10-digit WhatsApp number" : "Phone number"}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="flex-1 min-w-0 rounded-xl px-4 py-3 text-sm bg-[#09090b] text-[#f5f2eb] placeholder-[#f5f2eb]/35 border border-[#f5f2eb]/15 focus:border-[#f59e0b] outline-none transition-colors text-left"
                  />
                </div>
              </div>

              <div className="profile-tile p-4 sm:p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 flex flex-col justify-between gap-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="college-input" className="text-sm sm:text-base font-black text-[#f5f2eb] text-left">
                    College / Organisation
                  </label>
                  <span className="font-mono text-[10px] tracking-widest text-[#e11d48] uppercase text-right shrink-0">
                    REQUIRED
                  </span>
                </div>
                <input
                  id="college-input"
                  type="text"
                  placeholder="e.g. NIT Durgapur, Jadavpur University..."
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !saving) handleSubmit();
                  }}
                  className="w-full min-w-0 rounded-xl px-4 py-3 text-sm bg-[#09090b] text-[#f5f2eb] placeholder-[#f5f2eb]/35 border border-[#f5f2eb]/15 focus:border-[#f59e0b] outline-none transition-colors text-left"
                />
              </div>
            </div>

            <div className="profile-tile p-4 sm:p-5 rounded-2xl bg-[#121215] border border-[#f5f2eb]/12 min-w-0">
              <a
                href="https://chat.whatsapp.com/GzKPpQmJYFV7ag5sAgwUqS?s=sw&p=a&mlu=1"
                target="_blank"
                rel="noopener noreferrer"
                className="wa-mobile-link items-center justify-between gap-2 text-xs font-bold text-[#f5f2eb] hover:text-[#fbbf24] transition-colors"
              >
                <span>Join our WhatsApp group</span>
                <span className="font-mono text-[#f59e0b]">→</span>
              </a>

              <div className="wa-desktop-row">
                <div className="text-left min-w-0">
                  <h2 className="text-base font-black text-[#f5f2eb]">
                    Official QuizInc WhatsApp Group
                  </h2>
                  <p className="text-sm text-[#d6d3cb] mt-0.5">
                    Join for announcements, tie-breakers, and live leaderboard updates.
                  </p>
                </div>
                <a
                  href="https://chat.whatsapp.com/GzKPpQmJYFV7ag5sAgwUqS?s=sw&p=a&mlu=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="self-center shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-mono text-xs font-bold tracking-[0.18em] uppercase text-[#f5f2eb] bg-[#09090b] border border-[#f5f2eb]/15 hover:border-[#f59e0b]/45 hover:text-[#fbbf24] transition-colors"
                >
                  <span>Join Group</span>
                  <span className="text-[#f59e0b]">→</span>
                </a>
              </div>
            </div>

            {error && (
              <p className="text-[#fda4af] text-xs font-medium text-left">⚠️ {error}</p>
            )}

            <div className="profile-cta flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-5 border-t border-[#f5f2eb]/10 min-w-0">
              <p className="text-xs sm:text-sm text-[#d6d3cb] text-left">
                Your details are only used to contact you after prelims end and will never be misused.
              </p>

              <button
                onClick={handleSubmit}
                disabled={saving}
                className="w-full sm:w-auto shrink-0 px-10 py-4 rounded-xl font-black text-xs sm:text-sm tracking-[0.2em] uppercase text-[#09090b] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer disabled:opacity-60"
                style={{
                  background: "linear-gradient(135deg, #fef3c7 0%, #f59e0b 55%, #d97706 100%)",
                  boxShadow: "0 14px 36px rgba(245, 158, 11, 0.25)",
                }}
              >
                {saving ? "Saving..." : "Continue →"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
