import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Globe2,
  Loader2,
  RotateCcw,
  ScanSearch,
  Telescope,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Checkbox,
  ComicBadge,
  ComicPanel,
  Input,
  Spinner,
  Textarea,
  useToast,
} from "@devbrock/comic-ui";
import { ApiClientError, requestResearch } from "../../../lib/research/api-client";
import { decodeIdentifier, looksLikeIdentifier, normalizeIdentifier } from "../../../lib/validation";
import { useResearch } from "../ResearchContext";
import type { CompanyResearch } from "../../../types/research";

interface SearchPanelProps {
  initialQuery?: string;
  onComplete?: (report: CompanyResearch) => void;
}

interface UploadedDoc {
  id: string;
  name: string;
  text: string;
}

const MAX_FILES = 5;
const MAX_FILE_CHARS = 100_000;
const MAX_TOTAL_CHARS = 220_000;
const MAX_SUPPLIED_TEXT = 150_000;
const ACCEPTED_EXTENSIONS = [".txt", ".md", ".markdown", ".csv", ".json"];

function formatNumber(value: number): string {
  return value.toLocaleString("en-IN");
}

function stageMessage(mode: "web" | "supplied", seconds: number): string {
  if (mode === "supplied") {
    if (seconds < 4) return "Reading your documents…";
    if (seconds < 12) return "Extracting identity, business and financial facts…";
    return "Attaching sources and building the report…";
  }
  if (seconds < 4) return "Resolving company name from CIN / LLPIN…";
  if (seconds < 10) return "Searching identity, business, financials, directors & filings…";
  if (seconds < 18) return "Checking missing sections with targeted follow-up searches…";
  return "Analysing all findings with AI and building the report…";
}

function errorTitle(error: ApiClientError): string {
  switch (error.code) {
    case "ai_unavailable":
      return "AI service is not configured on the server";
    case "rate_limited":
      return "The AI service is busy";
    case "timeout":
      return "Research took too long";
    case "network_error":
      return "Network problem";
    case "bad_request":
      return "Check your research inputs";
    default:
      return "Research unavailable";
  }
}

function errorHint(error: ApiClientError): string {
  switch (error.code) {
    case "ai_unavailable":
      return "The CIN & LLPIN decoder still works without AI. To enable company research and CINOVA Copilot, add the AI service key to the server environment variables.";
    case "rate_limited":
      return "The AI service limit is reached. Wait as shown above, then press Retry. The decoder is not affected.";
    case "timeout":
      return "Public sources can be slow. Press Retry, or switch to “My documents only” and supply a company document.";
    case "network_error":
      return "Check your connection and press Retry.";
    default:
      return "Press Retry, or use the decoder, which works without AI.";
  }
}

