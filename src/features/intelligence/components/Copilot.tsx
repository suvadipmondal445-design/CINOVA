import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  BookPlus,
  ExternalLink,
  FileDown,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ComicBadge,
  ComicPanel,
  CopyButton,
  Spinner,
  Textarea,
  useToast,
} from "@devbrock/comic-ui";
import type { CompanyResearch } from "../../../types/research";
import type { CopilotMessage } from "../../../types/chat";
import { ApiClientError, requestCopilotAnswer } from "../../../lib/research/api-client";
import { companyKeyForReport, reportDisplayName } from "../../../lib/research/company";
import { downloadCopilotConversationPdf } from "../../../lib/pdf/copilot-pdf";
import { formatDateTime } from "../../../lib/validation";
import { useResearch } from "../ResearchContext";

export const SUGGESTED_QUESTIONS = [
  "What does this company do?",
  "Who founded the company?",
  "Who are its current directors?",
  "What products and services does it offer?",
  "How has its revenue changed over the last five years?",
  "Is the company profitable?",
  "What are its major business activities?",
  "Has the company undergone any major changes?",
  "What are its latest available filings?",
  "Explain its annual report in simple English.",
  "What risks can be identified from its available financial information?",
  "Summarise the company's history.",
];

const FOLLOW_UP_QUESTIONS = [
  "Summarise the company's history.",
  "What risks can be identified from the available financial information?",
  "What are its latest available filings?",
  "Explain its annual report in simple English.",
];

