import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  HardDrive,
  Loader2,
  Trash2,
  Upload,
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
  Progress,
} from "@devbrock/comic-ui";
import { useRegistry } from "../../../lib/registry/RegistryContext";
import { isDatasetStale } from "../../../lib/verification/engine";
import { formatDateTime } from "../../../lib/validation";

export function RegistryManager() {
  const {
    metadata,
    loading,
    importing,
    progress,
    lastImportErrors,
    importError,
    importFile,
    removeDataset,
  } = useRegistry();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [datasetName, setDatasetName] = useState("Authorized MCA Master Data");
  const [datasetVersion, setDatasetVersion] = useState("1.0");
  const [sourceName, setSourceName] = useState("Official / Authorized Registry CSV");
  const [sourceUpdatedAt, setSourceUpdatedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [isComplete, setIsComplete] = useState(false);

  const stale = metadata ? isDatasetStale(metadata) : false;

  async function handleFileChange(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    await importFile(file, {
      datasetName,
      datasetVersion,
      sourceName,
      sourceUpdatedAt: sourceUpdatedAt || null,
      isComplete,
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <ComicPanel variant="default" className="bg-card" id="local-registry">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink bg-hero-blue text-white shadow-panel">
            <Database className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl uppercase tracking-wide">Local Registry Dataset (Browser-Only)</h2>
              {loading ? (
                <ComicBadge variant="default" color="accent">Loading…</ComicBadge>
              ) : metadata ? (
                <ComicBadge variant="default" color={stale ? "accent" : "gamma"}>
                  {stale ? "Dataset stale" : `${metadata.recordCount.toLocaleString("en-IN")} records loaded`}
                </ComicBadge>
              ) : (
                <ComicBadge variant="default" color="accent">No dataset loaded</ComicBadge>
              )}
            </div>
            <p className="font-body text-xs text-muted-foreground">
              Exact-match lookups run locally in your browser (Web Worker + IndexedDB). No backend, no remote database.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
            {expanded ? "Hide manager" : metadata ? "Manage dataset" : "Import dataset"}
          </Button>
        </div>
      </div>

      {!metadata && !loading && !expanded && (
        <p className="mt-3 border-2 border-dashed border-ink bg-hero-yellow/20 px-3 py-2 font-body text-xs">
          <strong>UNVERIFIED mode:</strong> No authorized registry dataset is loaded. Structurally valid CINs and LLPINs
          are classified as <strong>UNVERIFIED</strong> — CINOVA will never invent or guess a registered company name.
        </p>
      )}

      {metadata && (
        <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-2 border-ink bg-background px-2.5 py-1.5">
            <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Dataset / version</dt>
            <dd className="truncate font-body text-xs font-semibold">{metadata.datasetName} (v{metadata.datasetVersion})</dd>
          </div>
          <div className="border-2 border-ink bg-background px-2.5 py-1.5">
            <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Source updated</dt>
            <dd className="font-body text-xs font-semibold">
              {metadata.sourceUpdatedAt ?? "Not stated"}{stale ? " · stale (>90d)" : ""}
            </dd>
          </div>
          <div className="border-2 border-ink bg-background px-2.5 py-1.5">
            <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Index breakdown</dt>
            <dd className="font-body text-xs font-semibold">
              {metadata.activeCount.toLocaleString("en-IN")} active · {metadata.inactiveCount.toLocaleString("en-IN")} inactive
              {metadata.conflictCount > 0 ? ` · ${metadata.conflictCount} conflict` : ""}
              {metadata.rejectedCount > 0 ? ` · ${metadata.rejectedCount} rejected` : ""}
            </dd>
          </div>
          <div className="border-2 border-ink bg-background px-2.5 py-1.5">
            <dt className="font-body text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Coverage & storage</dt>
            <dd className="flex items-center gap-1 font-body text-xs font-semibold">
              <HardDrive className="h-3 w-3 shrink-0" aria-hidden="true" />
              {metadata.isComplete ? "Complete" : "Partial"} · {metadata.storageBackend === "indexeddb" ? "IndexedDB" : "Memory"}
            </dd>
          </div>
        </dl>
      )}

      {expanded && (
        <div className="mt-4 space-y-3 border-t-2 border-dashed border-ink pt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="reg-name" className="font-body text-[11px] font-extrabold uppercase tracking-wide">Dataset name</label>
              <Input
                id="reg-name"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                disabled={importing}
                className="mt-1 rounded-none border-2 border-ink bg-background text-xs"
              />
            </div>
            <div>
              <label htmlFor="reg-version" className="font-body text-[11px] font-extrabold uppercase tracking-wide">Version</label>
              <Input
                id="reg-version"
                value={datasetVersion}
                onChange={(e) => setDatasetVersion(e.target.value)}
                disabled={importing}
                className="mt-1 rounded-none border-2 border-ink bg-background text-xs"
              />
            </div>
            <div>
              <label htmlFor="reg-source" className="font-body text-[11px] font-extrabold uppercase tracking-wide">Source label</label>
              <Input
                id="reg-source"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                disabled={importing}
                className="mt-1 rounded-none border-2 border-ink bg-background text-xs"
              />
            </div>
            <div>
              <label htmlFor="reg-date" className="font-body text-[11px] font-extrabold uppercase tracking-wide">Source snapshot date</label>
              <Input
                id="reg-date"
                type="date"
                value={sourceUpdatedAt}
                onChange={(e) => setSourceUpdatedAt(e.target.value)}
                disabled={importing}
                className="mt-1 rounded-none border-2 border-ink bg-background text-xs"
              />
            </div>
          </div>

          <div className="flex items-start gap-2 border-2 border-ink bg-background p-2.5">
            <Checkbox
              id="reg-complete"
              checked={isComplete}
              onCheckedChange={(checked) => setIsComplete(checked === true)}
              disabled={importing}
              className="mt-0.5 border-2 border-ink"
            />
            <label htmlFor="reg-complete" className="font-body text-xs">
              <strong>Complete snapshot of covered registry.</strong> Leave unchecked for partial files — unchecked means
              unmatched identifiers return <code>UNVERIFIED</code> instead of <code>NOT_FOUND</code>.
            </label>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json,.zip,text/csv,application/json,application/zip"
            className="sr-only"
            onChange={(e) => void handleFileChange(e.target.files)}
            disabled={importing}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="hero"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
            >
              {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Upload className="h-3.5 w-3.5" aria-hidden="true" />}
              {importing ? `Importing… ${Math.round(progress * 100)}%` : metadata ? "Replace dataset (.csv / .json / .zip)" : "Import authorized dataset (.csv / .json / .zip)"}
            </Button>
            {metadata && (
              <Button type="button" variant="outline" size="sm" onClick={() => void removeDataset()} disabled={importing}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove dataset
              </Button>
            )}
            {metadata && (
              <span className="font-body text-[11px] text-muted-foreground">
                Imported {formatDateTime(metadata.importedAt)} from {metadata.fileName}
              </span>
            )}
          </div>

          {importing && <Progress value={Math.round(progress * 100)} aria-label="Registry import progress" />}

          {importError && (
            <Alert variant="destructive" className="rounded-none border-2 border-ink">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Import failed</AlertTitle>
              <AlertDescription className="text-xs">{importError}</AlertDescription>
            </Alert>
          )}

          {lastImportErrors.length > 0 && (
            <div className="border-2 border-ink bg-background p-2.5 font-body text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  Rejected malformed rows: {metadata?.rejectedCount ?? lastImportErrors.length} (never added to index)
                </span>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowErrors((v) => !v)}>
                  {showErrors ? "Hide details" : "Inspect errors"}
                </Button>
              </div>
              {showErrors && (
                <ul className="mt-2 max-h-40 space-y-1 overflow-auto font-mono text-[11px] text-muted-foreground">
                  {lastImportErrors.map((err, i) => (
                    <li key={`${err.file}-${err.row}-${i}`}>
                      {err.file}:{err.row} [{err.rawIdentifier}] — {err.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <p className="flex items-start gap-1.5 font-body text-[11px] text-muted-foreground">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gamma-green" aria-hidden="true" />
            <span>
              MCA does not offer an unrestricted free live API. Import only authorized CSV/JSON/ZIP master-data files
              (for example official <code className="cinova-mono">data.gov.in</code> snapshots or licensed exports).
              Files never leave your device.
            </span>
          </p>
        </div>
      )}
    </ComicPanel>
  );
}
