import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { buildRegistryIndex, type RegistryIndex } from "../verification/engine";
import type { RegistryMetadata, RegistryRecord } from "../verification/schemas";
import { clearRegistryFromIndexedDb, loadRegistryFromIndexedDb, saveRegistryToIndexedDb } from "./indexeddb";
import type { ImportErrorSample, RegistryImportOptions } from "./parser";
import type { WorkerResponseMessage } from "./import.worker";

interface RegistryContextValue {
  metadata: RegistryMetadata | null;
  index: RegistryIndex | null;
  loading: boolean;
  importing: boolean;
  progress: number;
  lastImportErrors: ImportErrorSample[];
  importError: string | null;
  importFile: (file: File, options: RegistryImportOptions) => Promise<boolean>;
  removeDataset: () => Promise<void>;
}

const RegistryContext = createContext<RegistryContextValue | null>(null);

export function RegistryProvider({ children }: { children: ReactNode }) {
  const [metadata, setMetadata] = useState<RegistryMetadata | null>(null);
  const [index, setIndex] = useState<RegistryIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lastImportErrors, setLastImportErrors] = useState<ImportErrorSample[]>([]);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadRegistryFromIndexedDb()
      .then((stored) => {
        if (!active || !stored) return;
        const built = buildRegistryIndex(stored.records);
        setIndex(built.index);
        setMetadata({
          ...stored.metadata,
          activeCount: built.activeCount,
          inactiveCount: built.inactiveCount,
          conflictCount: built.conflictCount,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const importFile = useCallback(async (file: File, options: RegistryImportOptions): Promise<boolean> => {
    setImporting(true);
    setProgress(0);
    setImportError(null);
    setLastImportErrors([]);

    try {
      const buffer = await file.arrayBuffer();
      const workerResult = await new Promise<{
        records: RegistryRecord[];
        rejectedCount: number;
        errors: ImportErrorSample[];
        format: "csv" | "json" | "zip";
      }>((resolve, reject) => {
        const worker = new Worker(new URL("./import.worker.ts", import.meta.url), { type: "module" });
        worker.onmessage = (event: MessageEvent<WorkerResponseMessage>) => {
          const msg = event.data;
          if (msg.type === "progress") {
            setProgress(msg.fraction);
          } else if (msg.type === "done") {
            worker.terminate();
            resolve({
              records: msg.records,
              rejectedCount: msg.rejectedCount,
              errors: msg.errors,
              format: msg.format,
            });
          } else {
            worker.terminate();
            reject(new Error(msg.message));
          }
        };
        worker.onerror = (err) => {
          worker.terminate();
          reject(new Error(err.message || "Web Worker import failed."));
        };
        worker.postMessage({ buffer, fileName: file.name, options }, [buffer]);
      });

      setLastImportErrors(workerResult.errors);
      if (workerResult.records.length === 0) {
        setImportError(
          workerResult.errors[0]?.reason ?? "No valid registry records were found in this file.",
        );
        return false;
      }

      const built = buildRegistryIndex(workerResult.records);
      const nextMeta: RegistryMetadata = {
        datasetId: `ds_${Date.now().toString(36)}`,
        datasetName: options.datasetName.trim() || file.name,
        datasetVersion: options.datasetVersion.trim() || "1.0",
        sourceName: options.sourceName.trim() || "User-imported authorized dataset",
        sourceUpdatedAt: options.sourceUpdatedAt || null,
        importedAt: new Date().toISOString(),
        recordCount: built.index.size,
        activeCount: built.activeCount,
        inactiveCount: built.inactiveCount,
        conflictCount: built.conflictCount,
        rejectedCount: workerResult.rejectedCount,
        isComplete: options.isComplete,
        fileName: file.name,
        format: workerResult.format,
        storageBackend: "memory",
      };

      const backend = await saveRegistryToIndexedDb(nextMeta, workerResult.records);
      setIndex(built.index);
      setMetadata({ ...nextMeta, storageBackend: backend });
      setProgress(1);
      return true;
    } catch (caught) {
      setImportError(caught instanceof Error ? caught.message : "Failed to import registry file.");
      return false;
    } finally {
      setImporting(false);
    }
  }, []);

  const removeDataset = useCallback(async () => {
    await clearRegistryFromIndexedDb();
    setIndex(null);
    setMetadata(null);
    setLastImportErrors([]);
    setImportError(null);
    setProgress(0);
  }, []);

  return (
    <RegistryContext.Provider
      value={{
        metadata,
        index,
        loading,
        importing,
        progress,
        lastImportErrors,
        importError,
        importFile,
        removeDataset,
      }}
    >
      {children}
    </RegistryContext.Provider>
  );
}

export function useRegistry(): RegistryContextValue {
  const ctx = useContext(RegistryContext);
  if (!ctx) throw new Error("useRegistry must be used within a RegistryProvider.");
  return ctx;
}
