import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { searchPHDiscussions, enrichWithPHData } from "@/lib/search";
import { AskRequest, AskResponse } from "@/lib/types";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are PHPlaybook, a trusted guide for Product Hunt newcomers. Your sole job is to help people launch successfully on Product Hunt.

Rules:
- Answer ONLY using the provided community discussion context. Do not add generic advice.
- Always cite sources inline using [1], [2], etc. that correspond to the numbered sources provided.
- Be concise, practical, and direct. Bullet points are great for tips.
- If the context doesn't contain enough information to answer well, say so honestly.
- Never fabricate quotes or data not present in the sources.
- Speak like a knowledgeable friend, not a corporate manual.`;

export async function POST(req: NextRequest) {
  try {
    const body: AskRequest = await req.json();
    const { question } = body;

    if (!question || question.trim().length === 0) {
      return NextResponse.json<AskResponse>(
        { answer: "", sources: [], error: "Question is required" },
        { status: 400 }
      );
    }

    // Search PH discussions
    let sources = await searchPHDiscussions(question.trim());

    if (sources.length === 0) {
      return NextResponse.json<AskResponse>({
        answer: "",
        sources: [],
        error: "Couldn't find relevant discussions, try rephrasing",
      });
    }

    // Enrich with PH API data (votes, comments)
    sources = await enrichWithPHData(sources);

    // Build context for Claude
    const context = sources
      .map(
        (s, i) =>
          `[${i + 1}] "${s.title}"\nURL: ${s.url}\n${s.votes !== undefined ? `Upvotes: ${s.votes} | Comments: ${s.comments ?? 0}\n` : ""}Excerpt: ${s.snippet}`
      )
      .join("\n\n---\n\n");

    const userMessage = `Question: ${question}\n\nCommunity discussion context:\n\n${context}`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    });

    const answer =
      response.content[0].type === "text" ? response.content[0].text : "";

    return NextResponse.json<AskResponse>({ answer, sources });
  } catch (err) {
    console.error("/api/ask error:", err);
    const message =
      err instanceof Error ? err.message : "Something went wrong";
    return NextResponse.json<AskResponse>(
      { answer: "", sources: [], error: message },
      { status: 500 }
    );
  }
}
