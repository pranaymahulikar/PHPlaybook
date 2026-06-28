export interface Source {
  title: string;
  url: string;
  snippet: string;
  votes?: number;
  comments?: number;
}

export interface AskRequest {
  question: string;
}

export interface AskResponse {
  answer: string;
  sources: Source[];
  error?: string;
}

export interface SubmitRequest {
  url: string;
  topic: string;
}

export interface SubmitResponse {
  success: boolean;
  message: string;
}

export type Topic =
  | "Hunters"
  | "Launch timing"
  | "Upvotes"
  | "Taglines"
  | "Mistakes"
  | "Strategy"
  | "Other";

export const TOPIC_OPTIONS: Topic[] = [
  "Hunters",
  "Launch timing",
  "Upvotes",
  "Taglines",
  "Mistakes",
  "Strategy",
  "Other",
];
