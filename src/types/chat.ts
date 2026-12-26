import type { ApiErrorBody, EvidenceChunk } from "./research";

export interface ChatSource {
  id: string;
  title: string;
  url: string | null;
  date: string | null;
  kind: string | null;
}

export interface CopilotMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
  createdAt: string;
  /** True when the user added this answer to the company PDF report. */
  addedToReport?: boolean;
  /** True while the assistant answer is being generated. */
  pending?: boolean;
  /** Set when this turn failed (the UI shows a friendly error under the message). */
  error?: string | null;
}

export interface CopilotConversation {
  /** Key that ties the conversation to one company profile. */
  companyKey: string;
  companyName: string;
  messages: CopilotMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  companyKey: string;
  companyName: string;
  question: string;
  history: ChatHistoryTurn[];
  chunks: EvidenceChunk[];
}

export interface ChatResponse {
  ok: true;
  answer: string;
  sources: ChatSource[];
  usedChunkIds: string[];
  model: string | null;
}

export type ChatApiResponse = ChatResponse | ApiErrorBody;

/** One question/answer pair the user chose to add to the company PDF report. */
export interface CopilotReportEntry {
  question: string;
  answer: string;
  sources: ChatSource[];
  createdAt: string;
}
