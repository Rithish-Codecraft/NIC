"use client";

import { useState, useRef, useEffect } from "react";
import { 
  MessageSquare, X, Send, Sparkles, Maximize2, Minimize2, 
  TerminalSquare, SlidersHorizontal, Globe, Paperclip,
  Bold, Italic, Type, Code, Trash2, History, Layout, 
  ChevronLeft, ChevronRight, Copy, Play, Check, Menu, HardDrive
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";

interface Message {
  role: "user" | "assistant";
  content: string;
}

// ── CUSTOM CODE CONSOLE COMPONENT ──
const CodeBlock = ({ inline, className, children, ...props }: any) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const language = match ? match[1] : "code";
  const codeString = String(children).replace(/\n$/, "");

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (inline) {
    return (
      <code className="bg-white/10 px-1.5 py-0.5 rounded text-primary font-mono text-xs" {...props}>
        {children}
      </code>
    );
  }

  return (
    <div className="my-3 md:my-6 rounded-[1.25rem] md:rounded-[1.5rem] overflow-hidden border border-white/20 bg-[#0d0d12] shadow-2xl group/code">
      {/* Console Header */}
      <div className="flex items-center justify-between px-5 py-3 bg-white/[0.04] border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5 shrink-0">
            <div className="w-3 h-3 rounded-full bg-red-500/30 border border-red-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/30 border border-yellow-500/50"></div>
            <div className="w-3 h-3 rounded-full bg-emerald-500/30 border border-emerald-500/50"></div>
          </div>
          <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] ml-2 font-mono">{language}</span>
        </div>
        <button 
          onClick={handleCopy}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-white/10 text-white/40 hover:text-primary transition-all text-[10px] font-black uppercase tracking-widest border border-transparent hover:border-primary/20"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Synced" : "Copy"}
        </button>
      </div>
      
      {/* Code Content */}
      <div className="p-6 overflow-x-auto scrollbar-hide bg-black/40">
        <pre className="font-mono text-[13px] md:text-[14px] leading-relaxed text-white/95 selection:bg-primary/40 selection:text-white">
          <code className={className} {...props}>
            {children}
          </code>
        </pre>
      </div>
    </div>
  );
};

