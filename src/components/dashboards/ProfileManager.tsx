"use client";

import { useState } from "react";
import { 
  User, MapPin, Phone, Link2, Save, X, Fingerprint, 
  BookOpen, Briefcase, Trophy, Rocket, ChevronRight,
  Plus, Trash2, Upload, ExternalLink, Calendar, Mail
} from "lucide-react";
import { useUserStore } from "@/lib/store";

type Tab = "persona" | "academic" | "portfolio" | "achievements";

export default function ProfileManager({ isOpen, onCloseAction }: { isOpen: boolean, onCloseAction: () => void }) {
  const { profile, setProfile } = useUserStore();
  const [activeTab, setActiveTab] = useState<Tab>("persona");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // --- FORM STATE ---
  // Persona
  const [phone, setPhone] = useState(profile?.phone || "");
  const [social, setSocial] = useState(profile?.socialMedia || "");
  const [address, setAddress] = useState(profile?.address || "");
  const [gender, setGender] = useState(profile?.gender || "");
  const [dob, setDob] = useState(profile?.dob || "");
  
  // Academic
  const [dept, setDept] = useState(profile?.department || "");
  const [year, setYear] = useState(profile?.year || "");
  const [regNo, setRegNo] = useState(profile?.registerNo || "");
  const [specialDomain, setSpecialDomain] = useState(profile?.specializedDomain || "");
  
  // Portfolio (JSON Lists)
  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillInput, setSkillInput] = useState("");
  const [experiences, setExperiences] = useState<any[]>(profile?.experiences || []);
  
  // Achievements
  const [extraCurricular, setExtraCurricular] = useState<string[]>(profile?.extraCurricular || []);
  const [hackathons, setHackathons] = useState<any[]>(profile?.hackathons || []);
  const [projects, setProjects] = useState<any[]>(profile?.projects || []);

  const [uploading, setUploading] = useState<string | null>(null);

  // --- HELPERS ---
  const handleUploadProof = async (file: File, type: 'hackathon' | 'project', index: number) => {
    setUploading(`${type}-${index}`);
    try {
      const formData = new FormData();
      formData.append("file", file);
      
      const res = await fetch("/api/v1/drive", { method: "POST", body: formData });
      const data = await res.json();
      
      if (data.webViewLink) {
        if (type === 'hackathon') {
          const newH = [...hackathons];
          newH[index].certUrl = data.webViewLink;
          newH[index].fileId = data.id;
          setHackathons(newH);
        } else {
          const newP = [...projects];
          newP[index].proofUrl = data.webViewLink;
          newP[index].fileId = data.id;
          setProjects(newP);
        }
      }
    } catch (e) {
      console.error("Upload failed", e);
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    let coords = profile?.geoCoords || "";

    if ("geolocation" in navigator) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
        });
        coords = `${pos.coords.latitude},${pos.coords.longitude}`;
      } catch (e) { console.warn("Location check bypassed."); }
    }

    try {
      const payload = { 
        phone, socialMedia: social, address, geoCoords: coords,
        gender, dob, department: dept, year, registerNo: regNo, specializedDomain: specialDomain,
        skills, experiences, extraCurricular, hackathons, projects
      };
      
      const res = await fetch("/api/v1/users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        setProfile({ ...profile, ...payload });
        setSaved(true);
        setTimeout(() => { setSaved(false); onCloseAction(); }, 1500);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-3xl flex items-center justify-center p-0 sm:p-4 animate-in fade-in duration-500">
      <div className="glass-panel w-full max-w-4xl h-full sm:h-[90dvh] flex flex-col sm:rounded-[3rem] overflow-hidden relative border-white/10 shadow-2xl">
        
        {/* Glow */}
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-primary/20 blur-[150px] rounded-full pointer-events-none"></div>

        {/* HEADER */}
        <div className="p-5 sm:p-8 pb-4 sm:pb-6 flex justify-between items-start border-b border-white/[0.06] relative z-10 shrink-0">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-widest uppercase flex items-center gap-3">
              <Fingerprint className="w-8 h-8 text-primary" /> Nexus Portfolio
            </h2>
            <p className="text-white/40 text-sm mt-1 font-medium italic">Identity & Achievement Registry v2.0</p>
          </div>
          <button onClick={onCloseAction} className="p-3 bg-white/5 hover:bg-white/10 rounded-full transition-all text-white/50 border border-white/5">
             <X className="w-6 h-6" />
          </button>
        </div>

        {/* TABS */}
        <div className="flex bg-black/40 p-2 shrink-0 border-b border-white/[0.06] overflow-x-auto no-scrollbar gap-1">
          {[
            { id: "persona", label: "Persona", icon: User },
            { id: "academic", label: "Academic", icon: BookOpen },
            { id: "portfolio", label: "Portfolio", icon: Briefcase },
            { id: "achievements", label: "Nexus Hall", icon: Trophy },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as Tab)}
              className={`flex items-center gap-2 py-4 px-6 rounded-2xl text-xs font-black uppercase tracking-widest transition-all shrink-0 min-h-[3rem] ${activeTab === t.id ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-white/40 hover:text-white/70 hover:bg-white/5"}`}
            >
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>

        {/* CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 relative z-10 custom-scrollbar">
          {/* PERSONA TAB */}
          {activeTab === "persona" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputGroup label="Official Name" disabled value={profile?.name} icon={User} />
                <InputGroup label="Nexus Email" disabled value={profile?.email} icon={Mail} />
                <InputGroup label="Secure Phone" value={phone} setter={setPhone} icon={Phone} placeholder="+91 00000 00000" />
                <InputGroup label="DOB" type="date" value={dob} setter={setDob} icon={Calendar} />
                <div>
                   <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2 block">Gender Identification</label>
                   <select 
                      value={gender} 
                      onChange={e => setGender(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 px-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary transition-all appearance-none cursor-pointer"
                   >
                     <option value="" className="bg-neutral-900">Select Gender</option>
                     {["Male", "Female", "Non-Binary", "Other", "Prefer Not To Say"].map(g => (
                       <option key={g} value={g} className="bg-neutral-900">{g}</option>
                     ))}
                   </select>
                </div>
                <InputGroup label="Social Portfolio" value={social} setter={setSocial} icon={Link2} placeholder="GitHub / LinkedIn URL" />
              </div>
              <div className="col-span-full">
                <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2 block">Residency / City</label>
                <div className="relative">
                   <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                   <textarea 
                      value={address} 
                      onChange={e => setAddress(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary transition-all min-h-[80px]"
                      placeholder="e.g. Chennai, Tamil Nadu, India"
                   />
                </div>
              </div>
            </div>
          )}

          {/* ACADEMIC TAB */}
          {activeTab === "academic" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputGroup label="Nexus Register Number" value={regNo} setter={setRegNo} icon={Fingerprint} placeholder="ID-000000" />
                  <div>
                    <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2 block">Academic Department</label>
                    <select 
                        value={dept} 
                        onChange={e => setDept(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 px-4 text-sm text-white focus:outline-none font-bold appearance-none cursor-pointer"
                    >
                      <option value="" className="bg-neutral-900">Select Dept</option>
                      {["CSE", "ECE", "EEE", "MECH", "CIVIL", "IT", "BIO-TECH", "RA", "AIML", "CYBER"].map(d => (
                        <option key={d} value={d} className="bg-neutral-900">{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2 block">Current Year</label>
                    <div className="grid grid-cols-4 gap-2">
                       {["1st", "2nd", "3rd", "4th"].map(y => (
                          <button key={y} onClick={() => setYear(y)} className={`py-3 rounded-2xl text-xs font-black transition-all border ${year === y ? "bg-primary border-primary text-white" : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10"}`}>
                             {y}
                          </button>
                       ))}
                    </div>
                  </div>
                  <InputGroup label="Specialized Domain (Core Concentration)" value={specialDomain} setter={setSpecialDomain} icon={Rocket} placeholder="e.g. Fullstack, AI, VLSI" />
               </div>
               <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-[2rem] flex gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                     <MapPin className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                     <p className="text-sm font-black text-white uppercase tracking-widest">Campus Geospatial Sync</p>
                     <p className="text-xs text-white/40 mt-1">Your registered domain node: <span className="text-emerald-400 font-bold">{profile?.domain}</span>. Geolocation is synced automatically on save.</p>
                  </div>
               </div>
            </div>
          )}

          {/* PORTFOLIO TAB */}
          {activeTab === "portfolio" && (
            <div className="space-y-10 animate-in fade-in slide-in-from-right-4 duration-300">
               {/* SKILLS */}
               <div>
                  <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3 block">Neural Core Skills</label>
                  <div className="flex flex-wrap gap-2 mb-4 bg-white/[0.03] p-4 rounded-[2rem] border border-white/5 min-h-[60px]">
                     {skills.length === 0 && <span className="text-xs text-white/20 font-medium p-2">Add your primary stacks below...</span>}
                     {skills.map(s => (
                        <span key={s} className="px-4 py-2 bg-primary/20 border border-primary/30 rounded-xl text-xs font-bold text-white flex items-center gap-2 group animate-in zoom-in-95">
                           {s}
                           <button onClick={() => setSkills(skills.filter(x => x !== s))} className="hover:text-red-400 transition-colors">
                              <X className="w-3 h-3" />
                           </button>
                        </span>
                     ))}
                  </div>
                  <div className="relative">
                     <input 
                        type="text" 
                        value={skillInput}
                        onChange={e => setSkillInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && skillInput) {
                            if (!skills.includes(skillInput)) setSkills([...skills, skillInput]);
                            setSkillInput("");
                          }
                        }}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 px-6 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder="Type skill (e.g. Next.js) and press Enter"
                     />
                     <Plus className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                  </div>
               </div>

               {/* EXPERIENCES */}
               <div>
                  <div className="flex justify-between items-center mb-4">
                     <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Professional Timeline</label>
                     <button onClick={() => setExperiences([...experiences, { title: "", company: "", duration: "" }])} className="text-[10px] font-black text-primary uppercase flex items-center gap-1 hover:underline">
                        <Plus className="w-3 h-3" /> Add Experience
                     </button>
                  </div>
                  <div className="space-y-4">
                     {experiences.map((exp, i) => (
                        <div key={i} className="bg-white/5 border border-white/10 rounded-[2rem] p-6 relative group animate-in slide-in-from-bottom-2">
                           <button onClick={() => setExperiences(experiences.filter((_, idx) => idx !== i))} className="absolute top-4 right-4 p-2 text-white/20 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100">
                             <Trash2 className="w-4 h-4" />
                           </button>
                           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <input placeholder="Job Title" value={exp.title} onChange={e => {
                                 const nx = [...experiences]; nx[i].title = e.target.value; setExperiences(nx);
                              }} className="bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs text-white" />
                              <input placeholder="Organization" value={exp.company} onChange={e => {
                                 const nx = [...experiences]; nx[i].company = e.target.value; setExperiences(nx);
                              }} className="bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs text-white" />
                              <input placeholder="Duration (e.g. 6 Months)" value={exp.duration} onChange={e => {
                                 const nx = [...experiences]; nx[i].duration = e.target.value; setExperiences(nx);
                              }} className="bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs text-white" />
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
          )}

          {/* ACHIEVEMENTS TAB */}
          {activeTab === "achievements" && (
            <div className="space-y-12 animate-in fade-in slide-in-from-right-4 duration-300">
               {/* HACKATHONS */}
               <section>
                  <div className="flex justify-between items-center mb-6">
                     <div>
                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Nexus Hackathons</h3>
                        <p className="text-[10px] text-white/30 font-bold">Showcase your competitive triumphs</p>
                     </div>
                     <button onClick={() => setHackathons([...hackathons, { name: "", status: "Participated", location: "", certUrl: "" }])} className="p-3 bg-primary/20 text-primary rounded-xl border border-primary/30 hover:bg-primary/30 transition-all">
                        <Trophy className="w-5 h-5" />
                     </button>
                  </div>
                  <div className="grid grid-cols-1 gap-6">
                     {hackathons.map((h, i) => (
                        <div key={i} className="glass-panel border-white/10 rounded-[2.5rem] p-6 relative group">
                           <button onClick={() => setHackathons(hackathons.filter((_, idx) => idx !== i))} className="absolute top-4 right-4 p-2 text-white/20 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100">
                             <Trash2 className="w-4 h-4" />
                           </button>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="space-y-4">
                                 <input placeholder="Hackathon Name" value={h.name} onChange={e => {
                                    const nx = [...hackathons]; nx[i].name = e.target.value; setHackathons(nx);
                                 }} className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white" />
                                 <div className="flex gap-2">
                                    {["Participated", "Winner"].map(s => (
                                       <button key={s} onClick={() => {
                                          const nx = [...hackathons]; nx[i].status = s; setHackathons(nx);
                                       }} className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all ${h.status === s ? "bg-emerald-500 border-emerald-500 text-white" : "bg-white/5 border-white/5 text-white/40"}`}>
                                          {s === "Winner" && "🏆 "}{s}
                                       </button>
                                    ))}
                                 </div>
                              </div>
                              <div className="space-y-4">
                                 <input placeholder="Location / Event Link" value={h.location} onChange={e => {
                                    const nx = [...hackathons]; nx[i].location = e.target.value; setHackathons(nx);
                                 }} className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white" />
                                 <div className="flex gap-4">
                                    <label className="flex-1">
                                       <div className={`w-full py-4 rounded-2xl border-2 border-dashed flex items-center justify-center gap-2 cursor-pointer transition-all ${h.certUrl ? "border-emerald-500/50 bg-emerald-500/5 text-emerald-400" : "border-white/10 hover:border-primary/50 text-white/30 hover:text-white"}`}>
                                          {uploading === `hackathon-${i}` ? (
                                             <div className="w-4 h-4 border-2 border-primary border-t-transparent animate-spin rounded-full"></div>
                                          ) : (
                                             <><Upload className="w-4 h-4" /> {h.certUrl ? "Cert Synced" : "Upload Certificate"}</>
                                          )}
                                       </div>
                                       <input type="file" className="hidden" onChange={e => e.target.files && handleUploadProof(e.target.files[0], 'hackathon', i)} />
                                    </label>
                                    {h.certUrl && (
                                       <a href={h.certUrl} target="_blank" className="p-4 bg-white/5 border border-white/10 rounded-2xl text-white/40 hover:text-white transition-all">
                                          <ExternalLink className="w-4 h-4" />
                                       </a>
                                    )}
                                 </div>
                              </div>
                           </div>
                        </div>
                     ))}
                  </div>
               </section>

               {/* PROJECTS */}
               <section>
                  <div className="flex justify-between items-center mb-6">
                     <div>
                        <h3 className="text-sm font-black text-white uppercase tracking-widest">Active Deployments</h3>
                        <p className="text-[10px] text-white/30 font-bold">Research & Software Artifacts</p>
                     </div>
                     <button onClick={() => setProjects([...projects, { title: "", description: "", proofUrl: "" }])} className="p-3 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30 hover:bg-indigo-500/30 transition-all">
                        <Rocket className="w-5 h-5" />
                     </button>
                  </div>
                  <div className="grid grid-cols-1 gap-6">
                     {projects.map((p, i) => (
                        <div key={i} className="bg-white/[0.04] border border-white/10 rounded-[2.5rem] p-8 relative group">
                           <button onClick={() => setProjects(projects.filter((_, idx) => idx !== i))} className="absolute top-4 right-4 p-2 text-white/20 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                             <Trash2 className="w-4 h-4" />
                           </button>
                           <div className="space-y-5">
                              <input placeholder="Project Title" value={p.title} onChange={e => {
                                 const nx = [...projects]; nx[i].title = e.target.value; setProjects(nx);
                              }} className="w-full bg-transparent border-b border-white/10 pb-2 text-lg font-black text-white focus:border-primary focus:outline-none transition-all" />
                              <textarea placeholder="Tell us about the innovation..." value={p.description} onChange={e => {
                                 const nx = [...projects]; nx[i].description = e.target.value; setProjects(nx);
                              }} className="w-full bg-black/20 border border-white/5 rounded-2xl p-4 text-xs text-white/70 min-h-[80px]" />
                              <div className="flex items-center gap-6">
                                 <label className="flex-1">
                                    <div className={`px-6 py-4 rounded-2xl border border-dashed flex items-center gap-3 cursor-pointer transition-all ${p.proofUrl ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-300" : "bg-white/5 border-white/10 text-white/30"}`}>
                                       {uploading === `project-${i}` ? <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent animate-spin rounded-full"></div> : <><Upload className="w-4 h-4" /> {p.proofUrl ? "Deployment Proof Synced" : "Attach Artifact / Proof"}</>}
                                    </div>
                                    <input type="file" className="hidden" onChange={e => e.target.files && handleUploadProof(e.target.files[0], 'project', i)} />
                                 </label>
                                 {p.proofUrl && (
                                    <a href={p.proofUrl} target="_blank" className="text-xs font-black text-indigo-400 flex items-center gap-1 hover:underline">
                                       VIEW LIVE <ExternalLink className="w-3 h-3" />
                                    </a>
                                 )}
                              </div>
                           </div>
                        </div>
                     ))}
                  </div>
               </section>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="p-4 sm:p-8 border-t border-white/[0.06] flex items-center justify-between bg-black/20 shrink-0">
          <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em] hidden sm:block">Nexus Core Sync protocol 24:A</p>
          <div className="flex gap-4 w-full sm:w-auto">
             <button onClick={onCloseAction} className="flex-1 sm:flex-none px-10 py-4 rounded-2xl text-xs font-black uppercase text-white/40 hover:text-white transition-all">Cancel</button>
             <button 
                onClick={handleSave} 
                disabled={loading}
                className={`flex-1 sm:flex-none px-8 sm:px-12 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-2xl min-h-[3rem] ${saved ? "bg-emerald-500 text-white" : "bg-primary text-white hover:scale-105 active:scale-95"}`}
             >
                {loading ? <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div> : saved ? "✓ Synced" : <><Save className="w-4 h-4" /> Commit to Nexus</>}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InputGroup({ label, value, setter, icon: Icon, placeholder = "", disabled = false, type = "text" }: any) {
  return (
    <div className="animate-in slide-in-from-bottom-2 duration-300">
      <label className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2 block ml-1">{label}</label>
      <div className="relative">
        <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
        <input
          type={type}
          disabled={disabled}
          value={value}
          onChange={e => setter && setter(e.target.value)}
          className={`w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-white/10 transition-all ${disabled ? "opacity-50 cursor-not-allowed border-none bg-white/[0.02]" : "hover:border-white/20"}`}
          placeholder={placeholder}
        />
      </div>
    </div>
  );
}
