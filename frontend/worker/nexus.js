// Independent evaluation deployment. Never forward documents to a backend.
const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (body, status = 200) => Response.json(body, { status, headers });

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if ((path === "/health" || path === "/api/health") && request.method === "GET") {
      return json({
        status: "ok",
        product: "ShareShield Nexus",
        mode: "browser-local",
        server_processing: false,
        demo_only: true,
        formats: ["pdf", "png", "jpeg", "txt", "csv", "docx-text-only"],
      });
    }
    if (path === "/health" || path === "/api" || path.startsWith("/api/")) {
      return json({ error: "Server document processing is unavailable in this evaluation release." }, 404);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return json({ error: "Method not allowed." }, 405);
    }
    if (!env?.ASSETS) return json({ error: "Application assets are not configured." }, 503);
    return env.ASSETS.fetch(request);
  },
};