export default function ChatBot() {
  const { user, profile } = useUserStore();
  const [isOpen, setIsOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<"chat" | "canvas" | "terminal">("chat");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  
  const [canvasCode, setCanvasCode] = useState("// Integrated Code Console & Canvas\nconsole.log('Nexus Terminal Online.');");
  const [terminalLogs, setTerminalLogs] = useState<string[]>(["[SYSTEM]: Establishing Neural Link...", "[SYSTEM]: Encryption Handshake Verified."]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // LaTeX & Markdown delimiter preprocessor
  const preprocessContent = (content: string) => {
    return content
      .replace(/\\\[/g, '$$$$')
      .replace(/\\\]/g, '$$$$')
      .replace(/\\\(/g, '$$')
      .replace(/\\\)/g, '$$');
  };

  // Dynamic Greeting
  useEffect(() => {
    if (messages.length === 0 && (profile || user)) {
      const name = profile?.name || user?.name || "Operative";
      const domain = profile?.specializedDomain || profile?.domain || "General";
      const greeting = `**Nexus Core Link: ${name}** 🚀\n\nI am monitoring the **${domain}** nodes for your profile. Ready for deployment support, creative coding, or data synthesis. How can I assist with your mission?`;
      setMessages([{ role: "assistant", content: greeting }]);
    }
  }, [profile, user, messages.length]);

  // Load History & Files
  useEffect(() => {
    if (isOpen) {
      // Fetch History
      fetch("/api/v1/chat/history").then(res => res.json()).then(data => {
        if (data.history) setHistory(data.history);
      }).catch(console.error);

      // Fetch Uploaded Files
      fetch("/api/v1/drive").then(res => res.json()).then(data => {
        if (data.files) setUploadedFiles(data.files);
      }).catch(console.error);
    }
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (customInput?: string) => {
    const text = customInput || input;
    if (!text.trim()) return;

    const userMessage = { role: "user" as const, content: text };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    if (text.toLowerCase().includes("code") || text.toLowerCase().includes("build")) {
      setIsTerminalOpen(true);
    }

    try {
      const response = await fetch("/api/v1/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, userMessage] })
      });

      const data = await response.json();
      if (data.reply) {
        setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
        // Extract code to terminal
        const codeBlockMatch = data.reply.match(/```[\s\S]*?\n([\s\S]*?)```/);
        if (codeBlockMatch && codeBlockMatch[1]) {
           setCanvasCode(codeBlockMatch[1].trim());
           setIsTerminalOpen(true);
           setTerminalLogs(prev => [...prev, `[AI]: Generated code block. Synchronizing with Terminal...`]);
        }
      }
    } catch (e) {
      setTerminalLogs(prev => [...prev, `[ERROR]: Neural link timeout.`]);
    } finally {
      setIsLoading(false);
    }
  };

  const insertFormat = (tag: string) => {
    setInput(prev => prev + tag);
  };

  if (!isOpen) {
    return (
      <Button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 md:bottom-6 right-4 md:right-6 h-14 w-14 md:h-16 md:w-16 rounded-[1.5rem] md:rounded-[2rem] shadow-[0_8px_32px_rgba(6,182,212,0.3)] z-[10000] bg-primary hover:scale-110 active:scale-95 transition-all group border border-white/20"
      >
        <MessageSquare className="w-7 h-7 md:w-8 md:h-8 text-white group-hover:rotate-12 transition-transform" />
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 md:inset-6 z-[10005] bg-black/40 backdrop-blur-3xl md:rounded-[3rem] border border-white/10 shadow-3xl flex overflow-hidden animate-in fade-in zoom-in-95 duration-500">
      
      {/* ── SIDEBAR (HISTORY & FILES) ── */}
      <div className={`${isSidebarOpen ? "translate-x-0 w-72" : "-translate-x-full w-0"} fixed md:relative z-[10010] md:z-auto h-full bg-[#0d0d12]/95 md:bg-black/40 border-r border-white/5 transition-all duration-500 flex flex-col overflow-hidden shadow-2xl md:shadow-none`}>
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
          <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] flex items-center gap-2">
            <History className="w-3 h-3 text-primary" /> Nexus Archive
          </span>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 bg-white/5 rounded-lg text-white/20 hover:text-white transition-all"><ChevronLeft className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-8 scrollbar-hide">
          {/* Recent Transmissions (History) */}
          <div className="space-y-4">
             <h4 className="text-[9px] font-black text-white/20 uppercase tracking-widest pl-2">Recent Transmissions</h4>
             <div className="space-y-2">
                {history.slice(0, 5).map((h, i) => (
                   <div key={i} className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 text-[10px] font-medium text-white/40 cursor-pointer hover:bg-white/10 hover:text-white transition-all group">
                     <p className="truncate opacity-80">{h.prompt}</p>
                     <div className="w-0 group-hover:w-full h-px bg-primary/20 mt-2 transition-all"></div>
                   </div>
                ))}
             </div>
          </div>

          {/* Uploaded Evidence (Files) */}
          <div className="space-y-4">
             <div className="flex items-center gap-2 pl-2">
                <HardDrive className="w-3 h-3 text-emerald-400" />
                <h4 className="text-[9px] font-black text-white/20 uppercase tracking-widest">Evidence Samples</h4>
             </div>
             <div className="space-y-2">
                {uploadedFiles.map((file, i) => (
                   <a 
                    key={i} 
                    href={file.webViewLink} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-500/[0.02] border border-emerald-500/10 hover:bg-emerald-500/10 transition-all group"
                   >
                     {file.iconLink ? <img src={file.iconLink} className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-opacity" /> : <Globe className="w-4 h-4 text-emerald-500/40" />}
                     <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-black text-white/40 group-hover:text-emerald-400 transition-colors truncate">{file.name}</p>
                        <p className="text-[8px] font-medium text-white/20 uppercase tracking-tighter mt-0.5">{new Date(file.modifiedTime).toLocaleDateString()}</p>
                     </div>
                   </a>
                ))}
                {uploadedFiles.length === 0 && <p className="text-[9px] text-center text-white/10 italic py-4">No evidence samples found.</p>}
             </div>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT (CHAT) ── */}
      <div className="flex-1 flex flex-col bg-transparent relative">
        {/* Overlay for mobile when menu is open */}
        {isSidebarOpen && (
          <div 
            onClick={() => setIsSidebarOpen(false)} 
            className="md:hidden fixed inset-0 z-[10009] bg-black/60 backdrop-blur-sm"
          />
        )}

        {/* HEADER */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-black/20">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className={`p-2.5 bg-white/5 rounded-xl border border-white/10 transition-all hover:bg-white/10 group ${isSidebarOpen ? "opacity-0 pointer-events-none md:opacity-100 md:pointer-events-auto" : ""}`}
            >
              <Menu className="w-5 h-5 text-white/40 group-hover:text-white" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/20 hidden sm:flex">
                <Sparkles className="w-5 h-5 text-primary animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white tracking-widest uppercase italic leading-none">Nexus AI Hub</h2>
                <p className="text-[9px] font-black text-emerald-400/60 uppercase tracking-widest flex items-center gap-1.5 leading-none mt-1.5">
                  <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping"></span> Secure Link Active
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setIsTerminalOpen(!isTerminalOpen)} className={`p-2.5 rounded-xl transition-all border border-white/10 ${isTerminalOpen ? "bg-primary/20 text-primary" : "bg-white/5 text-white/20 hover:text-white"}`}>
              <TerminalSquare className="w-5 h-5" />
            </button>
            <button onClick={() => setIsOpen(false)} className="p-2.5 text-white/20 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all border border-transparent hover:border-red-400/20"><X className="w-6 h-6" /></button>
          </div>
        </div>

        {/* MESSAGES */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
          {messages.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
               <div className={`max-w-[90%] md:max-w-[85%] rounded-[2rem] px-6 py-4 leading-relaxed text-sm ${msg.role === "user" ? "bg-primary text-white rounded-tr-sm shadow-xl shadow-primary/10" : "bg-white/[0.03] border border-white/10 text-white/90 rounded-tl-sm prose prose-invert prose-p:my-2 prose-a:text-primary prose-table:border prose-table:border-white/20 prose-th:bg-white/10 prose-th:p-3 prose-td:p-3 prose-td:border-white/10"}`}>
                  <ReactMarkdown 
                    remarkPlugins={[remarkMath, remarkGfm]} 
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      code: CodeBlock
                    }}
                  >
                    {preprocessContent(msg.content)}
                  </ReactMarkdown>
               </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-2 p-4 bg-white/5 rounded-2xl w-fit animate-pulse">
               <div className="w-2 h-2 rounded-full bg-primary animate-bounce delay-0"></div>
               <div className="w-2 h-2 rounded-full bg-primary animate-bounce delay-100"></div>
               <div className="w-2 h-2 rounded-full bg-primary animate-bounce delay-200"></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* INPUT AREA */}
        <div className="p-4 md:p-6 bg-black/40 border-t border-white/5">
          {/* Formatting Toolbar */}
          <div className="flex items-center gap-2 md:gap-4 mb-4 px-2 overflow-x-auto no-scrollbar pb-1">
             <button onClick={() => insertFormat("**Text**")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all shrink-0"><Bold className="w-4 h-4" /></button>
             <button onClick={() => insertFormat("*Italic*")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all shrink-0"><Italic className="w-4 h-4" /></button>
             <button onClick={() => insertFormat("`code`")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all shrink-0"><Code className="w-4 h-4" /></button>
             <button onClick={() => insertFormat("# Header\n")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all shrink-0"><Type className="w-4 h-4" /></button>
             <div className="w-px h-4 bg-white/10 mx-1 shrink-0"></div>
             <button onClick={() => insertFormat("| Header | Header |\n| :--- | :--- |\n| Cell | Cell |")} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500/20 shrink-0">
               <div className="w-2 h-2 rounded-full bg-emerald-400"></div> Output Table
             </button>
             <button onClick={() => insertFormat("$$ \nx = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a} \n$$")} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500/20 shrink-0">
               LaTeX Math
             </button>
          </div>

          <div className="flex gap-4 p-2 pl-4 bg-white/[0.04] border border-white/10 rounded-[2rem] items-center relative z-20 group focus-within:border-primary/50 transition-all">
             <button className="p-2 text-white/20 hover:text-white transition-all hidden sm:block"><Paperclip className="w-5 h-5" /></button>
             <input 
               type="text" 
               value={input} 
               onChange={e => setInput(e.target.value)} 
               onKeyDown={e => e.key === "Enter" && handleSend()} 
               placeholder="Ask for guidance, code, or analysis..."
               className="flex-1 bg-transparent border-0 text-white placeholder:text-white/20 focus:ring-0 text-xs md:text-sm py-3 md:py-4 focus:outline-none"
             />
             <Button onClick={() => handleSend()} className="h-10 w-10 md:h-12 md:w-12 rounded-2xl bg-primary text-white mr-1 shadow-lg shadow-primary/20"><Send className="w-4 h-4 md:w-5 md:h-5" /></Button>
          </div>
        </div>
      </div>

      {/* ── TERMINAL (CODE & CONSOLE) ── */}
      {isTerminalOpen && (
        <div className="fixed inset-y-0 right-0 w-full md:relative md:w-[500px] border-l border-white/10 flex flex-col bg-[#08080a] animate-in slide-in-from-right-4 duration-300 z-[10020] md:z-auto">
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/40 shrink-0">
             <div className="flex items-center gap-2">
                <TerminalSquare className="w-5 h-5 text-emerald-400" />
                <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Nexus Console</span>
             </div>
             <button onClick={() => setIsTerminalOpen(false)} className="p-2 text-white/20 hover:text-white transition-all"><X className="w-5 h-5" /></button>
          </div>
          
          {/* Code Area */}
          <div className="p-6 border-b border-white/5 flex-1 flex flex-col min-h-0 bg-black/20">
             <div className="flex items-center justify-between mb-4">
                <p className="text-[9px] font-black text-primary uppercase tracking-widest">Digital Canvas Syntax</p>
                <div className="flex gap-2">
                   <button onClick={() => { navigator.clipboard.writeText(canvasCode); alert("Code Synced to Clipboard."); }} className="p-2 bg-white/5 rounded-lg border border-white/5 hover:text-primary transition-all"><Copy className="w-3.5 h-3.5" /></button>
                   <button className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-[9px] font-black uppercase hover:bg-emerald-500/30 transition-all"><Play className="w-3.5 h-3.5" /> Execute</button>
                </div>
             </div>
             <textarea 
               value={canvasCode} 
               onChange={e => setCanvasCode(e.target.value)} 
               spellCheck={false}
               className="flex-1 w-full bg-transparent font-mono text-xs md:text-[13px] text-emerald-400/80 leading-relaxed focus:outline-none resize-none scroller-hide border border-white/5 p-4 rounded-2xl"
             />
          </div>

          {/* Logic Log Area */}
          <div className="h-40 md:h-48 shrink-0 bg-black/60 p-6 font-mono text-[11px] overflow-y-auto space-y-1.5 scroller-hide border-t border-white/5 shadow-inner">
             {terminalLogs.map((log, i) => (
                <div key={i} className={`flex gap-3 ${log.startsWith("[ERROR]") ? "text-red-400" : log.startsWith("[AI]") ? "text-primary" : "text-white/30"}`}>
                   <span className="opacity-30">[{new Date().toLocaleTimeString().split(' ')[0]}]</span>
                   <span>{log}</span>
                </div>
             ))}
          </div>
        </div>
      )}
    </div>
  );
}
