"use client";

import { useState, useRef, useEffect } from "react";
import { X, Upload, Camera, Send, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store";

export default function UploadModal() {
  const { user, profile } = useUserStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [fileRef, setFileRef] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [textReport, setTextReport] = useState("");
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Global Listener for Bottom Action Bar & Dashboard Tasks
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { camera: boolean, taskId?: string };
      setIsOpen(true);
      setActiveTaskId(detail?.taskId || "NEXUS_GENERAL");
      if (detail?.camera) {
        setTimeout(startCamera, 300);
      }
    };
    window.addEventListener('nic:openUpload', handler);
    return () => window.removeEventListener('nic:openUpload', handler);
  }, []);

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Critical for iOS Safari
        videoRef.current.setAttribute("playsinline", "true");
        videoRef.current.setAttribute("muted", "true");
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Camera access is required for 'Snap Picture'. Please check permissions.");
      setShowCamera(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d");
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context?.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvasRef.current.toDataURL("image/jpeg");
      setPreview(dataUrl);
      
      fetch(dataUrl).then(res => res.blob()).then(blob => {
          const file = new File([blob], `snap-${Date.now()}.jpg`, { type: "image/jpeg" });
          setFileRef(file);
      });
      stopCamera();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileRef(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!textReport.trim() && !fileRef) return;
    setIsSubmitting(true);
    
    try {
      stopCamera(); // Ensure camera is off during transmission
      let finalDriveUrl = "";
      if (fileRef) {
        const form = new FormData();
        form.append('file', fileRef);
        const driveReq = await fetch('/api/v1/drive', { method: 'POST', body: form });
        if (driveReq.ok) {
          const driveData = await driveReq.json();
          finalDriveUrl = driveData.webViewLink || "";
        }
      }

      // Record to Progress Log
      const submissionText = `MOBILE_LOG: ${textReport}\nAUTHENTICATION_SOURCE: MISSION_CLI\nDATA_URI: ${finalDriveUrl}`;
      const response = await fetch("/api/v1/progress/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.uid || "OPERATIVE_101",
          taskId: activeTaskId,
          submissionText: submissionText.trim(),
          screenshot: finalDriveUrl
        })
      });

      if (response.ok) {
        setIsSuccess(true);
        window.dispatchEvent(new Event('nic:refreshDashboard'));
        
        // Wait for user to see success before closing
        setTimeout(() => {
          setIsOpen(false);
          setIsSuccess(false);
          setPreview(null);
          setFileRef(null);
          setTextReport("");
        }, 2000);
      }
    } catch (error) {
      console.error(error);
      alert("Nexus Sync Error. Check logs.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10001] bg-black/95 backdrop-blur-[40px] flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in duration-300" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className="glass-panel w-full max-w-xl max-h-[92dvh] rounded-t-[2.5rem] sm:rounded-[2.5rem] p-5 md:p-8 border-white/10 shadow-3xl relative overflow-y-auto overflow-x-hidden">
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-primary/20 blur-[100px] rounded-full"></div>
        
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-8">
            <div>
               <h3 className="text-xl md:text-2xl font-black text-white italic tracking-tighter uppercase">Nexus Terminal</h3>
               <p className="text-[9px] font-black text-primary uppercase tracking-[0.4em] mt-1">Live Transmission Protocol</p>
            </div>
            <button onClick={() => { stopCamera(); setIsOpen(false); }} className="p-3.5 bg-white/5 rounded-full hover:bg-white/10 transition-all min-h-[3rem] min-w-[3rem] flex items-center justify-center">
              <X className="w-5 h-5 text-white/50" />
            </button>
          </div>

          <div className="space-y-6">
            {/* Input */}
            <div className="space-y-2">
               <label className="text-[10px] font-black text-white/30 uppercase tracking-widest ml-1">Status Report</label>
               <textarea 
                  value={textReport} 
                  onChange={e => setTextReport(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white focus:ring-1 focus:ring-primary min-h-[80px]" 
                  placeholder="Describe your current status or mission results..." 
               />
            </div>

            {/* Display / Capture Area */}
            <div className="border border-white/10 rounded-[2rem] bg-white/[0.02] aspect-video relative overflow-hidden group">
               {showCamera ? (
                 <>
                   <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                   <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
                      <button onClick={capturePhoto} className="px-6 py-3 bg-emerald-500 rounded-full font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-500/20 active:scale-95 transition-all">Confirm Snap</button>
                      <button onClick={stopCamera} className="px-6 py-3 bg-white/10 rounded-full font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all">Cancel</button>
                   </div>
                 </>
               ) : preview ? (
                 <>
                    <img src={preview} className="w-full h-full object-cover" />
                    <button onClick={() => { setPreview(null); setFileRef(null); }} className="absolute top-4 right-4 p-2 bg-black/60 rounded-full"><X className="w-4 h-4" /></button>
                 </>
               ) : (
                 <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                    <Upload className="w-10 h-10 text-white/10 group-hover:text-primary transition-all" />
                    <p className="text-[9px] font-black text-white/20 uppercase tracking-widest">Select Evidence Artifact</p>

                 </div>
               )}
            </div>

             <Button 
                 onClick={handleSubmit} 
                 disabled={isSubmitting || isSuccess || (!textReport && !fileRef)}
                 className={`w-full py-5 md:py-7 rounded-2xl font-black uppercase tracking-[0.2em] shadow-2xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 min-h-[3.5rem] ${isSuccess ? "bg-emerald-500 text-white" : "bg-primary text-white"}`}
             >
                {isSubmitting ? "Transmitting..." : isSuccess ? "Sync Complete ✔" : "Execute Nexus Commit"}
             </Button>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
