import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CompanyResearch } from "../../types/research";
import type { CopilotConversation, CopilotMessage, CopilotReportEntry } from "../../types/chat";
import { companyKeyForReport, reportDisplayName } from "../../lib/research/company";

const SELECTED_KEY = "cinova.research.v1";
const COPILOT_KEY = "cinova.copilot.v1";
const MAX_STORED_MESSAGES = 80;

interface StoredCopilot {
  conversations: Record<string, CopilotConversation>;
  reportEntries: Record<string, CopilotReportEntry[]>;
}

interface ResearchContextValue {
  research: CompanyResearch | null;
  companyKey: string | null;
  setResearch: (report: CompanyResearch) => void;
  clearResearch: () => void;
  getConversation: (companyKey: string, companyName: string) => CopilotConversation;
  appendMessage: (companyKey: string, companyName: string, message: CopilotMessage) => void;
  updateMessage: (companyKey: string, messageId: string, patch: Partial<CopilotMessage>) => void;
  replaceConversationMessages: (companyKey: string, companyName: string, messages: CopilotMessage[]) => void;
  reportEntries: CopilotReportEntry[];
  addReportEntry: (companyKey: string, entry: CopilotReportEntry) => void;
  removeReportEntry: (companyKey: string, index: number) => void;
}

const ResearchContext = createContext<ResearchContextValue | null>(null);

function isStoredResearch(value: unknown): value is CompanyResearch {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.generatedAt === "string" &&
    typeof record.identity === "object" &&
    record.identity !== null &&
    Array.isArray(record.sources) &&
    Array.isArray(record.evidenceChunks)
  );
}

function loadStoredResearch(): CompanyResearch | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SELECTED_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isStoredResearch(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function loadStoredCopilot(): StoredCopilot {
  if (typeof window === "undefined") return { conversations: {}, reportEntries: {} };
  try {
    const raw = window.localStorage.getItem(COPILOT_KEY);
    if (!raw) return { conversations: {}, reportEntries: {} };
    const parsed = JSON.parse(raw) as Partial<StoredCopilot>;
    return {
      conversations: typeof parsed.conversations === "object" && parsed.conversations !== null ? parsed.conversations : {},
      reportEntries: typeof parsed.reportEntries === "object" && parsed.reportEntries !== null ? parsed.reportEntries : {},
    };
  } catch {
    return { conversations: {}, reportEntries: {} };
  }
}

export function ResearchProvider({ children }: { children: ReactNode }) {
  const [research, setResearchState] = useState<CompanyResearch | null>(loadStoredResearch);
  const [copilot, setCopilot] = useState<StoredCopilot>(loadStoredCopilot);

  // Persist the selected report for the browser session only.
  useEffect(() => {
    try {
      if (research) window.sessionStorage.setItem(SELECTED_KEY, JSON.stringify(research));
      else window.sessionStorage.removeItem(SELECTED_KEY);
    } catch {
      // Storage may be full or unavailable; the app still works in memory.
    }
  }, [research]);

  // Persist company-scoped conversations in localStorage.
  useEffect(() => {
    try {
      window.localStorage.setItem(COPILOT_KEY, JSON.stringify(copilot));
    } catch {
      // Ignore quota errors.
    }
  }, [copilot]);

  const setResearch = useCallback((report: CompanyResearch) => {
    setResearchState(report);
  }, []);

  const clearResearch = useCallback(() => {
    setResearchState(null);
  }, []);

  const getConversation = useCallback(
    (companyKey: string, companyName: string): CopilotConversation => {
      const existing = copilot.conversations[companyKey];
      if (existing) return existing;
      const now = new Date().toISOString();
      return { companyKey, companyName, messages: [], createdAt: now, updatedAt: now };
    },
    [copilot.conversations],
  );

  const appendMessage = useCallback((companyKey: string, companyName: string, message: CopilotMessage) => {
    setCopilot((current) => {
      const now = new Date().toISOString();
      const existing = current.conversations[companyKey];
      const base: CopilotConversation =
        existing ?? { companyKey, companyName, messages: [], createdAt: now, updatedAt: now };
      const messages = [...base.messages, message].slice(-MAX_STORED_MESSAGES);
      return {
        ...current,
        conversations: {
          ...current.conversations,
          [companyKey]: { ...base, companyName, messages, updatedAt: now },
        },
      };
    });
  }, []);

  const updateMessage = useCallback((companyKey: string, messageId: string, patch: Partial<CopilotMessage>) => {
    setCopilot((current) => {
      const existing = current.conversations[companyKey];
      if (!existing) return current;
      const messages = existing.messages.map((message) =>
        message.id === messageId ? { ...message, ...patch } : message,
      );
      return {
        ...current,
        conversations: {
          ...current.conversations,
          [companyKey]: { ...existing, messages, updatedAt: new Date().toISOString() },
        },
      };
    });
  }, []);

  const replaceConversationMessages = useCallback(
    (companyKey: string, companyName: string, messages: CopilotMessage[]) => {
      setCopilot((current) => {
        const now = new Date().toISOString();
        const existing = current.conversations[companyKey];
        const base: CopilotConversation =
          existing ?? { companyKey, companyName, messages: [], createdAt: now, updatedAt: now };
        return {
          ...current,
          conversations: {
            ...current.conversations,
            [companyKey]: { ...base, messages, updatedAt: now },
          },
        };
      });
    },
    [],
  );

  const addReportEntry = useCallback((companyKey: string, entry: CopilotReportEntry) => {
    setCopilot((current) => {
      const existing = current.reportEntries[companyKey] ?? [];
      const duplicate = existing.some(
        (item) => item.question === entry.question && item.answer === entry.answer,
      );
      if (duplicate) return current;
      return {
        ...current,
        reportEntries: { ...current.reportEntries, [companyKey]: [...existing, entry] },
      };
    });
  }, []);

  const removeReportEntry = useCallback((companyKey: string, index: number) => {
    setCopilot((current) => {
      const existing = current.reportEntries[companyKey] ?? [];
      return {
        ...current,
        reportEntries: {
          ...current.reportEntries,
          [companyKey]: existing.filter((_, itemIndex) => itemIndex !== index),
        },
      };
    });
  }, []);

  const companyKey = useMemo(() => (research ? companyKeyForReport(research) : null), [research]);
  const reportEntries = useMemo(
    () => (companyKey ? copilot.reportEntries[companyKey] ?? [] : []),
    [companyKey, copilot.reportEntries],
  );

  const value: ResearchContextValue = {
    research,
    companyKey,
    setResearch,
    clearResearch,
    getConversation,
    appendMessage,
    updateMessage,
    replaceConversationMessages,
    reportEntries,
    addReportEntry,
    removeReportEntry,
  };

  return <ResearchContext.Provider value={value}>{children}</ResearchContext.Provider>;
}

export function useResearch(): ResearchContextValue {
  const context = useContext(ResearchContext);
  if (!context) throw new Error("useResearch must be used inside ResearchProvider.");
  return context;
}

/** Convenience helper used by the Copilot when a report exists. */
export function conversationForReport(
  research: CompanyResearch,
  getConversation: ResearchContextValue["getConversation"],
): CopilotConversation {
  return getConversation(companyKeyForReport(research), reportDisplayName(research));
}
