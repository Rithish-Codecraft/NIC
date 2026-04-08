"use client";

import { useState, useEffect } from "react";
import { Trophy, Medal, Star, X, Zap, Crown } from "lucide-react";

export default function LeaderboardModal({ isOpen, onCloseAction }: { isOpen: boolean, onCloseAction: () => void }) {
  const [leaders, setLeaders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetch("/api/v1/leaderboard")
        .then(res => res.json())
        .then(data => { if (data.success) setLeaders(data.leaderboard); })
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-2xl flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="glass-panel w-full max-w-2xl sm:rounded-[2.5rem] rounded-t-[2.5rem] overflow-hidden animate-in fade-in slide-in-from-bottom-8 sm:zoom-in-95 duration-300 relative" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>

        {/* Top gradient shimmer */}
        <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-b from-yellow-500/15 via-amber-500/5 to-transparent pointer-events-none"></div>
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-yellow-500/10 blur-[120px] rounded-full pointer-events-none"></div>

        {/* Header */}
        <div className="flex justify-between items-center p-5 sm:p-8 pb-4 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-2xl bg-yellow-500/20 border border-yellow-500/20 flex items-center justify-center">
                <Crown className="w-5 h-5 text-yellow-400" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Hall of Fame</h2>
            </div>
            <p className="text-white/40 text-xs font-medium ml-[52px]">Top performers this month</p>
          </div>
          <button onClick={onCloseAction} className="p-3.5 bg-white/5 hover:bg-white/10 rounded-full transition-all text-white/60 hover:text-white border border-white/5 min-h-[3rem] min-w-[3rem] flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="space-y-3 p-6 pt-2 max-h-[65dvh] overflow-y-auto relative z-10">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-10 h-10 rounded-full border-4 border-yellow-400 border-t-transparent animate-spin"></div>
            </div>
          ) : leaders.length === 0 ? (
            <div className="text-center py-16">
              <Trophy className="w-12 h-12 text-white/10 mx-auto mb-4" />
              <p className="text-white/30 font-medium">No scores recorded yet. Be the first!</p>
            </div>
          ) : (
            leaders.map((leader, idx) => {
              const isGold = idx === 0;
              const isSilver = idx === 1;
              const isBronze = idx === 2;

              let rowBg = "bg-white/5 border-white/[0.06]";
              let nameColor = "text-white";
              let ptsColor = "text-white/70";
              let icon = <Star className="w-4 h-4 text-white/20" />;
              let rankBg = "bg-white/10 text-white/40";

              if (isGold) {
                rowBg = "bg-gradient-to-r from-yellow-500/20 to-amber-600/10 border-yellow-500/30 shadow-[0_0_20px_rgba(234,179,8,0.15)]";
                nameColor = "text-yellow-300 font-black";
                ptsColor = "text-yellow-400 font-black";
                icon = <Medal className="w-5 h-5 text-yellow-400" />;
                rankBg = "bg-yellow-500/20 text-yellow-400 font-black";
              } else if (isSilver) {
                rowBg = "bg-gradient-to-r from-slate-300/10 to-slate-500/5 border-slate-300/20";
                nameColor = "text-slate-200 font-bold";
                ptsColor = "text-slate-300 font-bold";
                icon = <Medal className="w-5 h-5 text-slate-300" />;
                rankBg = "bg-slate-400/20 text-slate-300 font-bold";
              } else if (isBronze) {
                rowBg = "bg-gradient-to-r from-amber-700/10 to-orange-800/5 border-amber-700/20";
                nameColor = "text-amber-400 font-bold";
                ptsColor = "text-amber-500 font-bold";
                icon = <Medal className="w-5 h-5 text-amber-500" />;
                rankBg = "bg-amber-700/20 text-amber-500 font-bold";
              }

              return (
                <div key={leader.id} className={`flex items-center justify-between p-4 rounded-2xl border ${rowBg} transition-all hover:scale-[1.01] duration-200 cursor-default group`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm ${rankBg}`}>
                      {idx + 1}
                    </div>
                    <div>
                      <p className={`text-base leading-tight ${nameColor}`}>{leader.name}</p>
                      <p className="text-xs text-white/30 uppercase tracking-wider font-medium mt-0.5">{leader.role}</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-2 text-base ${ptsColor}`}>
                    <Zap className="w-4 h-4 opacity-70" />
                    {leader.points.toLocaleString()}
                    <span className="text-xs opacity-50 font-normal">PTS</span>
                    {icon}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
