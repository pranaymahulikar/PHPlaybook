"use client";

import { useState } from "react";
import Link from "next/link";
import { TOPIC_OPTIONS, SubmitResponse } from "@/lib/types";

export default function SubmitPage() {
  const [url, setUrl] = useState("");
  const [topic, setTopic] = useState(TOPIC_OPTIONS[0]);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || status === "loading") return;

    setStatus("loading");

    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), topic }),
      });

      const data: SubmitResponse = await res.json();

      if (data.success) {
        setStatus("success");
        setMessage(data.message);
        setUrl("");
      } else {
        setStatus("error");
        setMessage(data.message);
      }
    } catch {
      setStatus("error");
      setMessage("Network error — please try again");
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#0f0f0f" }}>
      {/* Nav */}
      <nav
        className="flex items-center justify-between px-6 py-4"
        style={{ borderBottom: "1px solid #1a1a1a" }}
      >
        <Link href="/" className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold"
            style={{ background: "#FF6154", color: "#fff" }}
          >
            PH
          </div>
          <span className="font-semibold text-sm" style={{ color: "#f0f0f0" }}>
            PHPlaybook
          </span>
        </Link>
        <Link
          href="/"
          className="text-xs px-3 py-1.5 rounded-lg transition-colors"
          style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#aaa" }}
        >
          ← Back to chat
        </Link>
      </nav>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg">
          <div className="mb-8">
            <div
              className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full mb-6"
              style={{ background: "#FF615418", border: "1px solid #FF615440", color: "#FF6154" }}
            >
              Community contributions
            </div>
            <h1
              className="text-3xl font-bold mb-3"
              style={{ color: "#fff", letterSpacing: "-0.02em" }}
            >
              Submit a PH thread
            </h1>
            <p className="text-sm" style={{ color: "#888" }}>
              Found a great Product Hunt discussion? Share it and we&apos;ll add it to the
              knowledge base so future founders can benefit.
            </p>
          </div>

          {status === "success" ? (
            <div
              className="rounded-2xl p-8 text-center"
              style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl"
                style={{ background: "#FF615422" }}
              >
                🎉
              </div>
              <h2 className="font-semibold text-lg mb-2" style={{ color: "#fff" }}>
                Thread submitted!
              </h2>
              <p className="text-sm mb-6" style={{ color: "#888" }}>
                {message}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => {
                    setStatus("idle");
                    setMessage("");
                  }}
                  className="text-sm px-4 py-2 rounded-xl cursor-pointer"
                  style={{ background: "#2a2a2a", color: "#ccc", border: "1px solid #333" }}
                >
                  Submit another
                </button>
                <Link
                  href="/"
                  className="text-sm px-4 py-2 rounded-xl"
                  style={{ background: "#FF6154", color: "#fff" }}
                >
                  Ask a question →
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl p-6 space-y-5"
              style={{ background: "#1a1a1a", border: "1px solid #2a2a2a" }}
            >
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#777" }}>
                  Product Hunt thread URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.producthunt.com/discussions/..."
                  required
                  className="w-full text-sm px-4 py-3 rounded-xl outline-none transition-all"
                  style={{
                    background: "#0f0f0f",
                    border: "1px solid #333",
                    color: "#f0f0f0",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "#FF6154")}
                  onBlur={(e) => (e.target.style.borderColor = "#333")}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#777" }}>
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value as typeof topic)}
                  className="w-full text-sm px-4 py-3 rounded-xl outline-none cursor-pointer"
                  style={{
                    background: "#0f0f0f",
                    border: "1px solid #333",
                    color: "#f0f0f0",
                  }}
                >
                  {TOPIC_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {status === "error" && (
                <div
                  className="rounded-xl px-4 py-3 text-sm"
                  style={{ background: "#2a1a1a", border: "1px solid #5a2020", color: "#ff8080" }}
                >
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={!url.trim() || status === "loading"}
                className="w-full py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 cursor-pointer"
                style={{ background: "#FF6154", color: "#fff" }}
              >
                {status === "loading" ? "Submitting..." : "Submit thread"}
              </button>
            </form>
          )}

          <p className="text-center text-xs mt-6" style={{ color: "#444" }}>
            We review all submissions before adding them to the knowledge base.
            <br />
            Only Product Hunt URLs are accepted.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 flex items-center justify-center gap-4 text-xs" style={{ color: "#444" }}>
        <span>Built from PH community wisdom</span>
        <span>·</span>
        <Link href="/submit" className="hover:underline" style={{ color: "#666" }}>
          Submit a thread
        </Link>
        <span>·</span>
        <span>Open source</span>
      </footer>
    </div>
  );
}
