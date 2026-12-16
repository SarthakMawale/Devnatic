export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  return origin === expected && !["cross-site"].includes(request.headers.get("sec-fetch-site") || "");
}
export async function readJson(request: Request, limit = 32_768): Promise<unknown> {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new Error("INVALID_CONTENT_TYPE");
  if (Number(request.headers.get("content-length")) > limit) throw new Error("PAYLOAD_TOO_LARGE");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("INVALID_JSON");
  const chunks: Uint8Array[] = []; let bytes = 0;
  try { while (true) { const { done, value } = await reader.read(); if (done) break; bytes += value.byteLength; if (bytes > limit) { await reader.cancel(); throw new Error("PAYLOAD_TOO_LARGE"); } chunks.push(value); } } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw new Error("INVALID_JSON"); }
}
const buckets = new Map<string, { count: number; until: number }>();
/** A bounded single-process limiter. Use shared storage before multi-instance deployment. */
export function rateAllowed(key: string, max = 30, now = Date.now()) {
  if (buckets.size >= 5000) for (const [id, bucket] of buckets) if (bucket.until <= now) buckets.delete(id);
  const bucket = buckets.get(key);
  if (!bucket || bucket.until <= now) { if (buckets.size >= 5000) return false; buckets.set(key, { count: 1, until: now + 60_000 }); return true; }
  if (bucket.count >= max) return false;
  bucket.count++; return true;
}
