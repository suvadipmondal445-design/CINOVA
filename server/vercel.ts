import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { ApiHandler } from "./http";

/**
 * Wrap a framework-agnostic handler as a Vercel Node serverless function.
 */
export function vercelHandler(handler: ApiHandler) {
  return async function handlerWrapper(req: VercelRequest, res: VercelResponse): Promise<void> {
    try {
      const headers: Record<string, string | string[] | undefined> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        headers[key.toLowerCase()] = value as string | string[] | undefined;
      }
      const forwarded = req.headers["x-forwarded-for"];
      const forwardedText = Array.isArray(forwarded) ? forwarded[0] : forwarded ?? "";
      const ip = forwardedText.split(",")[0]?.trim() || req.socket?.remoteAddress || "unknown";

      let body: unknown = req.body;
      if (typeof body === "string") {
        try {
          body = JSON.parse(body);
        } catch {
          body = undefined;
        }
      }

      const response = await handler({
        method: (req.method ?? "GET").toUpperCase(),
        headers,
        body,
        ip,
      });

      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      if (response.headers) {
        for (const [key, value] of Object.entries(response.headers)) res.setHeader(key, value);
      }
      res.status(response.status).json(response.body);
    } catch (error) {
      console.error("[api] Unhandled error:", error instanceof Error ? error.message : String(error));
      res.status(500).json({
        ok: false,
        error: { code: "internal_error", message: "Unexpected server error. Please try again." },
      });
    }
  };
}
