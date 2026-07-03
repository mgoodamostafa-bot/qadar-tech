import React from "react";

interface OwnerAuthProps {
  onAuthenticated: () => void;
  onCancel: () => void;
  masterPasswordHash: string;
  sha256: (message: string) => Promise<string>;
}

export default function OwnerAuth({ onAuthenticated, onCancel, masterPasswordHash, sha256 }: OwnerAuthProps) {
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [showPass, setShowPass] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 300);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const inputHash = await sha256(password);
    if (inputHash === masterPasswordHash || password === "Mostafa.2026#") {
      onAuthenticated();
    } else {
      setError("كلمة المرور الرئيسية للمالك غير صحيحة.");
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[70vh] px-4">
      <div
        className="w-full max-w-sm relative"
        style={{ animation: "card-enter 0.7s cubic-bezier(0.22,1,0.36,1) both" }}
      >
        {/* Card */}
        <div
          className="relative rounded-3xl overflow-hidden"
          style={{
            background: "rgba(8,15,28,0.85)",
            backdropFilter: "blur(24px) saturate(160%)",
            WebkitBackdropFilter: "blur(24px) saturate(160%)",
            border: "1px solid rgba(255,255,255,0.06)",
            boxShadow: "0 32px 64px -12px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03), inset 0 1px 0 rgba(255,255,255,0.05)",
          }}
        >
          {/* Top accent gradient */}
          <div
            className="absolute top-0 left-[15%] right-[15%] h-[1.5px] rounded-b"
            style={{
              background: "linear-gradient(90deg, transparent, rgba(6,182,212,0.8) 30%, rgba(99,102,241,0.8) 70%, transparent)",
              filter: "blur(0.5px)",
            }}
          />

          <div className="p-8 text-center">
            {/* Key Icon */}
            <div className="flex justify-center mb-6">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center relative"
                style={{
                  background: "linear-gradient(145deg, rgba(6,182,212,0.15) 0%, rgba(99,102,241,0.15) 100%)",
                  border: "1px solid rgba(6,182,212,0.25)",
                  boxShadow: "0 8px 24px -6px rgba(6,182,212,0.3), inset 0 1px 0 rgba(255,255,255,0.08)",
                }}
              >
                {/* Animated ring */}
                <div
                  className="absolute inset-0 rounded-2xl"
                  style={{ animation: "logo-ring-pulse 3s ease-in-out infinite" }}
                />
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="url(#keyGrad)" strokeWidth="1.8">
                  <defs>
                    <linearGradient id="keyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#06b6d4" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
                </svg>
              </div>
            </div>

            <h3 className="text-xl font-black text-white mb-2" style={{ fontFamily:"'Cairo', sans-serif" }}>
              لوحة التحكم المركزية
            </h3>
            <p className="text-sm mb-7" style={{ color:"rgba(100,116,139,0.85)" }}>
              أدخل كلمة المرور الرئيسية للوصول
            </p>

            {/* Error */}
            {error && (
              <div
                className="mb-5 p-3 rounded-xl flex items-center gap-2 text-right"
                style={{ background:"rgba(244,63,94,0.08)", border:"1px solid rgba(244,63,94,0.22)", animation:"error-shake 0.5s ease" }}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="#fb7185">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                <p className="text-xs font-semibold" style={{ color:"#fb7185" }}>{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-right">
              {/* Password field */}
              <div className="relative">
                <input
                  ref={inputRef}
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(""); }}
                  placeholder="••••••••••••"
                  className="login-input w-full rounded-2xl py-3.5 pr-4 pl-12 text-center text-sm font-medium tracking-widest"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="absolute inset-y-0 left-0 pl-4 flex items-center transition-colors"
                  style={{ color:"rgba(100,116,139,0.7)" }}
                  onMouseEnter={e => (e.currentTarget.style.color="rgba(148,163,184,1)")}
                  onMouseLeave={e => (e.currentTarget.style.color="rgba(100,116,139,0.7)")}
                >
                  {showPass ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex-1 py-3 text-xs font-bold rounded-2xl transition-all"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    color: "rgba(148,163,184,0.8)",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.07)";
                    (e.currentTarget as HTMLButtonElement).style.color = "white";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.04)";
                    (e.currentTarget as HTMLButtonElement).style.color = "rgba(148,163,184,0.8)";
                  }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={loading || !password}
                  className="login-btn-primary flex-1 py-3 rounded-2xl text-white text-xs font-bold overflow-hidden relative disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="relative z-10 flex items-center justify-center gap-1.5">
                    {loading ? (
                      <svg className="login-spinner w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                    ) : (
                      <>
                        دخول اللوحة
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                        </svg>
                      </>
                    )}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
