import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/nexus.js";

const origin = "https://shareshield-nexus.example";
test("Nexus reports its actual local evaluation capability even with a backend configured", async () => {
  for (const path of ["/health", "/api/health"]) {
    const response = await worker.fetch(new Request(origin + path), { BACKEND_ORIGIN: "https://example.test" });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const health = await response.json();
    assert.equal(health.product, "ShareShield Nexus");
    assert.equal(health.mode, "browser-local");
    assert.equal(health.server_processing, false);
    assert.equal(health.demo_only, true);
    assert.ok(health.formats.includes("docx-text-only"));
  }
});
test("Nexus denies server upload and API routes rather than forwarding them or serving the SPA", async () => {
  const env = {
    BACKEND_ORIGIN: "https://example.test",
    ASSETS: { fetch() { assert.fail("API or write request must not reach assets"); } },
  };
  for (const path of ["/api", "/api/v1/analyze", "/api/v1/files/foo/redact", "/health"]) {
    const response = await worker.fetch(new Request(origin + path, { method: "POST", body: "fictional" }), env);
    assert.equal(response.status, 404);
  }
  assert.equal((await worker.fetch(new Request(origin + "/app", { method: "POST", body: "fictional" }), env)).status, 405);
});
test("Nexus serves read-only static app assets and reports missing assets", async () => {
  const request = new Request(origin + "/app");
  const response = await worker.fetch(request, { ASSETS: { fetch(req) { assert.equal(req, request); return new Response("Nexus"); } } });
  assert.equal(await response.text(), "Nexus");
  assert.equal((await worker.fetch(request, {})).status, 503);
});
