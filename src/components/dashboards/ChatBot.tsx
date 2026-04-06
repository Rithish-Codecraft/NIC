"use client";

import { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles, Maximize2, Minimize2, TerminalSquare, SlidersHorizontal, Globe, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/lib/store";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function ChatBot() {
  const { user, profile } = useUserStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isCanvasOpen, setIsCanvasOpen] = useState(false);
  const [isWebSearchEnabled, setIsWebSearchEnabled] = useState(false);
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [outputLength, setOutputLength] = useState<"short" | "medium" | "long">("medium");
  const [showSettings, setShowSettings] = useState(false);
  const [canvasCode, setCanvasCode] = useState("// Integrated Code Console & Canvas\n// The AI's code snippets can be visualized or analyzed here.\n\nconsole.log('NIC Nexus System Online.');");

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Dynamic Greeting Logic
  useEffect(() => {
    if (messages.length === 0 && (profile || user)) {
      const name = profile?.name || user?.name || "Operative";
      const domain = profile?.specializedDomain || profile?.domain || "General";
      const role = profile?.role || "Student";
      
      const greeting = `**Nexus Core Link Established.** 
      
      Ready to assist, ${name}. I am monitoring the **${domain}** nodes for your **${role}** profile.
      
      How can I support your innovation mission today? 🚀`;
      
      setMessages([{ role: "assistant", content: greeting }]);
    }
  }, [profile, user, messages.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setAttachedFile(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if (!input.trim() && !attachedFile) return;
    
    if (input.toLowerCase().includes("code") || input.toLowerCase().includes("build")) {
      setIsCanvasOpen(true);
    }

    let contentParams = input.trim();
    if (attachedFile) {
        contentParams = `[Attached File](${attachedFile})\n${input.trim()}`;
    }

    const userMessage = { role: "user" as const, content: contentParams };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setAttachedFile(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/v1/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          messages: [...messages, userMessage],
          outputLength,
          useWebSearch: isWebSearchEnabled
        })
      });

      const data = await response.json();
      
      if (data.reply) {
        setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
        const codeBlockMatch = data.reply.match(/```[\s\S]*?\n([\s\S]*?)```/);
        if (codeBlockMatch && codeBlockMatch[1]) {
          setCanvasCode(codeBlockMatch[1].trim());
          setIsCanvasOpen(true);
        }
      } else {
        setMessages(prev => [...prev, { role: "assistant", content: "I encountered an error trying to process that." }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: "assistant", content: "System connection failure. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <Button 
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg shadow-primary/25 z-[100] transition-all duration-300 ${isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"}`}
      >
        <MessageSquare className="w-6 h-6" />
      </Button>

      <div 
        className={`fixed bottom-6 right-6 ${isCanvasOpen ? "w-[90vw] md:w-[900px]" : "w-80 sm:w-96"} h-[600px] max-h-[85vh] flex glass-panel rounded-[2rem] overflow-hidden z-[200] transition-all duration-500 transform origin-bottom-right ${isOpen ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"}`}
      >
        <div className={`flex flex-col h-full border-r border-white/5 transition-all duration-300 ${isCanvasOpen ? "w-1/2" : "w-full"}`}>
          <div className="flex items-center justify-between p-4 bg-primary/10 border-b border-white/5 shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary animate-pulse" />
              <span className="font-bold tracking-tighter uppercase text-sm">Nexus AI</span>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsWebSearchEnabled(!isWebSearchEnabled)} 
                className={`p-1.5 rounded-lg transition-colors ${isWebSearchEnabled ? "bg-primary/20 text-primary border border-primary/20" : "text-white/30 hover:text-white"}`}
              >
                <Globe className="w-4 h-4" />
              </button>
              <button onClick={() => setShowSettings(!showSettings)} className="text-white/30 hover:text-white p-1.5 transition-colors">
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button onClick={() => setIsCanvasOpen(!isCanvasOpen)} className="text-white/30 hover:text-white p-1.5 transition-colors hidden md:block">
                {isCanvasOpen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button onClick={() => setIsOpen(false)} className="text-white/20 hover:text-red-400 p-1.5 transition-colors ml-1"><X className="w-5 h-5" /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm scrollbar-hide">
             {messages.map((msg, index) => (
              <div 
                key={index} 
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div 
                  className={`max-w-[90%] rounded-2xl px-5 py-3.5 leading-relaxed
                    ${msg.role === "user" 
                      ? "bg-primary text-white rounded-tr-sm" 
                      : "bg-white/[0.03] border border-white/10 text-white/90 rounded-tl-sm shadow-inner prose prose-invert prose-p:my-1 prose-pre:bg-black/50 prose-pre:p-2 prose-pre:rounded-md prose-code:text-primary prose-a:text-primary"}`}
                >
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white/5 border border-white/5 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce delay-75"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce delay-150"></div>
                </div>
              </div>
            ) || messages.length === 0 && <div className="text-center py-20 opacity-10 animate-pulse text-[10px] font-black uppercase tracking-[1em]">Establishing Link...</div>}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-black/20 border-t border-white/5 flex gap-3 shrink-0 relative">
            <label className="cursor-pointer p-2.5 hover:bg-white/5 rounded-xl transition-colors text-white/30 hover:text-white shrink-0">
              <Paperclip className="w-5 h-5" />
              <input type="file" className="hidden" onChange={handleAttach} />
            </label>
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask for guidance or code..."
              className="flex-1 bg-transparent border-0 focus:ring-0 text-sm px-1 placeholder:text-white/20 focus:outline-none"
              disabled={isLoading}
            />
            <Button size="icon" className="h-10 w-10 shrink-0 rounded-xl" onClick={handleSend} disabled={isLoading || !input.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {isCanvasOpen && (
          <div className="flex-1 flex flex-col h-full bg-[#0d0d12]">
            <div className="p-4 border-b border-white/5 flex items-center gap-2 bg-black/40">
              <TerminalSquare className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Nexus Canvas Sandbox</span>
            </div>
            <textarea className="flex-1 w-full bg-transparent text-primary/80 font-mono text-sm p-6 focus:outline-none resize-none" value={canvasCode} onChange={(e) => setCanvasCode(e.target.value)} spellCheck={false} />
          </div>
        )}
      </div>
    </>
  );
}
