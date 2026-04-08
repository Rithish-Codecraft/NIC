"use client";

import { useState, useEffect } from "react";
import { Users, LayoutDashboard, Settings, Activity, Clock, Globe } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUserStore } from "@/lib/store";

export default function AdminDashboard() {
  const { user } = useUserStore();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = () => {
    fetch("/api/v1/admin/stats")
      .then(res => res.json())
      .then(data => { if (data.success) setStats(data.stats); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStats();
    window.addEventListener('nic:refreshDashboard', fetchStats);
    return () => window.removeEventListener('nic:refreshDashboard', fetchStats);
  }, []);
  
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto animate-fade-in relative z-10">
      <div className="flex items-center gap-4 mb-8">
        {user?.image ? (
          <img src={user.image} alt="Admin" className="w-16 h-16 rounded-2xl border-2 border-white/10 shadow-lg object-cover" />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-primary/20 border-2 border-primary/30 flex items-center justify-center font-black text-2xl text-primary">
            {(user?.name || "A").charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight uppercase">System Command</h1>
          <p className="text-white/40 text-sm font-medium mt-1">Hello, {user?.name || "Administrator"}. Viewing global analytics.</p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="glass-panel border-white/5 rounded-[2.5rem] shadow-2xl overflow-hidden relative group">
           <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/10 blur-3xl rounded-full group-hover:bg-primary/20 transition-all"></div>
          <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
            <CardTitle className="text-xs font-black text-white/40 uppercase tracking-[0.2em]">Total Operatives</CardTitle>
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-4xl font-black text-white tracking-tighter">{loading ? "..." : (stats?.totalUsers || 0).toLocaleString()}</div>
            <p className="text-[10px] text-primary font-black mt-2 tracking-widest uppercase">Verified Nexus Users</p>
          </CardContent>
        </Card>
        
        <Card className="glass-panel border-white/5 rounded-[2.5rem] shadow-2xl overflow-hidden relative group">
           <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full group-hover:bg-indigo-500/20 transition-all"></div>
          <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
            <CardTitle className="text-xs font-black text-white/40 uppercase tracking-[0.2em]">Active Domains</CardTitle>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
               <Globe className="w-5 h-5 text-indigo-400" />
            </div>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-4xl font-black text-white tracking-tighter">{loading ? "..." : (stats?.activeDomains || 0)}</div>
            <div className="flex flex-wrap gap-1 mt-2">
               {(stats?.uniqueDomains || []).slice(0, 3).map((d: string) => (
                  <span key={d} className="text-[8px] font-black bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-1.5 py-0.5 rounded-full">@{d}</span>
               ))}
               {(stats?.uniqueDomains?.length || 0) > 3 && <span className="text-[8px] font-black text-white/20">+{stats.uniqueDomains.length - 3} more</span>}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel border border-emerald-500/20 rounded-[2.5rem] shadow-2xl overflow-hidden relative group">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/20 blur-3xl rounded-full group-hover:bg-emerald-500/30 transition-all"></div>
          <CardHeader className="flex flex-row items-center justify-between pb-4 relative z-10">
            <CardTitle className="text-xs font-black text-emerald-400 uppercase tracking-[0.2em]">System Pulse</CardTitle>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
          </CardHeader>
          <CardContent className="relative z-10">
            <div className="text-2xl font-black text-white leading-tight uppercase tracking-tight">All Channels Nominal</div>
            <p className="text-[10px] text-emerald-400/60 font-black mt-2 tracking-widest uppercase">Sheets DB Connected</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
         {/* Audit Log */}
         <div className="space-y-4">
            <h2 className="text-base sm:text-xl font-bold ml-2 tracking-tight text-white/90 uppercase flex items-center gap-2">
               <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-primary" /> Recent Activity
            </h2>
            <div className="glass-panel rounded-[2rem] overflow-hidden">
               <div className="p-4 space-y-2 max-h-[400px] overflow-y-auto">
                  {loading ? (
                     <div className="text-center py-10 opacity-30 font-black">SCANNING ANALYTICS...</div>
                  ) : (stats?.recentAudits || []).length === 0 ? (
                     <div className="text-center py-10 opacity-30 font-black">NO ACTIVITY LOGGED</div>
                  ) : (stats.recentAudits.map((a: any) => (
                     <div key={a.id} className="flex items-center justify-between p-3 bg-white/[0.03] border border-white/[0.05] rounded-2xl group hover:bg-white/[0.06] transition-all">
                        <div className="flex gap-4 items-center">
                           <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary-rgb),0.5)]"></div>
                           <div>
                              <p className="text-xs font-bold text-white group-hover:text-primary transition-colors">{a.action}</p>
                              <p className="text-[10px] text-white/40 uppercase font-black tracking-widest">{a.table} · {a.id}</p>
                           </div>
                        </div>
                        <p className="text-[10px] text-white/20 font-black">{new Date(a.timestamp).toLocaleTimeString()}</p>
                     </div>
                  )))}
               </div>
            </div>
         </div>

         {/* Quick Actions */}
         <div className="space-y-4">
            <h2 className="text-base sm:text-xl font-bold ml-2 tracking-tight text-white/90 uppercase flex items-center gap-2">
               <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" /> Utility Panel
            </h2>
            <div className="grid grid-cols-2 gap-4">
               {[
                  { label: "User Management", desc: "View & Edit Profiles", icon: Users },
                  { label: "Domain Config", desc: "Manage Nexus Nodes", icon: LayoutDashboard },
                  { label: "System Logs", desc: "Raw Packet Analysis", icon: Activity },
                  { label: "Global Settings", desc: "Nexus Core Overrides", icon: Settings }
               ].map((item) => (
                  <button key={item.label} className="glass-panel p-4 md:p-6 rounded-[1.5rem] sm:rounded-[2rem] text-left hover:border-primary/40 hover:bg-white/[0.04] transition-all group min-h-[5rem]">
                     <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.1] flex items-center justify-center mb-4 group-hover:border-primary/20 group-hover:bg-primary/10 transition-all">
                        <item.icon className="w-5 h-5 text-white/40 group-hover:text-primary transition-all" />
                     </div>
                     <p className="text-xs font-bold text-white group-hover:text-primary transition-colors">{item.label}</p>
                     <p className="text-[10px] text-white/30 font-medium mt-1">{item.desc}</p>
                  </button>
               ))}
            </div>
         </div>
      </div>
    </div>
  );
}