export function SearchPanel({ initialQuery = "", onComplete }: SearchPanelProps) {
  const { setResearch } = useResearch();
  const { toast } = useToast();

  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<"web" | "supplied">("web");
  const [suppliedText, setSuppliedText] = useState("");
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<ApiClientError | Error | null>(null);
  const [fileMessage, setFileMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const decodePreview = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || !looksLikeIdentifier(trimmed)) return null;
    return decodeIdentifier(normalizeIdentifier(trimmed), 1);
  }, [query]);

  const hasDocuments = documents.length > 0 || suppliedText.trim().length > 0;
  const totalDocChars = documents.reduce((sum, doc) => sum + doc.text.length, 0) + suppliedText.trim().length;

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      setFileMessage(null);
      const incoming = Array.from(fileList);
      const nextDocs: UploadedDoc[] = [...documents];
      const messages: string[] = [];

      for (const file of incoming) {
        if (nextDocs.length >= MAX_FILES) {
          messages.push(`Only ${MAX_FILES} documents can be added.`);
          break;
        }
        const lowerName = file.name.toLowerCase();
        const extensionOk = ACCEPTED_EXTENSIONS.some((extension) => lowerName.endsWith(extension));
        if (!extensionOk) {
          messages.push(`“${file.name}” is not a supported text file (.txt, .md, .csv, .json).`);
          continue;
        }
        if (file.size > 1_500_000) {
          messages.push(`“${file.name}” is larger than 1.5 MB. Paste the relevant text instead.`);
          continue;
        }
        try {
          const text = await file.text();
          const cleaned = text.trim();
          if (!cleaned) {
            messages.push(`“${file.name}” is empty.`);
            continue;
          }
          const currentTotal = nextDocs.reduce((sum, doc) => sum + doc.text.length, 0) + suppliedText.trim().length;
          const allowance = MAX_TOTAL_CHARS - currentTotal;
          if (allowance <= 0) {
            messages.push("Document text limit reached. Remove a document or shorten the pasted text.");
            break;
          }
          const capped = cleaned.slice(0, Math.min(MAX_FILE_CHARS, allowance));
          if (capped.length < cleaned.length) {
            messages.push(`“${file.name}” was shortened to fit the text limit.`);
          }
          nextDocs.push({ id: `${file.name}-${Date.now()}-${nextDocs.length}`, name: file.name, text: capped });
        } catch {
          messages.push(`“${file.name}” could not be read.`);
        }
      }

      setDocuments(nextDocs);
      if (messages.length > 0) setFileMessage(messages.join(" "));
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [documents, suppliedText],
  );

  function removeDocument(id: string) {
    setDocuments((current) => current.filter((doc) => doc.id !== id));
  }

  function resetForm() {
    abortRef.current?.abort();
    setQuery("");
    setSuppliedText("");
    setDocuments([]);
    setConsent(false);
    setError(null);
    setFileMessage(null);
  }

  async function startResearch() {
    setError(null);
    const trimmedQuery = query.trim();
    const trimmedText = suppliedText.trim();
    const hasInput = documents.length > 0 || trimmedText.length > 0;

    if (mode === "supplied" && !hasInput) {
      setError(new Error("Add a document or paste company information to analyse in document-only mode."));
      return;
    }
    if (mode === "web" && !trimmedQuery && !hasInput) {
      setError(new Error("Enter a company name, CIN or LLPIN — or add company documents / information."));
      return;
    }
    if (hasInput && !consent) {
      setError(new Error("Please tick the consent box before sending supplied documents to the AI service for analysis."));
      return;
    }
    if (trimmedText.length > MAX_SUPPLIED_TEXT) {
      setError(new Error(`Pasted text is too long (${formatNumber(trimmedText.length)} characters). Keep it under ${formatNumber(MAX_SUPPLIED_TEXT)} characters.`));
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setElapsed(0);
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => setElapsed((value) => value + 1), 1000);

    try {
      const response = await requestResearch(
        {
          query: trimmedQuery || documents[0]?.name || "Supplied company information",
          mode,
          suppliedText: trimmedText || undefined,
          documents: documents.map((doc) => ({ name: doc.name, text: doc.text })),
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setResearch(response.report);
      toast({
        title: "Research ready",
        description: response.notice ?? `Report generated for ${trimmedQuery || documents[0]?.name || "the supplied information"}.`,
      });
      onComplete?.(response.report);
    } catch (caught) {
      if (caught instanceof Error && caught.name === "AbortError") return;
      const apiError =
        caught instanceof ApiClientError
          ? caught
          : new ApiClientError("Research could not be completed. Please try again.", "unknown_error", 0);
      setError(apiError);
      toast({
        title: errorTitle(apiError),
        description: apiError.message,
        variant: "destructive",
      });
    } finally {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setLoading(false);
    }
  }

  const submitDisabled =
    loading ||
    (mode === "supplied" ? !hasDocuments : !query.trim() && !hasDocuments);

  const errorMessage = error instanceof Error ? error.message : null;
  const apiError = error instanceof ApiClientError ? error : null;

  return (
    <ComicPanel variant="thick" cornerLabel="Research desk" className="cinova-enter bg-card" id="research-search">
      <div className="pt-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl uppercase tracking-wide">Start a company investigation</h2>
            <p className="mt-1 max-w-2xl font-body text-sm text-muted-foreground">
              Search by company name or use a CIN / LLPIN. CINOVA retrieves public evidence, builds a structured
              report and keeps every factual claim tied to a source.
            </p>
          </div>
          <ComicBadge variant="default" color="secondary" iconBefore={<Globe2 aria-hidden="true" />}>
            AI-assisted · live web sources
          </ComicBadge>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {/* Left: query + mode */}
          <div className="space-y-4">
            <div>
              <label htmlFor="research-query" className="font-body text-sm font-extrabold uppercase tracking-wide">
                Company name, CIN or LLPIN
              </label>
              <Input
                id="research-query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. Infosys Limited, L85110KA1981PLC013115 or AAA-1234"
                spellCheck={false}
                autoComplete="off"
                maxLength={300}
                disabled={loading}
                className="mt-1.5 h-12 rounded-none border-3 border-ink bg-background text-base shadow-panel focus-visible:ring-ink"
              />
              <p className="mt-1.5 font-body text-xs text-muted-foreground">
                Tip: a CIN or LLPIN lets CINOVA validate the format locally before research starts.
              </p>
            </div>

            {decodePreview && (
              <div
                className={`cinova-pop border-2 p-3 font-body text-sm ${
                  decodePreview.valid
                    ? "border-ink bg-gamma-green/15"
                    : "border-destructive bg-destructive/10"
                }`}
                role="status"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {decodePreview.valid ? (
                    <CheckCircle2 className="h-4 w-4 text-gamma-green" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
                  )}
                  <span className="font-extrabold">
                    {decodePreview.type} detected · {decodePreview.valid ? "format valid" : "format invalid"}
                  </span>
                  <span className="cinova-mono text-xs font-bold">{decodePreview.normalized}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{decodePreview.summary}</p>
                {!decodePreview.valid && decodePreview.issues[0] && (
                  <p className="mt-1 text-xs">{decodePreview.issues[0].message}</p>
                )}
                <p className="mt-1.5 text-[11px] italic text-muted-foreground">
                  Local structural check only — not MCA verification. You can still run research.
                </p>
              </div>
            )}

            <fieldset>
              <legend className="font-body text-sm font-extrabold uppercase tracking-wide">Research mode</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode("web")}
                  aria-pressed={mode === "web"}
                  disabled={loading}
                  className={`border-3 p-3 text-left transition-all ${
                    mode === "web"
                      ? "border-ink bg-hero-yellow/40 shadow-panel"
                      : "border-ink/50 bg-background hover:border-ink"
                  }`}
                >
                  <span className="flex items-center gap-2 font-display text-lg uppercase tracking-wide">
                    <Globe2 className="h-4 w-4" aria-hidden="true" /> Web research + AI
                  </span>
                  <span className="mt-1 block font-body text-xs text-muted-foreground">
                    Searches public sources (MCA references, annual reports, exchange filings, news) and uses
                    your documents too, if provided.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("supplied")}
                  aria-pressed={mode === "supplied"}
                  disabled={loading}
                  className={`border-3 p-3 text-left transition-all ${
                    mode === "supplied"
                      ? "border-ink bg-hero-blue/20 shadow-panel"
                      : "border-ink/50 bg-background hover:border-ink"
                  }`}
                >
                  <span className="flex items-center gap-2 font-display text-lg uppercase tracking-wide">
                    <FileText className="h-4 w-4" aria-hidden="true" /> My documents only
                  </span>
                  <span className="mt-1 block font-body text-xs text-muted-foreground">
                    No web search. Analyses only the text or files you supply. Nothing is stored on the server.
                  </span>
                </button>
              </div>
            </fieldset>

            <div className="flex gap-2 border-2 border-ink bg-hero-yellow/20 p-2.5 font-body text-xs">
              <ScanSearch className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <strong>Privacy:</strong> documents are sent only to the server and the AI service for this analysis.
                CINOVA does not save them. Avoid confidential information you are not allowed to share with an
                external AI service.
              </p>
            </div>
          </div>

          {/* Right: supplied documents */}
          <div className="space-y-3">
            <div className="border-3 border-ink bg-background p-3 shadow-panel">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="doc-upload" className="font-body text-sm font-extrabold uppercase tracking-wide">
                  {mode === "supplied" ? "Documents / information (required)" : "Documents / information (optional)"}
                </label>
                <span className="font-body text-[11px] font-semibold text-muted-foreground">
                  {documents.length}/{MAX_FILES} files · {formatNumber(totalDocChars)} characters
                </span>
              </div>

              <input
                ref={fileInputRef}
                id="doc-upload"
                type="file"
                multiple
                accept=".txt,.md,.markdown,.csv,.json,text/plain,text/markdown,text/csv,application/json"
                className="sr-only"
                onChange={(event) => void handleFiles(event.target.files)}
                disabled={loading}
              />

              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading || documents.length >= MAX_FILES}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" /> Add text files
                </Button>
                <span className="self-center font-body text-[11px] text-muted-foreground">
                  .txt · .md · .csv · .json · max 1.5 MB each
                </span>
              </div>
              {fileMessage && (
                <p className="mt-2 flex items-start gap-1.5 font-body text-xs font-semibold text-destructive" role="status">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {fileMessage}
                </p>
              )}
              <p className="mt-2 font-body text-[11px] text-muted-foreground">
                PDF and Word files are not parsed in the browser. Copy the relevant annual-report or filing text
                into the box below instead.
              </p>

              {documents.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="cinova-pop flex items-center justify-between gap-2 border-2 border-ink bg-card px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-body text-sm font-semibold">{doc.name}</p>
                        <p className="font-body text-[11px] text-muted-foreground">
                          {formatNumber(doc.text.length)} characters
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeDocument(doc.id)}
                        disabled={loading}
                        aria-label={`Remove ${doc.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}

              <label htmlFor="supplied-text" className="mt-3 block font-body text-xs font-bold uppercase tracking-wide">
                Or paste company information / document text
              </label>
              <Textarea
                id="supplied-text"
                value={suppliedText}
                onChange={(event) => setSuppliedText(event.target.value)}
                placeholder="Paste an annual report extract, filing details, company profile or notes here…"
                disabled={loading}
                spellCheck={false}
                className="mt-1.5 min-h-[130px] resize-y rounded-none border-2 border-ink bg-card text-sm focus-visible:ring-ink"
              />
              <p className="mt-1 text-right font-body text-[11px] text-muted-foreground">
                {formatNumber(suppliedText.trim().length)} / {formatNumber(MAX_SUPPLIED_TEXT)} characters
              </p>
            </div>

            {hasDocuments && (
              <div className="flex items-start gap-2.5 border-2 border-ink bg-accent/30 p-3">
                <Checkbox
                  id="consent"
                  checked={consent}
                  onCheckedChange={(checked) => setConsent(checked === true)}
                  disabled={loading}
                  className="mt-0.5 border-2 border-ink"
                />
                <label htmlFor="consent" className="font-body text-sm font-medium">
                  I consent to sending the supplied text to the AI service for analysis. I understand that AI
                  answers can be wrong and must be checked against the original documents.
                </label>
              </div>
            )}
          </div>
        </div>

        {errorMessage && (
          <Alert variant="destructive" className="mt-4 rounded-none border-3 border-ink" role="alert">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{apiError ? errorTitle(apiError) : "Check your research inputs"}</AlertTitle>
            <AlertDescription>
              <p>{errorMessage}</p>
              {apiError && <p className="mt-1 text-xs">{errorHint(apiError)}</p>}
              {apiError && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => void startResearch()}>
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
                  </Button>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="hero"
            size="lg"
            onClick={() => void startResearch()}
            disabled={submitDisabled}
            className="font-display text-lg uppercase tracking-wider sm:min-w-[260px]"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Telescope className="h-4 w-4" aria-hidden="true" />}
            {loading
              ? mode === "supplied"
                ? "Analysing documents…"
                : "Researching company…"
              : mode === "supplied"
                ? "Analyse my documents"
                : "Research company"}
          </Button>
          <Button type="button" variant="outline" onClick={resetForm} disabled={loading}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear form
          </Button>
          <span className="font-body text-xs text-muted-foreground sm:ml-auto">
            {mode === "web"
              ? "Usually takes 20–50 seconds. Needs an AI key on the server."
              : "Analyses only what you supply. Needs an AI key on the server."}
          </span>
        </div>

        {loading && (
          <div className="cinova-pop mt-4 space-y-3 border-3 border-ink bg-background p-4 shadow-panel" aria-live="polite">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Spinner size={24} />
              <div>
                <p className="font-display text-xl uppercase tracking-wide">{stageMessage(mode, elapsed)}</p>
                <p className="font-body text-xs text-muted-foreground">
                  {elapsed}s elapsed. Keep this tab open. Source results load when the report is ready.
                </p>
              </div>
            </div>
            <div className="cinova-scan-bar" aria-hidden="true">
              <span />
            </div>
          </div>
        )}
      </div>
    </ComicPanel>
  );
}
