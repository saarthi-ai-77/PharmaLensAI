"use client";

import React, { useState, useRef, useEffect } from "react";
import { api } from "../utils/api";
import { Send, Bot, User, Sparkles } from "lucide-react";

interface Message {
  sender: "user" | "analyst";
  text: string;
  timestamp: Date;
}

interface ChatAnalystProps {
  uploadId: string;
}

export default function ChatAnalyst({ uploadId }: ChatAnalystProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: "analyst",
      text: "Hello! I am your AI sales analyst. I have loaded your dataset. Ask me anything, or pick a question below!",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const pills = [
    "What products are declining?",
    "Which region generated highest revenue?",
    "Show the monthly sales trend.",
    "Summarize performance statistics.",
  ];

  // Auto scroll
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    // Add user message
    const userMsg: Message = {
      sender: "user",
      text: textToSend,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.chatAnalyst(textToSend, uploadId);
      const botMsg: Message = {
        sender: "analyst",
        text: res.response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg: Message = {
        sender: "analyst",
        text: err.message || "I encountered an error analyzing that query. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Render text containing simple markdown (bold: **, list: -, linebreaks)
  const renderMessageText = (text: string) => {
    return text.split("\n").map((line, idx) => {
      // Bold rendering
      let parts = [];
      let currentStr = line;
      let boldRegex = /\*\*(.*?)\*\*/g;
      let match;
      let lastIndex = 0;

      while ((match = boldRegex.exec(line)) !== null) {
        // text before bold
        if (match.index > lastIndex) {
          parts.push(line.slice(lastIndex, match.index));
        }
        // bold text
        parts.push(
          <strong key={match.index} className="text-white font-bold">
            {match[1]}
          </strong>
        );
        lastIndex = boldRegex.lastIndex;
      }
      if (lastIndex < line.length) {
        parts.push(line.slice(lastIndex));
      }

      const content = parts.length > 0 ? parts : line;

      // Bullet lists
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        return (
          <li key={idx} className="ml-4 list-disc text-sm text-slate-300 my-1">
            {line.trim().slice(2)}
          </li>
        );
      }

      return (
        <p key={idx} className="text-sm text-slate-300 leading-relaxed my-1 min-h-[1.2em]">
          {content}
        </p>
      );
    });
  };

  return (
    <div className="flex flex-col h-[500px] rounded-2xl border border-white/10 bg-slate-900/60 shadow-2xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="rounded-xl bg-indigo-500/10 p-2 text-indigo-400 border border-indigo-500/20">
              <Bot className="h-5 w-5" />
            </div>
            <div className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">AI Sales Analyst</h3>
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5 text-indigo-400" /> Grounded in sales data
            </span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-3 max-w-[85%] ${
              msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            }`}
          >
            <div
              className={`rounded-xl p-2.5 flex-shrink-0 ${
                msg.sender === "user"
                  ? "bg-indigo-600/10 text-indigo-400 border border-indigo-500/20"
                  : "bg-slate-800/80 text-slate-400 border border-white/5"
              }`}
            >
              {msg.sender === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            <div
              className={`rounded-2xl px-4 py-3 shadow-md ${
                msg.sender === "user"
                  ? "bg-indigo-600 border border-indigo-500 text-white rounded-tr-none"
                  : "bg-slate-950/40 border border-white/5 text-slate-200 rounded-tl-none"
              }`}
            >
              {msg.sender === "user" ? (
                <p className="text-sm leading-relaxed">{msg.text}</p>
              ) : (
                <div className="space-y-1">{renderMessageText(msg.text)}</div>
              )}
              <span className="text-[9px] text-slate-500 block text-right mt-1.5 font-medium">
                {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="flex gap-3 mr-auto max-w-[80%]">
            <div className="rounded-xl p-2.5 bg-slate-850 text-slate-400 border border-white/5 flex-shrink-0">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl rounded-tl-none bg-slate-950/40 border border-white/5 px-4 py-3 flex items-center justify-center">
              <div className="flex gap-1.5">
                <div className="h-2 w-2 rounded-full bg-slate-500 animate-bounce" />
                <div className="h-2 w-2 rounded-full bg-slate-500 animate-bounce [animation-delay:0.2s]" />
                <div className="h-2 w-2 rounded-full bg-slate-500 animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Suggested Pills */}
      {messages.length === 1 && (
        <div className="px-6 py-2 flex flex-wrap gap-2">
          {pills.map((pill) => (
            <button
              key={pill}
              onClick={() => handleSend(pill)}
              className="text-[11px] font-medium text-slate-400 bg-slate-950/40 border border-white/5 rounded-full px-3 py-1.5 hover:text-white hover:border-indigo-500/40 hover:bg-indigo-500/5 transition-all"
            >
              {pill}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="border-t border-white/10 px-6 py-4 flex gap-3 bg-slate-950/10"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about sales records..."
          disabled={loading}
          className="flex-1 rounded-xl border border-white/10 bg-slate-950/40 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white p-2.5 shadow-lg shadow-indigo-600/20 transition-all active:scale-95 disabled:opacity-50 disabled:shadow-none"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
