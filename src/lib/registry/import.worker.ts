/// <reference lib="webworker" />
import { parseRegistryBuffer, type ImportErrorSample, type RegistryImportOptions } from "./parser";
import type { RegistryRecord } from "../verification/schemas";

export interface WorkerRequestMessage {
  buffer: ArrayBuffer;
  fileName: string;
  options: RegistryImportOptions;
}

export type WorkerResponseMessage =
  | { type: "progress"; fraction: number }
  | {
      type: "done";
      records: RegistryRecord[];
      rejectedCount: number;
      errors: ImportErrorSample[];
      format: "csv" | "json" | "zip";
      processedFiles: string[];
    }
  | { type: "error"; message: string };

self.onmessage = (event: MessageEvent<WorkerRequestMessage>) => {
  try {
    const { buffer, fileName, options } = event.data;
    const result = parseRegistryBuffer(buffer, fileName, options, (fraction) => {
      const progressMsg: WorkerResponseMessage = { type: "progress", fraction };
      self.postMessage(progressMsg);
    });
    const doneMsg: WorkerResponseMessage = {
      type: "done",
      records: result.records,
      rejectedCount: result.rejectedCount,
      errors: result.errors,
      format: result.format,
      processedFiles: result.processedFiles,
    };
    self.postMessage(doneMsg);
  } catch (error) {
    const errMsg: WorkerResponseMessage = {
      type: "error",
      message: error instanceof Error ? error.message : "Failed to parse registry dataset.",
    };
    self.postMessage(errMsg);
  }
};
