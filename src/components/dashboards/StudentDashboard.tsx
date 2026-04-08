"use client";

import { useState, useEffect } from "react";
import { 
  Trophy, CheckCircle, Zap, X, Upload, Send, 
  Calendar, HardDrive, ExternalLink, Settings, Mail, Clock, Lock, Rocket
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUserStore } from "@/lib/store";
import ProfileManager from "./ProfileManager";

export default function StudentDashboard() {
  const { user, profile, setProfile } = useUserStore();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  // Real Data States
  const [tasks, setTasks] = useState<any[]>([]);
  const [userProgress, setUserProgress] = useState<any[]>([]);
  
  // Widgets
  const [events, setEvents] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [loadingWidgets, setLoadingWidgets] = useState(true);

  const fetchWidgets = async () => {
    try {
      const [calRes, driveRes] = await Promise.all([
        fetch("/api/v1/calendar"),
        fetch("/api/v1/drive")
      ]);
      if (calRes.ok) {
        const data = await calRes.json();
        setEvents(data.events || []);
      }
      if (driveRes.ok) {
        const data = await driveRes.json();
        setFiles(data.files || []);
      }
    } catch (err) {
      console.error("Widgets fetch error:", err);
    } finally {
      setLoadingWidgets(false);
    }
  };

  const fetchCoreData = async () => {
    try {
      const [taskRes, progressRes, profileRes] = await Promise.all([
        fetch("/api/v1/tasks"),
        fetch("/api/v1/progress/me"),
        fetch("/api/v1/users/me")
      ]);
      
      if (taskRes.ok) {
         const data = await taskRes.json();
         setTasks(data.tasks || []);
      }
      if (progressRes.ok) {
         const data = await progressRes.json();
         setUserProgress(data.progress || []);
      }
      if (profileRes.ok) {
         const data = await profileRes.json();
         if (data.success) setProfile(data.profile);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
  };

  const refreshAllData = () => {
    fetchCoreData();
    fetchWidgets();
  };

  useEffect(() => {
    refreshAllData();

    // Listen for refresh requests
    window.addEventListener('nic:refreshDashboard', refreshAllData);
    return () => window.removeEventListener('nic:refreshDashboard', refreshAllData);
  }, [setProfile]);

  const getTaskStatus = (tid: string) => {
     const prog = userProgress.find(p => p.taskId === tid);
     if (prog) return prog.status; 
     return "NOT_STARTED";
  };

  const openSubmitModal = (taskId: string) => {
     window.dispatchEvent(new CustomEvent('nic:openUpload', { 
        detail: { camera: false, taskId } 
     }));
  };

  return (
    <div className="flex flex-col gap-8 w-full animate-fade-in relative z-10">
      <ProfileManager isOpen={isProfileOpen} onCloseAction={() => setIsProfileOpen(false)} />
      
      {/* ── Hero Profile Card ── */}
      <div className="glass-panel rounded-[2.5rem] overflow-hidden relative border-white/[0.08] shadow-2xl">
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-primary/20 blur-[100px] rounded-full pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none"></div>

        <div className="relative z-10 p-6 md:p-10 flex flex-col gap-8">
          <div className="flex items-start gap-6">
            <div className="relative shrink-0">
              {(profile?.picture || user?.image) ? (
                <img src={profile?.picture || user?.image} alt="P" className="w-24 h-24 rounded-[30%] border-2 border-white/15 shadow-2xl object-cover transform rotate-3" />
              ) : (
                <div className="w-24 h-24 rounded-[30%] bg-primary/20 border-2 border-primary/30 shadow-2xl flex items-center justify-center text-4xl font-black text-primary transform rotate-3">
                  {(profile?.name || user?.name || "?").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full border-2 border-black"></div>
            </div>

            <div className="flex-1 min-w-0 pt-2">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tighter truncate">{profile?.name || user?.name || "Operative"}</h1>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Node: Live</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="text-[9px] font-black uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">{profile?.role || "Student"}</span>
                  {profile?.year && profile.year !== "-" && <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">{profile.year} Year</span>}
                </div>
              </div>
              <p className="text-white/40 text-sm font-medium mt-1 flex items-center gap-2"><Mail className="w-3 h-3" /> {profile?.email || user?.email}</p>
              <div className="flex items-center gap-3 mt-3">
                {profile?.department && profile.department !== "-" && <p className="text-[10px] font-black text-indigo-300 uppercase tracking-widest bg-indigo-500/10 px-2 py-1 rounded-md border border-indigo-500/20">Dept: {profile.department}</p>}
                {profile?.registerNo && profile.registerNo !== "-" && <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Reg: {profile.registerNo}</p>}
              </div>
            </div>

            <button onClick={() => setIsProfileOpen(true)} className="shrink-0 p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all text-white/50 border border-white/5"><Settings className="w-6 h-6" /></button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
             {[
               { label: "Knowledge Stacks", val: profile?.skills?.length || 0, color: "bg-primary" },
               { label: "Hackathons", val: profile?.hackathons?.length || 0, color: "bg-yellow-500" },
               { label: "Projects", val: profile?.projects?.length || 0, color: "bg-indigo-500" },
               { label: "Experiences", val: profile?.experiences?.length || 0, color: "bg-emerald-400" },
             ].map(s => (
               <div key={s.label} className="bg-white/5 border border-white/10 rounded-3xl p-5 flex flex-col items-center justify-center text-center group hover:bg-white/10 transition-all">
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-widest mb-1">{s.label}</p>
                  <p className="text-2xl font-black text-white">{s.val}</p>
                  <div className={`w-8 h-1 ${s.color} rounded-full mt-2 group-hover:w-16 transition-all`}></div>
               </div>
             ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Phone", value: profile?.phone, icon: "📞" },
              { label: "Focus", value: profile?.specializedDomain, icon: "🚀" },
              { label: "Portfolio", value: profile?.socialMedia, icon: "🔗", link: true },
              { label: "Domain Link", value: profile?.domain, icon: "🌐" },
            ].map(({ label, value, icon, link }) => (
              <div key={label} className="bg-black/20 border border-white/[0.1] rounded-2xl p-4 flex flex-col gap-1 hover:bg-black/40 transition-all">
                <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">{icon} {label}</p>
                {value && value !== "-" ? (
                  link ? <a href={value.startsWith("http") ? value : `https://${value}`} target="_blank" className="text-xs font-bold text-primary truncate hover:underline">{value}</a> : <p className="text-xs font-bold text-white truncate">{value}</p>
                ) : <button onClick={() => setIsProfileOpen(true)} className="text-xs font-bold text-white/20 hover:text-primary transition-colors text-left font-black">CONNECT NODE</button>}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 flex-wrap pt-4 border-t border-white/[0.06]">
            <div className="flex items-center gap-3 flex-1 min-w-[140px]">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><Zap className="w-5 h-5 text-primary" /></div>
              <div><p className="text-[9px] font-black text-white/30 uppercase tracking-widest">Points</p><p className="text-xl font-black text-white">{(profile?.totalPoints || 0).toLocaleString()}</p></div>
            </div>
            <div className="flex items-center gap-3 flex-1 min-w-[140px] border-l border-white/[0.06] pl-6 md:border-none md:pl-0">
               <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center"><Trophy className="w-5 h-5 text-yellow-500" /></div>
               <div><p className="text-[9px] font-black text-white/30 uppercase tracking-widest">Rank</p><p className="text-sm font-black text-yellow-500 uppercase">{(profile?.totalPoints || 0) >= 500 ? "GOLD" : (profile?.totalPoints || 0) >= 200 ? "SILVER" : "BRONZE"}</p></div>
            </div>
            <div className="flex-1 flex justify-end gap-5 text-[9px] font-black text-white/20 uppercase tracking-[0.2em] hidden md:flex">
               {profile?.lastLogin && profile.lastLogin !== "-" && <p>Last Sync: {new Date(profile.lastLogin).toLocaleTimeString()}</p>}
               {profile?.createdAt && profile.createdAt !== "-" && <p>Registry: {new Date(profile.createdAt).toLocaleDateString()}</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full mt-2">
        {/* Real Roadmap */}
        <div className="space-y-5 flex flex-col">
          <h2 className="text-lg sm:text-xl font-black ml-2 tracking-tighter text-white/90 uppercase flex items-center gap-2"><Rocket className="w-5 h-5 text-primary" /> Roadmap</h2>
          <Card className="glass-panel flex-1 rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col min-h-[300px] md:min-h-[450px]">
             <CardHeader className="bg-black/20 border-b border-white/[0.05] p-6 px-10"><CardTitle className="text-xs font-black text-primary uppercase tracking-widest">Strategic Learning Path</CardTitle></CardHeader>
             <CardContent className="p-5 sm:p-10 flex-1 overflow-y-auto scroller-hide">
               <ul className="space-y-8 relative before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-white/10">
                 {tasks.length === 0 && <p className="text-white/20 text-xs font-black px-4">Initializing neural sync...</p>}
                 {tasks.map((t, idx) => {
                    const status = getTaskStatus(t.id);
                    return (
                      <li key={t.id} className={`flex gap-6 relative z-10 transition-all duration-700 ${status === "NOT_STARTED" && idx > 0 && getTaskStatus(tasks[idx-1]?.id) === "NOT_STARTED" ? "opacity-20 blur-[1px]" : ""}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border-2 ${status === "COMPLETED" ? "bg-emerald-500 border-emerald-400" : status === "PENDING" ? "bg-primary border-primary animate-pulse shadow-[0_0_15px_rgba(var(--primary-rgb),0.5)]" : "bg-neutral-900 border-white/10"}`}>
                           {status === "COMPLETED" ? <CheckCircle className="w-3 h-3 text-white" /> : status === "PENDING" ? <Clock className="w-3 h-3 text-white" /> : <Lock className="w-2.5 h-2.5 text-white/20" />}
                        </div>
                        <div>
                          <p className={`font-black text-sm uppercase tracking-tight ${status === "COMPLETED" ? "text-emerald-400" : "text-white"}`}>{t.title}</p>
                          <p className="text-[10px] text-white/30 font-black uppercase tracking-widest mt-0.5">{t.points} PTS · {status.replace("_", " ")}</p>
                        </div>
                      </li>
                    );
                 })}
               </ul>
             </CardContent>
          </Card>
        </div>

        {/* Real Active Tasks */}
        <div className="space-y-5 flex flex-col">
          <h2 className="text-lg sm:text-xl font-black ml-2 tracking-tighter text-white/90 uppercase flex items-center gap-2"><Zap className="w-5 h-5 text-indigo-400" /> Required</h2>
          <Card className="glass-panel flex-1 rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden flex flex-col min-h-[300px] md:min-h-[450px]">
             <CardHeader className="bg-black/20 border-b border-white/[0.05] p-6 px-10"><CardTitle className="text-xs font-black text-white uppercase tracking-widest">Active Operations</CardTitle></CardHeader>
             <CardContent className="p-4 sm:p-8 flex-1 overflow-y-auto space-y-4 scroller-hide">
               {tasks.filter(t => getTaskStatus(t.id) === "NOT_STARTED").length === 0 && <div className="text-center py-24 opacity-30 font-black">CORE SECURED</div>}
               {tasks.filter(t => getTaskStatus(t.id) === "NOT_STARTED").slice(0, 3).map(t => (
                  <div key={t.id} className="p-5 md:p-8 rounded-[1.75rem] sm:rounded-[2.5rem] bg-white/[0.04] border border-white/5 hover:bg-indigo-500/[0.05] hover:border-indigo-500/20 transition-all group cursor-pointer" onClick={() => openSubmitModal(t.id)}>
                     <div className="flex justify-between items-start mb-4">
                        <h3 className="font-black text-white group-hover:text-indigo-300 transition-colors text-sm uppercase tracking-tight">{t.title}</h3>
                        <span className="text-[10px] font-black px-4 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">{t.points} PTS</span>
                     </div>
                     <p className="text-xs text-white/40 line-clamp-2 leading-relaxed mb-6 font-medium">{t.description}</p>
                     <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2">TRANSMIT PROOF <Send className="w-3 h-3" /></p>
                  </div>
               ))}
             </CardContent>
          </Card>
        </div>
      </div>
      
      {/* DRIVE & CALENDAR WIDGETS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
         <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold ml-2 flex items-center gap-2 uppercase tracking-tight text-white/90"><Calendar className="w-5 h-5 text-indigo-400" /> Calendar</h2>
             <Card className="glass-panel rounded-[2rem] overflow-hidden" style={{ minHeight: '200px', maxHeight: 'min(350px, 50vh)' }}>
                <CardContent className="p-6 overflow-y-auto scroller-hide" style={{ maxHeight: 'min(350px, 50vh)' }}>
                   {loadingWidgets ? <div className="py-10 flex items-center justify-center animate-pulse text-xs text-white/10">SYNCING...</div> : 
                  events.length === 0 ? <div className="h-full flex items-center justify-center text-xs text-white/20">NO EVENTS</div> :
                  <ul className="space-y-3">
                     {events.map(ev => (
                        <li key={ev.id} className="p-4 bg-white/5 rounded-2xl flex items-center justify-between group border border-white/5">
                           <div className="min-w-0 flex-1"><p className="text-xs font-bold text-white truncate">{ev.summary}</p><p className="text-[10px] text-white/30">{new Date(ev.start?.dateTime || ev.start?.date).toLocaleTimeString()}</p></div>
                           <a href={ev.htmlLink} target="_blank"><ExternalLink className="w-4 h-4 text-white/20 group-hover:text-indigo-400" /></a>
                        </li>
                     ))}
                  </ul>}
               </CardContent>
            </Card>
         </div>
         <div className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold ml-2 flex items-center gap-2 uppercase tracking-tight text-white/90"><HardDrive className="w-5 h-5 text-emerald-400" /> Cloud Storage</h2>
             <Card className="glass-panel rounded-[2rem] overflow-hidden" style={{ minHeight: '200px', maxHeight: 'min(350px, 50vh)' }}>
                <CardContent className="p-6 overflow-y-auto scroller-hide" style={{ maxHeight: 'min(350px, 50vh)' }}>
                    {loadingWidgets ? <div className="py-10 flex items-center justify-center animate-pulse text-xs text-white/10">INDEXING...</div> : 
                   files.length === 0 ? <div className="h-full flex items-center justify-center text-xs text-white/20">NO FILES</div> :
                   <ul className="space-y-3">
                      {files.map(file => (
                         <li key={file.id} className="p-4 bg-white/5 rounded-2xl flex items-center justify-between group border border-white/5">
                            <div className="flex items-center gap-3 overflow-hidden">
                               <img src={file.iconLink} className="w-4 h-4" />
                               <span className="text-xs font-bold text-white truncate">{file.name}</span>
                            </div>
                            <a href={file.webViewLink} target="_blank"><ExternalLink className="w-4 h-4 text-white/20 group-hover:text-emerald-400" /></a>
                         </li>
                      ))}
                   </ul>}
               </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}
