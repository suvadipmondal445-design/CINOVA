import type { Plugin } from "vite";
import type { ApiHandler } from "./http";
import { chatHandler } from "./handlers/chat";
import { companyHandler } from "./handlers/company";
import { researchHandler } from "./handlers/research";

const routes: Record<string, ApiHandler> = {
  "/api/chat": chatHandler,
  "/api/company": companyHandler,
  "/api/research": researchHandler,
};

async function readRequestBody(req: import("node:http").IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string));
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Local development middleware that runs the same API handlers as the Vercel
 * serverless functions in api/*.ts. This lets `npm run dev` serve /api/* without
 * requiring the Vercel CLI.
 */
export function devApiPlugin(): Plugin {
  return {
    name: "cinova-dev-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0] ?? "";
        const handler = routes[path];
        if (!handler) {
          next();
          return;
        }
        try {
          const body = req.method === "GET" || req.method === "HEAD" ? undefined : await readRequestBody(req);
          const headers: Record<string, string | string[] | undefined> = {};
          for (const [key, value] of Object.entries(req.headers)) {
            headers[key.toLowerCase()] = value as string | string[] | undefined;
          }
          const forwarded = req.headers["x-forwarded-for"];
          const forwardedText = Array.isArray(forwarded) ? forwarded[0] : forwarded ?? "";
          const ip = forwardedText.split(",")[0]?.trim() || req.socket.remoteAddress || "local";
          const response = await handler({
            method: (req.method ?? "GET").toUpperCase(),
            headers,
            body,
            ip,
          });

          res.statusCode = response.status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Content-Type-Options", "nosniff");
          if (response.headers) {
            for (const [key, value] of Object.entries(response.headers)) res.setHeader(key, value);
          }
          res.end(response.status === 204 ? "" : JSON.stringify(response.body));
        } catch (error) {
          server.config.logger.error(`[dev-api] ${path} failed: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ ok: false, error: { code: "internal_error", message: "Unexpected server error." } }));
        }
      });
    },
  };
}
