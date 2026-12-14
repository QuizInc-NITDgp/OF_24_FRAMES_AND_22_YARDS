"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase/config";
import { onAuthStateChanged } from "firebase/auth";
import { createUser, getUser, saveProfile } from "@/lib/firestore/user";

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
        @keyframes fieldIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .panel-in  { animation: panelIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .field-in  { animation: fieldIn 0.4s ease-out both; }
        .field-in:nth-child(1) { animation-delay: 0.1s; }
        .field-in:nth-child(2) { animation-delay: 0.18s; }
        .field-in:nth-child(3) { animation-delay: 0.26s; }
        .submit-btn:not(:disabled):hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(240, 196, 108, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.65) !important;
        }
      `}</style>

      <main className="relative min-h-screen flex items-center justify-center overflow-hidden p-4 bg-transparent text-[#faf7f0]">
        <div
          className="panel-in relative z-10 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl"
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
            className="h-[2.5px]"
            style={{
              background:
                "linear-gradient(90deg, #b87b22 0%, #f7d58b 50%, #b87b22 100%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 4.5s linear infinite",
            }}
          />

          <div className="px-7 md:px-9 pt-8 pb-9 flex flex-col gap-7 min-w-0 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <Image
                src="/quizinc.jpg"
                alt="QuizInc logo"
                width={85}
                height={32}
                className="object-contain bg-transparent rounded-sm"
              />
              <span
                className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.16em]"
                style={{
                  background: "rgba(240, 196, 108, 0.14)",
                  border: "1px solid rgba(240, 196, 108, 0.4)",
                  color: "#f7d58b",
                }}
              >
                OF24Frames × 22 Yards
              </span>
            </div>

            {/* Title */}
            <div>
              <h1 className="text-3xl md:text-4xl font-black tracking-tight text-[#faf7f0] leading-none uppercase">
                SETUP
                <span
                  className="ml-2 italic font-serif font-semibold tracking-normal text-3xl md:text-[2.4rem] leading-none"
                  style={{
                    background:
                      "linear-gradient(135deg, #fff0c2 15%, #e5a93c 90%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  PROFILE
                </span>
              </h1>
            </div>

            {/* Phone field */}
            <div className="field-in flex flex-col gap-2">
              <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#f0ebe1]">
                WhatsApp Number <span className="text-[#ff9c8a]">*</span>
              </label>

              <div className="flex gap-2 min-w-0">
                <div className="relative flex-shrink-0" style={{ width: "95px" }}>
                  {!isCustom ? (
                    <>
                      <select
                        value={countryCode}
                        onChange={(e) => {
                          setCountryCode(e.target.value);
                          setPhone("");
                          setCustomCode("");
                        }}
                        className="w-full rounded-xl pl-3 pr-7 py-3 text-sm font-mono text-[#faf7f0] outline-none focus:ring-1 focus:ring-[#f0c46c]/60 appearance-none cursor-pointer"
                        style={{
                          background: "rgba(250, 247, 240, 0.06)",
                          border: "1px solid rgba(250, 247, 240, 0.16)",
                        }}
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code} style={{ background: "#181512" }}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                        <option value={CUSTOM_CODE_VALUE} style={{ background: "#181512" }}>
                          🌐 Other
                        </option>
                      </select>

                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 6"
                        fill="none"
                        className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      >
                        <path
                          d="M1 1L5 5L9 1"
                          stroke="rgba(250,247,240,0.65)"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </>
                  ) : (
                    <>
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#f0c46c] text-sm font-mono pointer-events-none">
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
                        className="w-full rounded-xl pl-6 pr-7 py-3 text-sm font-mono text-[#faf7f0] placeholder-[#dcd5c7]/40 outline-none focus:ring-1 focus:ring-[#f0c46c]/60"
                        style={{
                          background: "rgba(250, 247, 240, 0.06)",
                          border: "1px solid rgba(250, 247, 240, 0.16)",
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setCountryCode("+91");
                          setCustomCode("");
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#dcd5c7]/70 hover:text-[#faf7f0] transition-colors cursor-pointer"
                        aria-label="Back to country list"
                      >
                        <svg width="9" height="9" viewBox="0 0 10 10" fill="none">
                          <path
                            d="M1 1L9 9M9 1L1 9"
                            stroke="currentColor"
                            strokeWidth="1.3"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    </>
                  )}
                </div>

                <input
                  type="tel"
                  placeholder={countryCode === "+91" ? "10-digit number" : "Phone number"}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 min-w-0 rounded-xl px-4 py-3 text-sm text-[#faf7f0] placeholder-[#dcd5c7]/40 outline-none focus:ring-1 focus:ring-[#f0c46c]/60"
                  style={{
                    background: "rgba(250, 247, 240, 0.06)",
                    border: "1px solid rgba(250, 247, 240, 0.16)",
                  }}
                />
              </div>

              {/* Privacy note */}
              <div
                className="flex items-start gap-2 rounded-xl px-3.5 py-2.5"
                style={{
                  background: "rgba(250, 247, 240, 0.04)",
                  border: "1px solid rgba(250, 247, 240, 0.12)",
                }}
              >
                <p className="text-[#dcd5c7] text-[10.5px] leading-relaxed">
                  Your number is only used to add you to the WhatsApp group for results and announcements. We will never share or misuse it.
                </p>
              </div>
            </div>

            {/* College / Organisation field */}
            <div className="field-in flex flex-col gap-2">
              <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#f0ebe1]">
                College / Organisation <span className="text-[#ff9c8a]">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. NIT DURGAPUR, JU, MCK,..."
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="rounded-xl px-4 py-3 text-sm text-[#faf7f0] placeholder-[#dcd5c7]/40 outline-none focus:ring-1 focus:ring-[#f0c46c]/60"
                style={{
                  background: "rgba(250, 247, 240, 0.06)",
                  border: "1px solid rgba(250, 247, 240, 0.16)",
                }}
              />
            </div>

            {/* WhatsApp Group Link Section */}
            <div className="field-in flex flex-col gap-2">
              <label className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#f0ebe1]">
                Official Contest Group
              </label>
              <a
                href="https://chat.whatsapp.com/GzKPpQmJYFV7ag5sAgwUqS?s=sw&p=a&mlu=1"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl px-4 py-3 text-sm transition-all duration-200 hover:border-[#f0c46c]/45"
                style={{
                  background: "rgba(250, 247, 240, 0.055)",
                  border: "1px solid rgba(250, 247, 240, 0.16)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(240, 196, 108, 0.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(250, 247, 240, 0.055)";
                }}
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-[#faf7f0] text-xs">
                    Join WhatsApp Community
                  </span>
                  <span className="text-[10.5px] text-[#dcd5c7] truncate">
                    Click to enter official discussion hub
                  </span>
                </div>
                <span className="text-[#f7d58b] font-bold ml-2 flex-shrink-0 text-xs">
                  JOIN →
                </span>
              </a>
            </div>

            {/* Error */}
            {error && (
              <p className="text-[#ff9c8a] text-[11px] font-medium text-center leading-relaxed -mt-2">
                ⚠️ {error}
              </p>
            )}

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="submit-btn w-full flex items-center justify-center gap-3 font-black text-xs tracking-widest uppercase rounded-xl py-3.5 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              style={{
                background:
                  "linear-gradient(135deg, #fff4d6 0%, #f0c46c 55%, #d6962e 100%)",
                color: "#14110e",
                border: "1px solid rgba(255, 244, 214, 0.85)",
                boxShadow:
                  "0 8px 24px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.75)",
              }}
            >
              {saving ? (
                <>
                  <div
                    style={{
                      width: 15,
                      height: 15,
                      border: "2px solid rgba(20, 17, 14, 0.25)",
                      borderTopColor: "#14110e",
                      borderRadius: "50%",
                      animation: "spin 0.8s linear infinite",
                    }}
                  />
                  Saving...
                </>
              ) : (
                "Continue to Quiz →"
              )}
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
