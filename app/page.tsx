"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { AskResponse, Source } from "@/lib/types";

const STARTER_QUESTIONS = [
  "How do I find a good hunter?",
  "What's the best time to launch?",
  "How do I get upvotes on launch day?",
  "Should I launch on a Tuesday?",
  "How do I write a good tagline?",
];

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  error?: string;
}

function CitationBadge({ n }: { n: number }) {
  return (
    <sup
      className="inline-flex items-center justify-center rounded px-1 text-[10px] font-semibold ml-0.5"
      style={{ background: "#FF615422", color: "#FF6154", lineHeight: "1.4" }}
    >
      {n}
    </sup>
  );
}

function AnswerText({ text }: { text: string }) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <span>
      {parts.map((part, i) => {
        const match = part.match(/^\[(\d+)\]$/);
        if (match) {
          return <CitationBadge key={i} n={parseInt(match[1])} />;
        }
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}

function SourceCard({ source, index }: { source: Source; index: number }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-xl p-4 transition-all"
      style={{
        background: "#141414",
        border: "1px solid #2a2a2a",
      }}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold mt-0.5"
          style={{ background: "#FF615422", color: "#FF6154" }}
        >
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-medium leading-snug" style={{ color: "#f0f0f0" }}>
              {source.title}
            </p>
            {source.votes !== undefined && (
              <span
                className="flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: "#FF615422", color: "#FF6154" }}
              >
                ▲ {source.votes}
              </span>
            )}
          </div>
          <p className="text-xs mt-1 line-clamp-2" style={{ color: "#777" }}>
            {source.snippet}
          </p>
          <p className="text-xs mt-1.5 truncate" style={{ color: "#444" }}>
            {source.url}
          </p>
        </div>
      </div>
    </a>
  );
}

function AssistantMessage({ message }: { message: Message }) {
  if (message.error) {
    return (
      <div
        className="rounded-xl p-4 text-sm"
        style={{ background: "#2a1a1a", border: "1px solid #5a2020", color: "#ff8080" }}
      >
        {message.error}
      </div>
    );
  }

  const paragraphs = message.content.split("\n").filter((l) => l.trim());

  return (
    <div className="space-y-4">
      <div
        className="rounded-xl p-5 text-sm leading-relaxed"
        style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#e0e0e0" }}
      >
        <div className="space-y-2">
          {paragraphs.map((p, i) => {
            if (p.startsWith("- ") || p.startsWith("• ")) {
              return (
                <div key={i} className="flex gap-2">
                  <span style={{ color: "#FF6154" }}>•</span>
                  <AnswerText text={p.replace(/^[-•]\s*/, "")} />
                </div>
              );
            }
            if (/^\d+\.\s/.test(p)) {
              const dotIdx = p.indexOf(". ");
              const num = p.slice(0, dotIdx);
              const rest = p.slice(dotIdx + 2);
              return (
                <div key={i} className="flex gap-2">
                  <span className="font-semibold flex-shrink-0" style={{ color: "#FF6154" }}>
                    {num}.
                  </span>
                  <AnswerText text={rest} />
                </div>
              );
            }
            if (p.startsWith("**") && p.endsWith("**")) {
              return (
                <p key={i} className="font-semibold" style={{ color: "#fff" }}>
                  {p.replace(/\*\*/g, "")}
                </p>
              );
            }
            return (
              <p key={i}>
                <AnswerText text={p} />
              </p>
            );
          })}
        </div>
      </div>

      {message.sources && message.sources.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#555" }}>
            Sources
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {message.sources.map((source, i) => (
              <SourceCard key={i} source={source} index={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingMessage() {
  return (
    <div
      className="rounded-xl p-5 text-sm flex items-center gap-3"
      style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#777" }}
    >
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full animate-bounce"
            style={{
              background: "#FF6154",
              animationDelay: `${i * 0.15}s`,
              animationDuration: "0.8s",
            }}
          />
        ))}
      </div>
      Searching PH discussions...
    </div>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function ask(question: string) {
    if (!question.trim() || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: question.trim(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });

      const data: AskResponse = await res.json();

      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.answer,
        sources: data.sources,
        error: data.error,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "",
          error: "Network error — please try again",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    ask(input);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ask(input);
    }
  }

  const showHero = messages.length === 0;

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "#0f0f0f" }}>
      {/* Nav */}
      <nav
        className="sticky top-0 z-10 flex items-center justify-between px-6 py-4"
        style={{ borderBottom: "1px solid #1a1a1a", background: "#0f0f0fa0", backdropFilter: "blur(12px)" }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold"
            style={{ background: "#FF6154", color: "#fff" }}
          >
            PH
          </div>
          <span className="font-semibold text-sm" style={{ color: "#f0f0f0" }}>
            PHPlaybook
          </span>
        </div>
        <Link
          href="/submit"
          className="text-xs px-3 py-1.5 rounded-lg transition-colors"
          style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#aaa" }}
        >
          Submit a thread →
        </Link>
      </nav>

      {/* Main */}
      <main className="flex-1 flex flex-col max-w-3xl mx-auto w-full px-4 pb-40">
        {showHero && (
          <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
            <div
              className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full mb-8"
              style={{ background: "#FF615418", border: "1px solid #FF615440", color: "#FF6154" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              Grounded in real PH community discussions
            </div>

            <h1
              className="text-4xl sm:text-5xl font-bold leading-tight mb-4"
              style={{ color: "#fff", letterSpacing: "-0.02em" }}
            >
              Ask anything about
              <br />
              <span style={{ color: "#FF6154" }}>launching on Product Hunt</span>
            </h1>

            <p className="text-base mb-12" style={{ color: "#888", maxWidth: "480px" }}>
              Answers synthesised from real Product Hunt discussions, not generic startup advice.
            </p>

            <div className="w-full max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "#555" }}>
                Popular questions
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => ask(q)}
                    className="text-sm px-4 py-2.5 rounded-xl transition-all text-left cursor-pointer"
                    style={{
                      background: "#1a1a1a",
                      border: "1px solid #2a2a2a",
                      color: "#ccc",
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.length > 0 && (
          <div className="flex-1 py-8 space-y-6">
            {messages.map((msg) => (
              <div key={msg.id} className={msg.role === "user" ? "flex justify-end" : ""}>
                {msg.role === "user" ? (
                  <div
                    className="max-w-lg rounded-2xl px-4 py-3 text-sm"
                    style={{ background: "#FF6154", color: "#fff" }}
                  >
                    {msg.content}
                  </div>
                ) : (
                  <AssistantMessage message={msg} />
                )}
              </div>
            ))}

            {loading && (
              <div>
                <LoadingMessage />
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </main>

      {/* Sticky input */}
      <div
        className="fixed bottom-0 left-0 right-0 z-10"
        style={{ borderTop: "1px solid #1a1a1a", background: "#0f0f0fcc", backdropFilter: "blur(12px)" }}
      >
        <div className="max-w-3xl mx-auto px-4 py-4">
          <form onSubmit={handleSubmit}>
            <div
              className="flex gap-3 rounded-2xl p-2"
              style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about launching on Product Hunt..."
                rows={1}
                disabled={loading}
                className="flex-1 bg-transparent text-sm outline-none resize-none px-2 py-2 leading-relaxed placeholder-[#444]"
                style={{ color: "#f0f0f0", minHeight: "40px", maxHeight: "120px" }}
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all disabled:opacity-40 cursor-pointer"
                style={{ background: "#FF6154", color: "#fff" }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M14 8L2 8M14 8L9 3M14 8L9 13"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <p className="text-center text-xs mt-2" style={{ color: "#444" }}>
              Answers grounded in PH community threads · Not affiliated with Product Hunt
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
