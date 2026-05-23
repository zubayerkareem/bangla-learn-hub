// Vercel serverless function bridge for the TanStack Start server bundle.
// All non-static requests (server functions + API routes) are rewritten here
// by vercel.json; the static client lives in dist/client/.

// @ts-expect-error - bundle is produced at build time by `vite build`.
import handler from "../dist/server/server.js";

export const config = { runtime: "nodejs" };

export default async function vercelHandler(request: Request): Promise<Response> {
  return handler.fetch(request, {}, {});
}
