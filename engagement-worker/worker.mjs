const ITEMS = new Set([
  "news-2026-11-moclip",
  "news-2026-09-optimal-brain-connection",
  "news-2026-07-earthcamqa",
  "news-2026-03-mocrop",
  "news-2026-02-moclip-lite",
  "news-2026-01-tinydrop",
  "news-2025-10-mv-extractor",
  "news-2025-09-mvp",
  "publication-moclip",
  "publication-optimal-brain-connection",
  "publication-earthcamqa",
  "publication-mocrop",
  "publication-tinydrop",
  "publication-moclip-lite",
  "publication-mvp",
  "publication-dcentnet",
  "publication-tactile-volume",
  "project-mv-extractor",
  "project-gelpixel",
  "project-cnc-5axis",
  "project-cloud-iot",
  "service-session-chair",
  "service-program-committee",
  "service-session-assistant",
  "service-reviewer",
  "focus-video-understanding",
  "focus-model-compression",
  "focus-embodied-intelligence"
]);
const CHALLENGE_ITEMS = new Set([...ITEMS].filter(id => /^(news|publication|project)-/.test(id)));
const PAGE_SIZE = 15;
const MAX_BODY_BYTES = 4096;

function headers(origin) {
  return {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(origin, body, status = 200) {
  return new Response(JSON.stringify(body), {status, headers: headers(origin)});
}
async function readJson(request) {
  if (!request.headers.get("Content-Type")?.toLowerCase().includes("application/json")) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { return null; }
}
async function visitorHash(visitor) {
  // A random browser token permits undoing only that visitor's own disagreement.
  // Store its SHA-256 digest, not a name, IP, or the token itself.
  if (typeof visitor !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(visitor)) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(visitor));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}
async function verifyTurnstile(token, env) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  if (!env.TURNSTILE_SECRET_KEY) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: {"Content-Type": "application/x-www-form-urlencoded"},
    body: new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token})
  });
  if (!response.ok) return false;
  const result = await response.json();
  return result.success && result.hostname === new URL(env.SITE_ORIGIN).hostname;
}

export default {
  async fetch(request, env) {
    const origin = env.SITE_ORIGIN;
    const actual = request.headers.get("Origin");
    const url = new URL(request.url);
    if (actual && actual !== origin) return json(origin, {error:"Origin not allowed."}, 403);
    if (request.method === "OPTIONS") return new Response(null, {status:204, headers:headers(origin)});
    if (request.method === "POST" && actual !== origin) return json(origin, {error:"Origin not allowed."}, 403);
    try {
      if (request.method === "GET" && url.pathname === "/likes") {
        const {results} = await env.DB.prepare("SELECT item_id, count FROM likes").all();
        const counts = Object.fromEntries([...ITEMS].map(id => [id, 0]));
        for (const row of results) if (ITEMS.has(row.item_id)) counts[row.item_id] = row.count;
        return json(origin, {counts});
      }
      if (request.method === "POST" && url.pathname.startsWith("/likes/")) {
        const id = decodeURIComponent(url.pathname.slice("/likes/".length));
        if (!ITEMS.has(id)) return json(origin, {error:"Unknown item."}, 404);
        const result = await env.DB.prepare(
          "INSERT INTO likes (item_id, count) VALUES (?, 1) ON CONFLICT(item_id) DO UPDATE SET count = count + 1 RETURNING count"
        ).bind(id).first();
        return json(origin, {count: result.count});
      }
      if (request.method === "POST" && url.pathname === "/challenges/status") {
        const body = await readJson(request);
        const hash = await visitorHash(body?.visitor);
        if (!hash) return json(origin, {error:"Invalid visitor token."}, 400);
        const {results} = await env.DB.prepare(
          "SELECT item_id, COUNT(*) AS count, MAX(CASE WHEN visitor_hash = ? THEN 1 ELSE 0 END) AS active FROM challenges GROUP BY item_id"
        ).bind(hash).all();
        const counts = Object.fromEntries([...CHALLENGE_ITEMS].map(id => [id, 0]));
        const active = [];
        for (const row of results) {
          if (!CHALLENGE_ITEMS.has(row.item_id)) continue;
          counts[row.item_id] = row.count;
          if (row.active) active.push(row.item_id);
        }
        return json(origin, {counts, active});
      }
      if (request.method === "POST" && url.pathname.startsWith("/challenges/")) {
        const id = decodeURIComponent(url.pathname.slice("/challenges/".length));
        if (!CHALLENGE_ITEMS.has(id)) return json(origin, {error:"Unknown item."}, 404);
        const body = await readJson(request);
        const hash = await visitorHash(body?.visitor);
        if (!hash || typeof body.active !== "boolean") return json(origin, {error:"Invalid challenge."}, 400);
        if (body.active) {
          await env.DB.prepare("INSERT INTO challenges (item_id, visitor_hash) VALUES (?, ?) ON CONFLICT(item_id, visitor_hash) DO NOTHING RETURNING item_id").bind(id, hash).first();
        } else {
          await env.DB.prepare("DELETE FROM challenges WHERE item_id = ? AND visitor_hash = ? RETURNING item_id").bind(id, hash).first();
        }
        const result = await env.DB.prepare(
          "SELECT COUNT(*) AS count, COALESCE(MAX(CASE WHEN visitor_hash = ? THEN 1 ELSE 0 END), 0) AS active FROM challenges WHERE item_id = ?"
        ).bind(hash, id).first();
        return json(origin, {count: result.count, active: Boolean(result.active)});
      }
      if (request.method === "GET" && url.pathname === "/messages") {
        const before = url.searchParams.get("before");
        if (before !== null && (!/^\d+$/.test(before) || !Number.isSafeInteger(Number(before)))) {
          return json(origin, {error:"Invalid cursor."}, 400);
        }
        const stmt = before === null
          ? env.DB.prepare("SELECT id, name, message, created_at FROM messages ORDER BY id DESC LIMIT ?").bind(PAGE_SIZE + 1)
          : env.DB.prepare("SELECT id, name, message, created_at FROM messages WHERE id < ? ORDER BY id DESC LIMIT ?").bind(Number(before), PAGE_SIZE + 1);
        const {results} = await stmt.all();
        const messages = results.slice(0, PAGE_SIZE);
        return json(origin, {messages, next_before:results.length > PAGE_SIZE ? messages.at(-1).id : null});
      }
      if (request.method === "POST" && url.pathname === "/messages") {
        const body = await readJson(request);
        if (!body || typeof body !== "object" || typeof body.message !== "string" ||
            (body.name !== null && body.name !== undefined && typeof body.name !== "string")) {
          return json(origin, {error:"Invalid message."}, 400);
        }
        const name = (body.name || "").trim();
        const message = body.message.trim();
        if (!message || message.length > 500 || name.length > 48 || body.website) {
          return json(origin, {error:"Use up to 48 characters for your name and 500 for your message."}, 400);
        }
        if (!(await verifyTurnstile(body.token, env))) return json(origin, {error:"Please complete the verification and try again."}, 403);
        const row = await env.DB.prepare(
          "INSERT INTO messages (name, message, created_at) VALUES (?, ?, ?) RETURNING id, name, message, created_at"
        ).bind(name || "Anonymous", message, new Date().toISOString()).first();
        return json(origin, {message:row}, 201);
      }
      return json(origin, {error:"Not found."}, 404);
    } catch (error) {
      console.error("Engagement request failed:", error?.name);
      return json(origin, {error:"Temporarily unavailable. Please try again later."}, 500);
    }
  }
};
