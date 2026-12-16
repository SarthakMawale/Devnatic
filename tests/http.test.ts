import test from "node:test";
import assert from "node:assert/strict";
import { rateAllowed, readJson, sameOrigin } from "../src/server/http";

test("writes require a same-origin browser request", () => {
  const origin = process.env.BETTER_AUTH_URL || "http://localhost:3000";
  assert.equal(sameOrigin(new Request(`${origin}/api/profile`, { headers: { origin: new URL(origin).origin } })), true);
  assert.equal(sameOrigin(new Request(`${origin}/api/profile`)), false);
  assert.equal(sameOrigin(new Request(`${origin}/api/profile`, { headers: { origin: "https://example.net", "sec-fetch-site": "cross-site" } })), false);
});
test("JSON parsing rejects invalid types, malformed content, and oversized bodies", async () => {
  const request = (body: string, contentType = "application/json") => new Request("http://localhost:3000", { method: "POST", headers: { "Content-Type": contentType }, body });
  assert.deepEqual(await readJson(request('{"name":"Test"}')), { name: "Test" });
  await assert.rejects(readJson(request("{broken")), /INVALID_JSON/);
  await assert.rejects(readJson(request("plain", "text/plain")), /INVALID_CONTENT_TYPE/);
  await assert.rejects(readJson(request('"123456789"'), 5), /PAYLOAD_TOO_LARGE/);
});
test("rate limit expires and remains scoped to the caller", () => {
  const key = crypto.randomUUID();
  assert.equal(rateAllowed(key, 2, 100), true);
  assert.equal(rateAllowed(key, 2, 101), true);
  assert.equal(rateAllowed(key, 2, 102), false);
  assert.equal(rateAllowed(`${key}:other`, 2, 102), true);
  assert.equal(rateAllowed(key, 2, 60_101), true);
});
