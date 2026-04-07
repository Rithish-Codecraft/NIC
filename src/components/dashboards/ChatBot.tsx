"use client";

import { useState, useRef, useEffect } from "react";
import { 
  MessageSquare, X, Send, Sparkles, Maximize2, Minimize2, 
  TerminalSquare, SlidersHorizontal, Globe, Paperclip,
  Bold, Italic, Type, Code, Trash2, History, Layout, 
  ChevronLeft, ChevronRight, Copy, Play, Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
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
    <div className="my-6 rounded-2xl overflow-hidden border border-white/10 bg-[#0d0d12] shadow-2xl group/code">
      {/* Console Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-white/[0.03] border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/40"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/40"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/20 border border-emerald-500/40"></div>
          </div>
          <span className="text-[10px] font-black text-white/20 uppercase tracking-widest ml-2">{language}</span>
        </div>
        <button 
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-white/5 text-white/30 hover:text-primary transition-all text-[10px] font-bold uppercase tracking-tighter"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          {copied ? "Synced" : "Copy"}
        </button>
      </div>
      
      {/* Code Content */}
      <div className="p-5 overflow-x-auto scroller-hide bg-black/20">
        <pre className="font-mono text-[13px] leading-relaxed text-white/80 selection:bg-primary/30">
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
  
  const [canvasCode, setCanvasCode] = useState("// Integrated Code Console & Canvas\nconsole.log('Nexus Terminal Online.');");
  const [terminalLogs, setTerminalLogs] = useState<string[]>(["[SYSTEM]: Establishing Neural Link...", "[SYSTEM]: Encryption Handshake Verified."]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Dynamic Greeting
  useEffect(() => {
    if (messages.length === 0 && (profile || user)) {
      const name = profile?.name || user?.name || "Operative";
      const domain = profile?.specializedDomain || profile?.domain || "General";
      const greeting = `**Nexus Core Link: ${name}** 🚀\n\nI am monitoring the **${domain}** nodes for your profile. Ready for deployment support, creative coding, or data synthesis. How can I assist with your mission?`;
      setMessages([{ role: "assistant", content: greeting }]);
    }
  }, [profile, user, messages.length]);

  // Load History
  useEffect(() => {
    if (isOpen) {
      fetch("/api/v1/chat/history").then(res => res.json()).then(data => {
        if (data.history) setHistory(data.history);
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
        className="fixed bottom-24 md:bottom-6 right-6 h-16 w-16 rounded-[2rem] shadow-[0_8px_32px_rgba(6,182,212,0.3)] z-[10000] bg-primary hover:scale-110 active:scale-95 transition-all group border border-white/20"
      >
        <MessageSquare className="w-8 h-8 text-white group-hover:rotate-12 transition-transform" />
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 md:inset-6 z-[10005] bg-black/40 backdrop-blur-3xl md:rounded-[3rem] border border-white/10 shadow-3xl flex overflow-hidden animate-in fade-in zoom-in-95 duration-500">
      
      {/* ── SIDEBAR (HISTORY) ── */}
      <div className={`${isSidebarOpen ? "w-64" : "w-0"} bg-black/40 border-r border-white/5 transition-all duration-300 flex flex-col overflow-hidden hidden md:flex`}>
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] flex items-center gap-2">
            <History className="w-3 h-3" /> Archive
          </span>
          <button onClick={() => setIsSidebarOpen(false)} className="text-white/20 hover:text-white"><ChevronLeft className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 scroller-hide">
          {history.map((h, i) => (
             <div key={i} className="p-3 rounded-xl bg-white/5 border border-white/5 text-[10px] font-medium text-white/40 cursor-pointer hover:bg-white/10 hover:text-white transition-all truncate">
               {h.prompt}
             </div>
          ))}
          <div className="h-full flex flex-col items-center justify-center opacity-10 pointer-events-none">
             <Layout className="w-12 h-12 mb-2" />
             <p className="text-[8px] font-black uppercase tracking-widest text-center">Nexus Database<br/>Ready</p>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT (CHAT) ── */}
      <div className="flex-1 flex flex-col bg-transparent relative">
        {/* Toggle Sidebar (Mobile/Desktop) */}
        {!isSidebarOpen && (
           <button onClick={() => setIsSidebarOpen(true)} className="absolute left-4 top-6 z-10 p-2 bg-white/5 rounded-lg text-white/40 hover:text-white hidden md:block">
             <ChevronRight className="w-4 h-4" />
           </button>
        )}

        {/* HEADER */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-black/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/20">
              <Sparkles className="w-5 h-5 text-primary animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-widest uppercase italic">Nexus AI Hub</h2>
              <p className="text-[9px] font-black text-emerald-400/60 uppercase tracking-widest flex items-center gap-1.5 leading-none">
                <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping"></span> Secure Link Active
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setIsTerminalOpen(!isTerminalOpen)} className={`p-2 rounded-xl transition-all ${isTerminalOpen ? "bg-primary/20 text-primary" : "text-white/20 hover:text-white hover:bg-white/5"}`}>
              <TerminalSquare className="w-5 h-5" />
            </button>
            <button onClick={() => setIsOpen(false)} className="p-2 text-white/20 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all"><X className="w-6 h-6" /></button>
          </div>
        </div>

        {/* MESSAGES */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
          {messages.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
               <div className={`max-w-[85%] rounded-[2rem] px-6 py-4 leading-relaxed text-sm ${msg.role === "user" ? "bg-primary text-white rounded-tr-sm shadow-xl shadow-primary/10" : "bg-white/[0.03] border border-white/10 text-white/90 rounded-tl-sm prose prose-invert prose-p:my-1 prose-a:text-primary prose-table:border prose-table:border-white/10 prose-th:bg-white/5 prose-td:p-2"}`}>
                  <ReactMarkdown 
                    remarkPlugins={[remarkMath]} 
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      code: CodeBlock
                    }}
                  >
                    {msg.content}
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
        <div className="p-6 bg-black/40 border-t border-white/5">
          {/* Formatting Toolbar */}
          <div className="flex items-center gap-4 mb-4 px-2 overflow-x-auto no-scrollbar pb-1">
             <button onClick={() => insertFormat("**Text**")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all"><Bold className="w-4 h-4" /></button>
             <button onClick={() => insertFormat("*Italic*")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all"><Italic className="w-4 h-4" /></button>
             <button onClick={() => insertFormat("`code`")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all"><Code className="w-4 h-4" /></button>
             <button onClick={() => insertFormat("# Header\n")} className="p-2 text-white/30 hover:text-white hover:bg-white/5 rounded-lg transition-all"><Type className="w-4 h-4" /></button>
             <div className="w-px h-4 bg-white/10 mx-1"></div>
             <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500/20">
               <div className="w-2 h-2 rounded-full bg-emerald-400"></div> Output Table
             </button>
             <button onClick={() => insertFormat("$$ \nx = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a} \n$$")} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500/20">
               LaTeX Math
             </button>
          </div>

          <div className="flex gap-4 p-2 pl-4 bg-white/[0.04] border border-white/10 rounded-[2rem] items-center relative z-20 group focus-within:border-primary/50 transition-all">
             <button className="p-2 text-white/20 hover:text-white transition-all"><Paperclip className="w-5 h-5" /></button>
             <input 
               type="text" 
               value={input} 
               onChange={e => setInput(e.target.value)} 
               onKeyDown={e => e.key === "Enter" && handleSend()} 
               placeholder="Ask for guidance, code, or data analysis..."
               className="flex-1 bg-transparent border-0 text-white placeholder:text-white/20 focus:ring-0 text-sm py-4 focus:outline-none"
             />
             <Button onClick={() => handleSend()} className="h-12 w-12 rounded-2xl bg-primary text-white mr-1 shadow-lg shadow-primary/20"><Send className="w-5 h-5" /></Button>
          </div>
        </div>
      </div>

      {/* ── TERMINAL (CODE & CONSOLE) ── */}
      {isTerminalOpen && (
        <div className="w-full md:w-[500px] border-l border-white/10 flex flex-col bg-[#08080a] animate-in slide-in-from-right-4 duration-300">
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/40 shrink-0">
             <div className="flex items-center gap-2">
                <TerminalSquare className="w-5 h-5 text-emerald-400" />
                <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Nexus Console</span>
             </div>
             <button onClick={() => setIsTerminalOpen(false)} className="md:hidden p-2 text-white/20 hover:text-white"><X className="w-5 h-5" /></button>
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
               className="flex-1 w-full bg-transparent font-mono text-[13px] text-emerald-400/80 leading-relaxed focus:outline-none resize-none scroller-hide border border-white/5 p-4 rounded-2xl"
             />
          </div>

          {/* Logic Log Area */}
          <div className="h-48 shrink-0 bg-black/60 p-6 font-mono text-[11px] overflow-y-auto space-y-1.5 scroller-hide border-t border-white/5 shadow-inner">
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
