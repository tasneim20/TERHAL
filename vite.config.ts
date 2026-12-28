import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

import type { ApiHandler } from "./api/_lib/http.ts";
import assistantHandler from "./api/assistant/messages.ts";
import photoHandler from "./api/places/photo.ts";
import tripHandler from "./api/trips/generate.ts";

export default defineConfig(({ mode }) => {
  // Vite only exposes VITE_ variables to browser code. Load the server-only
  // Gemini key here so the local `/api` routes can use it without exposing it.
  for (const [name, value] of Object.entries(loadEnv(mode, process.cwd(), ""))) {
    if (process.env[name] === undefined) process.env[name] = value;
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      devApiRoute("/api/assistant/messages", assistantHandler),
      devApiRoute("/api/trips/generate", tripHandler),
      devApiRoute("/api/places/photo", photoHandler),
    ],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  };
});

/** Serves a Vercel function from the local dev server. */
function devApiRoute(route: string, handler: ApiHandler): Plugin {
  return {
    name: `terhal-dev-api:${route}`,
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(route, async (req, res) => {
        const reject = (statusCode: number, error: string) => {
          res.statusCode = statusCode;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error }));
        };
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req) {
          const value = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          size += value.length;
          // An assistant question carries the whole open itinerary, which a five
          // day trip can write a long way into. The cap is only here to stop a
          // runaway local request, so it sits well above a real one.
          if (size > 200_000) return reject(413, "Request too large.");
          chunks.push(value);
        }
        let body: unknown;
        try {
          body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : undefined;
        } catch {
          return reject(400, "Invalid JSON body.");
        }
        await handler(Object.assign(req, { body }), res);
      });
    },
  };
}
