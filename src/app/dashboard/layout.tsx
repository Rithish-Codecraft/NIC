"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useUserStore } from "@/lib/store";
import { ShieldAlert, Plus, Camera } from "lucide-react";
import ChatBot from "@/components/dashboards/ChatBot";
import LeaderboardModal from "@/components/dashboards/Leaderboard";
import UploadModal from "@/components/dashboards/UploadModal";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const setProfile = useUserStore((state) => state.setProfile);
  const setAccessToken = useUserStore((state) => state.setAccessToken);
  const setUser = useUserStore((state) => state.setUser);
  
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    } else if (status === "authenticated" && session) {
      if ((session as any).accessToken) {
        setAccessToken((session as any).accessToken);
      }

      // Fetch absolute truth from Google Sheets DB
      fetch("/api/v1/users/me")
        .then(res => res.json())
        .then(data => {
          if (data.success && data.profile) {
            setUser({
              ...session.user,
              displayName: session.user?.name,
              photoURL: session.user?.image,
              uid: data.profile.user_id
            });
            setProfile(data.profile);
          }
        })
        .catch(err => console.error("DB Sync failed", err));
    }
  }, [status, session, router, setProfile, setUser, setAccessToken]);

  useEffect(() => {
    if (status !== "authenticated") return;

    const syncLocation = () => {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const coords = `${pos.coords.latitude},${pos.coords.longitude}`;
          
          // Silently push to Google Sheets without UI blocking
          fetch("/api/v1/users/me", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ geoCoords: coords })
          }).catch(console.error);
        }, () => {
          // Silently fail if user explicitly denies location permission
        });
      }
    };

    // Fire immediately upon dashboard load
    syncLocation();

    // Setup the 60 seconds tracking interval (60000ms)
    const intervalId = setInterval(syncLocation, 60000);
    
    return () => clearInterval(intervalId);
  }, [status]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-muted-foreground text-sm font-medium">Verifying Credentials...</p>
        </div>
      </div>
    );
  }

  if (status !== "authenticated") return null;

  return (
    <div className="flex flex-col min-h-[100dvh] relative selection:bg-primary/20 bg-transparent">
      
      {/* Dynamic Island Navigation Pill */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-500 hidden md:block">
        <nav className="flex items-center gap-6 px-4 py-2.5 bg-black/40 backdrop-blur-[40px] border border-white/[0.08] shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] rounded-[2rem]">
          <div className="font-black text-white text-[15px] pl-2 pr-6 border-r border-white/5 tracking-tight flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse"></div>
            NEXUS
          </div>
          
          <div className="flex items-center gap-2">
            <button className="text-sm font-semibold text-primary bg-primary/10 px-4 py-1.5 rounded-full transition-all hover:bg-primary/20">
              Overview
            </button>
            <button 
              onClick={() => setIsLeaderboardOpen(true)}
              className="text-sm font-medium text-white/50 px-4 py-1.5 rounded-full transition-all hover:text-white hover:bg-white/5"
            >
              Leaderboard
            </button>
          </div>

          <div className="flex items-center gap-3 pl-4 border-l border-white/5">
            <div className="px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-semibold text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 shadow-inner">
              <ShieldAlert className="w-3.5 h-3.5" />
              Dev Bypass
            </div>
            
            <button 
              onClick={() => signOut({ callbackUrl: '/' })}
              className="text-xs font-semibold px-4 py-1.5 text-white/50 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors"
            >
              Logout
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Top Bar */}
      <div className="md:hidden p-4 flex justify-between items-center border-b border-white/[0.05] bg-black/40 backdrop-blur-3xl sticky top-0 z-40">
        <h2 className="font-black text-lg text-white">NEXUS</h2>
        <button onClick={() => signOut({ callbackUrl: '/' })} className="text-red-500 text-sm font-bold">Exit</button>
      </div>

      {/* Main Content Area - Flux Reflow layout for 21:9 bounds */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex flex-col pt-6 md:pt-28 pb-32 px-4 md:px-8 pb-[max(8rem,env(safe-area-inset-bottom))]">
        {children}
      </main>

      <LeaderboardModal isOpen={isLeaderboardOpen} onClose={() => setIsLeaderboardOpen(false)} />
      <UploadModal />
      <ChatBot />

      {/* ── Fixed Bottom Action Bar ── */}
      <div
        className="fixed bottom-0 left-0 right-0 z-[9999] flex justify-center pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        style={{ pointerEvents: 'none' }}
      >
        <div
          className="flex items-center bg-black/80 backdrop-blur-[40px] border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.4),0_0_1px_1px_rgba(255,255,255,0.05),0_0_20px_rgba(var(--primary-rgb),0.1)] rounded-full p-1.5 gap-0.5"
          style={{ 
            pointerEvents: 'all', 
            animation: 'slideUpIsland 0.8s cubic-bezier(0.16,1,0.3,1) both',
          }}
        >
          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent('nic:openUpload', { detail: { camera: false } }));
            }}
            className="flex items-center gap-2.5 pl-3 pr-5 py-3 rounded-full hover:bg-white/10 active:scale-95 transition-all duration-300 text-white group"
          >
            <div className="w-9 h-9 bg-primary/10 group-hover:bg-primary/20 border border-primary/20 rounded-full flex items-center justify-center transition-all shrink-0">
              <Plus className="w-5 h-5 text-primary" />
            </div>
            <span className="font-black text-[13px] tracking-tight uppercase whitespace-nowrap opacity-80 group-hover:opacity-100">Upload File</span>
          </button>

          <div className="w-px h-8 bg-white/10 mx-1 shrink-0"></div>

          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent('nic:openUpload', { detail: { camera: true } }));
            }}
            className="flex items-center gap-2.5 pl-3 pr-5 py-3 rounded-full hover:bg-white/10 active:scale-95 transition-all duration-300 text-white group"
          >
            <div className="w-9 h-9 bg-emerald-500/10 group-hover:bg-emerald-500/20 border border-emerald-500/20 rounded-full flex items-center justify-center transition-all shrink-0">
              <Camera className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="font-black text-[13px] tracking-tight uppercase whitespace-nowrap opacity-80 group-hover:opacity-100">Snap Picture</span>
          </button>
        </div>
      </div>
    </div>
  );
}
