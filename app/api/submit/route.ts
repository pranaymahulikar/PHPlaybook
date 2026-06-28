import { NextRequest, NextResponse } from "next/server";
import { writeFile, readFile } from "fs/promises";
import path from "path";
import { SubmitRequest, SubmitResponse } from "@/lib/types";

const SUBMISSIONS_PATH = path.join(process.cwd(), "submissions.json");

interface Submission {
  url: string;
  topic: string;
  submittedAt: string;
}

async function readSubmissions(): Promise<Submission[]> {
  try {
    const content = await readFile(SUBMISSIONS_PATH, "utf-8");
    return JSON.parse(content);
  } catch {
    return [];
  }
}

async function writeSubmissions(submissions: Submission[]): Promise<void> {
  await writeFile(SUBMISSIONS_PATH, JSON.stringify(submissions, null, 2), "utf-8");
}

function isValidPHUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "www.producthunt.com" || parsed.hostname === "producthunt.com";
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: SubmitRequest = await req.json();
    const { url, topic } = body;

    if (!url || !topic) {
      return NextResponse.json<SubmitResponse>(
        { success: false, message: "URL and topic are required" },
        { status: 400 }
      );
    }

    if (!isValidPHUrl(url)) {
      return NextResponse.json<SubmitResponse>(
        { success: false, message: "Please enter a valid Product Hunt URL" },
        { status: 400 }
      );
    }

    const submissions = await readSubmissions();
    const alreadyExists = submissions.some((s) => s.url === url);

    if (alreadyExists) {
      return NextResponse.json<SubmitResponse>({
        success: true,
        message: "This thread has already been submitted — thanks!",
      });
    }

    submissions.push({ url, topic, submittedAt: new Date().toISOString() });
    await writeSubmissions(submissions);

    return NextResponse.json<SubmitResponse>({
      success: true,
      message: "Thanks! We'll review and add this to the knowledge base",
    });
  } catch (err) {
    console.error("/api/submit error:", err);
    return NextResponse.json<SubmitResponse>(
      { success: false, message: "Something went wrong, please try again" },
      { status: 500 }
    );
  }
}
