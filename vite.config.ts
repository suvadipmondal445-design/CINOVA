import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { devApiPlugin } from "./server/vite-plugin-api";

export default defineConfig(({ mode }) => {
  // Make server-only variables from .env.local available to the dev API middleware.
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of ["GROQ_API_KEY", "GROQ_MODEL", "TAVILY_API_KEY", "AI_FEATURES"]) {
    if (!process.env[key] && env[key]) process.env[key] = env[key];
  }

  return {
    plugins: [react(), tailwindcss(), devApiPlugin()],
    server: {
      host: "127.0.0.1",
      port: 5173,
    },
    preview: {
      host: "127.0.0.1",
      port: 4173,
    },
  };
});
