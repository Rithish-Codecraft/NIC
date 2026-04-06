"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { Command, ArrowRight, Activity, Zap, Shield, Brain, Globe } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { status } = useSession();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") router.push("/dashboard");
  }, [status, router]);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch (err: any) {
      setError(err.message || "Failed to authenticate.");
      setIsLoggingIn(false);
    }
  };

  const features = [
    { icon: Brain, label: "AI-Powered", desc: "Smart evaluations" },
    { icon: Shield, label: "Secured", desc: "Google OAuth" },
    { icon: Globe, label: "Live Data", desc: "Real-time sync" },
  ];

  return (
    <main className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 relative overflow-hidden">

      {/* Center card */}
      <div className="glass-panel w-full max-w-sm sm:max-w-md rounded-[2.5rem] p-8 sm:p-10 relative z-10 animate-fade-in flex flex-col items-center gap-8 overflow-hidden">
        
        {/* Top glow inside card */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-48 bg-primary/20 blur-[80px] rounded-full pointer-events-none"></div>

        {/* Logo */}
        <div className="relative z-10 flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 rounded-[1.75rem] bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shadow-[0_0_40px_rgba(59,130,246,0.4)] border border-white/10">
            <Command className="w-10 h-10 text-white" />
          </div>
          <div>
            <div className="text-[10px] font-black text-primary tracking-[0.3em] uppercase mb-2">NIC Nexus</div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              Innovation<br/>Center OS
            </h1>
            <p className="text-white/40 text-sm font-medium mt-3 max-w-xs leading-relaxed">
              The next-generation platform for tracking, evaluating, and accelerating innovation.
            </p>
          </div>
        </div>

        {/* Feature badges */}
        <div className="flex items-center gap-3 w-full justify-center relative z-10">
          {features.map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex flex-col items-center gap-1.5 flex-1 glass-pill rounded-2xl p-3">
              <Icon className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-black text-white tracking-wide">{label}</span>
              <span className="text-[9px] text-white/30 font-medium">{desc}</span>
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="w-full bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl p-4 text-sm text-center font-medium relative z-10">
            {error}
          </div>
        )}

        {/* CTA Button */}
        <div className="w-full relative z-10 space-y-3">
          <button
            className="w-full h-14 text-sm font-black flex items-center justify-center gap-3 bg-white text-black hover:bg-white/90 active:scale-95 rounded-2xl transition-all duration-200 shadow-[0_0_30px_rgba(255,255,255,0.1)] disabled:opacity-60"
            onClick={handleGoogleLogin}
            disabled={isLoggingIn || status === "loading"}
          >
            {isLoggingIn ? (
              <>
                <Activity className="w-5 h-5 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Sign in with Google Workspace
                <ArrowRight className="w-4 h-4 opacity-50" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-white/20 font-medium leading-relaxed px-2">
            Secure access managed by Google Cloud &amp; NextAuth.<br/>
            <a href="/privacy" className="text-primary/60 hover:text-primary">Privacy Policy</a>
          </p>
        </div>
      </div>

      {/* Bottom badge */}
      <div className="relative z-10 mt-8 flex items-center gap-2 glass-pill px-4 py-2 rounded-full">
        <Zap className="w-3 h-3 text-primary" />
        <span className="text-[10px] font-black text-white/50 tracking-widest uppercase">Powered by NIC Innovation Lab</span>
      </div>
    </main>
  );
}