function makeId(): string {
  return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

interface CopilotProps {
  report: CompanyResearch;
}

export function Copilot({ report }: CopilotProps) {
  const {
    getConversation,
    appendMessage,
    updateMessage,
    replaceConversationMessages,
    addReportEntry,
  } = useResearch();
  const { toast } = useToast();

  const companyName = reportDisplayName(report);
  const key = companyKeyForReport(report);
  const conversation = getConversation(key, companyName);
  const messages = conversation.messages;
  const aiEnabled = report.aiAvailable;

  const [draft, setDraft] = useState("");
  const [sendingAnswer, setSendingAnswer] = useState(false);
  const [exporting, setExporting] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const previousKeyRef = useRef<string | null>(null);

  const completedMessages = messages.filter((message) => !message.pending && !message.error && message.content.trim());

  // Scroll to the latest message.
  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length, sendingAnswer]);

  // Abort any in-flight request on unmount.
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  // Tell the user clearly when the company context changes.
  useEffect(() => {
    if (previousKeyRef.current && previousKeyRef.current !== key) {
      toast({
        title: "New company conversation",
        description: `CINOVA Copilot now uses the evidence for ${companyName}. Other companies' conversations stay saved separately.`,
      });
    }
    previousKeyRef.current = key;
  }, [key, companyName, toast]);

  async function sendQuestion(text: string) {
    const question = text.trim();
    if (!question || sendingAnswer) return;
    if (!aiEnabled) {
      toast({
        title: "CINOVA Copilot is unavailable",
        description: "The AI service is not configured on the server. The CIN & LLPIN decoder still works without AI.",
        variant: "destructive",
      });
      return;
    }
    if (question.length > 2000) {
      toast({
        title: "Question is too long",
        description: "Keep each question under 2,000 characters.",
        variant: "destructive",
      });
      return;
    }

    // Conversation history for context: last 8 completed turns of this company only.
    const history = getConversation(key, companyName)
      .messages.filter((message) => !message.pending && !message.error && message.content.trim())
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content }));

    const now = new Date().toISOString();
    const assistantId = makeId();

    appendMessage(key, companyName, {
      id: makeId(),
      role: "user",
      content: question,
      createdAt: now,
    });
    appendMessage(key, companyName, {
      id: assistantId,
      role: "assistant",
      content: "",
      pending: true,
      createdAt: now,
    });

    setDraft("");
    setSendingAnswer(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await requestCopilotAnswer(
        {
          companyKey: key,
          companyName,
          question,
          history,
          chunks: report.evidenceChunks,
        },
        controller.signal,
      );
      updateMessage(key, assistantId, {
        content: response.answer,
        sources: response.sources,
        pending: false,
        error: null,
      });
    } catch (caught) {
      if (caught instanceof Error && caught.name === "AbortError") return;
      const message =
        caught instanceof ApiClientError
          ? caught.message
          : "CINOVA Copilot could not answer right now. Please try again.";
      updateMessage(key, assistantId, { pending: false, content: "", error: message });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setSendingAnswer(false);
    }
  }

  function startNewConversation() {
    abortRef.current?.abort();
    replaceConversationMessages(key, companyName, []);
    setSendingAnswer(false);
    setDraft("");
    toast({
      title: "New conversation started",
      description: `CINOVA Copilot will use fresh context for ${companyName}.`,
    });
  }

  function clearConversation() {
    abortRef.current?.abort();
    replaceConversationMessages(key, companyName, []);
    setSendingAnswer(false);
    setDraft("");
    toast({
      title: "Conversation cleared",
      description: `Messages for ${companyName} were removed from this browser.`,
    });
  }

  async function exportConversation() {
    if (completedMessages.length === 0) {
      toast({
        title: "No conversation to export",
        description: "Ask CINOVA Copilot at least one question first.",
        variant: "destructive",
      });
      return;
    }
    setExporting(true);
    await new Promise((resolve) => window.setTimeout(resolve, 30));
    try {
      const { filename, pages } = downloadCopilotConversationPdf({
        companyName,
        identifier: report.identity.cin ?? report.identity.llpin ?? report.decode?.normalized ?? null,
        messages,
      });
      toast({
        title: "Conversation PDF downloaded",
        description: `${filename} · ${pages} page${pages === 1 ? "" : "s"}.`,
      });
    } catch (caught) {
      toast({
        title: "Export failed",
        description: caught instanceof Error ? caught.message : "Could not create the PDF.",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  }

  function addAnswerToReport(message: CopilotMessage) {
    if (!message.content.trim()) return;
    const index = messages.findIndex((item) => item.id === message.id);
    let question = "";
    for (let i = index - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        question = messages[i].content;
        break;
      }
    }
    addReportEntry(key, {
      question: question || `About ${companyName}`,
      answer: message.content,
      sources: message.sources ?? [],
      createdAt: message.createdAt,
    });
    updateMessage(key, message.id, { addedToReport: true });
    toast({
      title: "Added to report",
      description: "This answer will be included in the company PDF report.",
    });
  }

  const suggestions = messages.length === 0 ? SUGGESTED_QUESTIONS : FOLLOW_UP_QUESTIONS;

  return (
    <ComicPanel variant="thick" headerLabel="CINOVA Copilot" className="bg-card">
      <div className="flex h-[640px] flex-col xl:h-[calc(100vh-11rem)] xl:min-h-[540px]">
        {/* Header */}
        <div className="border-b-3 border-ink pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="flex items-center gap-2 font-display text-2xl uppercase tracking-wide">
                <Bot className="h-5 w-5 shrink-0" aria-hidden="true" /> CINOVA Copilot
              </h3>
              <p className="font-body text-xs font-semibold text-muted-foreground">
                Your AI-powered corporate research assistant.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={startNewConversation}
                disabled={sendingAnswer || messages.length === 0}
                title="Start a new conversation for this company"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" /> New chat
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearConversation}
                disabled={sendingAnswer || messages.length === 0}
                title="Remove all messages for this company"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Clear
              </Button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <ComicBadge variant="default" color="secondary" iconBefore={<Sparkles aria-hidden="true" />}>
              Context: {companyName}
            </ComicBadge>
            {report.evidenceChunks.length > 0 && (
              <span className="font-body text-[11px] font-semibold text-muted-foreground">
                {report.evidenceChunks.length} evidence chunk{report.evidenceChunks.length === 1 ? "" : "s"} indexed
              </span>
            )}
          </div>
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="cinova-no-scrollbar min-h-0 flex-1 scroll-smooth space-y-4 overflow-y-auto py-3 pr-1"
          aria-live="polite"
          aria-label="Copilot conversation"
        >
          {!aiEnabled && (
            <Alert className="rounded-none border-2 border-ink bg-hero-yellow/30">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Copilot is unavailable without an AI key</AlertTitle>
              <AlertDescription className="text-xs">
                This report was created without AI research because the AI service is not configured on the
                server. The CIN &amp; LLPIN decoder works fully without AI. Add the AI service key in the server
                environment variables to enable Copilot.
              </AlertDescription>
            </Alert>
          )}

          {messages.length === 0 && (
            <div className="space-y-3">
              <div className="flex gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-yellow shadow-panel">
                  <Bot className="h-4 w-4 text-[#0d0d0d]" aria-hidden="true" />
                </span>
                <div className="cinova-msg-bot border-2 border-ink bg-background px-3 py-2.5 font-body text-sm shadow-panel">
                  <p className="font-bold">Ask me about {companyName}.</p>
                  <p className="mt-1 text-muted-foreground">
                    I answer from this company&apos;s retrieved evidence, cite the sources I used and tell you
                    clearly when something cannot be verified.
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Suggested questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((question, index) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => void sendQuestion(question)}
                      disabled={!aiEnabled || sendingAnswer}
                      className="cinova-chip cinova-enter border-2 border-ink bg-card px-2 py-1.5 text-left font-body text-xs font-semibold shadow-panel hover:bg-hero-yellow hover:text-[#0d0d0d] disabled:cursor-not-allowed disabled:opacity-50"
                      style={{ animationDelay: `${index * 35}ms` }}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map((message) => {
            if (message.role === "user") {
              return (
                <div key={message.id} className="flex justify-end">
                  <div className="cinova-msg-user max-w-[88%] border-3 border-ink bg-hero-blue px-3 py-2 font-body text-sm font-medium text-white shadow-panel">
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-white/70">
                      You · {formatDateTime(message.createdAt)}
                    </p>
                  </div>
                </div>
              );
            }

            if (message.pending) {
              return (
                <div key={message.id} className="cinova-msg-bot flex gap-2.5" role="status" aria-label="Copilot is typing">
                  <span className="cinova-bob flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-yellow shadow-panel">
                    <Bot className="h-4 w-4 text-[#0d0d0d]" aria-hidden="true" />
                  </span>
                  <div className="flex items-center gap-2 border-2 border-ink bg-background px-3 py-2.5 shadow-panel">
                    <span className="flex items-end gap-1" aria-hidden="true">
                      <span className="cinova-typing-dot h-2 w-2 rounded-full bg-ink" />
                      <span className="cinova-typing-dot h-2 w-2 rounded-full bg-ink" />
                      <span className="cinova-typing-dot h-2 w-2 rounded-full bg-ink" />
                    </span>
                    <span className="font-body text-xs font-semibold text-muted-foreground">
                      Copilot is reading the evidence…
                    </span>
                  </div>
                </div>
              );
            }

            if (message.error) {
              return (
                <div key={message.id} className="cinova-msg-bot flex gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-red text-white shadow-panel">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 border-2 border-destructive bg-destructive/10 px-3 py-2.5 font-body text-sm">
                    <p className="font-bold text-destructive">CINOVA Copilot could not answer</p>
                    <p className="mt-1">{message.error}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Ask again in a moment, or check that the AI service is configured on the server. The decoder
                      is not affected.
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div key={message.id} className="cinova-msg-bot flex gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-hero-yellow shadow-panel">
                  <Bot className="h-4 w-4 text-[#0d0d0d]" aria-hidden="true" />
                </span>
                <div className="min-w-0 max-w-[92%] space-y-2">
                  <div className="border-2 border-ink bg-background px-3 py-2.5 shadow-panel">
                    <p className="whitespace-pre-wrap break-words font-body text-sm leading-relaxed">
                      {message.content}
                    </p>
                    {message.sources && message.sources.length > 0 && (
                      <div className="mt-2 border-t-2 border-dashed border-ink/40 pt-2">
                        <p className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Sources used for this answer
                        </p>
                        <ul className="mt-1 space-y-1">
                          {message.sources.map((source) => (
                            <li key={source.id} className="font-body text-[11px] leading-snug">
                              {source.url ? (
                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="inline-flex items-start gap-1 break-all font-semibold underline underline-offset-2"
                                >
                                  <span className="cinova-mono">[{source.id}]</span>
                                  {source.title}
                                  <ExternalLink className="mt-0.5 h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                </a>
                              ) : (
                                <span className="break-words">
                                  <span className="cinova-mono font-semibold">[{source.id}]</span> {source.title}
                                </span>
                              )}
                              {source.date && <span className="text-muted-foreground"> · {source.date}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <CopyButton
                      text={message.content}
                      variant="outline"
                      size="sm"
                      successMessage="Answer copied"
                      aria-label="Copy Copilot answer"
                    >
                      Copy
                    </CopyButton>
                    <Button
                      type="button"
                      variant={message.addedToReport ? "impact" : "outline"}
                      size="sm"
                      onClick={() => addAnswerToReport(message)}
                      disabled={message.addedToReport === true}
                      title="Add this answer to the company PDF report"
                    >
                      <BookPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      {message.addedToReport ? "Added to report" : "Add answer to report"}
                    </Button>
                    <span className="font-body text-[10px] text-muted-foreground">
                      {formatDateTime(message.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Follow-up suggestions */}
        {messages.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto border-t-2 border-dashed border-ink py-2">
            {suggestions.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => void sendQuestion(question)}
                disabled={!aiEnabled || sendingAnswer}
                className="cinova-chip shrink-0 border-2 border-ink bg-card px-2 py-1 font-body text-[11px] font-semibold shadow-panel hover:bg-hero-yellow hover:text-[#0d0d0d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="border-t-3 border-ink pt-3">
          <div className="flex items-end gap-2">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void sendQuestion(draft);
                }
              }}
              placeholder={aiEnabled ? `Ask about ${companyName}…` : "Copilot needs an AI key on the server"}
              aria-label="Message CINOVA Copilot"
              rows={2}
              maxLength={2000}
              disabled={!aiEnabled || sendingAnswer}
              className="min-h-[64px] flex-1 resize-none rounded-none border-2 border-ink bg-background text-base focus-visible:ring-ink"
            />
            <Button
              type="button"
              variant="hero"
              size="lg"
              onClick={() => void sendQuestion(draft)}
              disabled={!aiEnabled || sendingAnswer || !draft.trim()}
              aria-label="Send question to CINOVA Copilot"
              className="h-[64px] px-4"
            >
              {sendingAnswer ? <Spinner size={18} /> : <Send className="h-4 w-4" aria-hidden="true" />}
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="font-body text-[10px] text-muted-foreground">
              Enter to send · Shift+Enter for a new line · Company-specific conversation
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void exportConversation()}
              disabled={exporting || completedMessages.length === 0}
            >
              {exporting ? <Spinner size={14} /> : <FileDown className="h-3.5 w-3.5" aria-hidden="true" />}
              {exporting ? "Exporting…" : "Export conversation as PDF"}
            </Button>
          </div>
        </div>
      </div>
    </ComicPanel>
  );
}
