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
// Legacy downvotes remain stored, but are no longer displayed as quick reactions.
const REACTIONS = ["❤️", "👍", "😂", "😊", "👏", "🎉", "👻", "💩"];
const ALL_REACTIONS = [...REACTIONS, "👎"];
const reactionPlaceholders = values => values.map(() => "?").join(", ");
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
      if (request.method === "GET" && url.pathname === "/messages") {
        const before = url.searchParams.get("before");
        if (before !== null && (!/^\d+$/.test(before) || !Number.isSafeInteger(Number(before)))) {
          return json(origin, {error:"Invalid cursor."}, 400);
        }
        const textOnly = url.searchParams.get("kind") === "text";
        const conditions = [], args = [];
        if (before !== null) { conditions.push("id < ?"); args.push(Number(before)); }
        if (textOnly) {
          conditions.push("NOT (name = ? AND message IN (" + reactionPlaceholders(ALL_REACTIONS) + "))");
          args.push("Anonymous", ...ALL_REACTIONS);
        }
        const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
        const stmt = env.DB.prepare("SELECT id, name, message, created_at FROM messages" + where + " ORDER BY id DESC LIMIT ?").bind(...args, PAGE_SIZE + 1);
        const {results} = await stmt.all();
        const messages = results.slice(0, PAGE_SIZE);
        const result = {messages, next_before:results.length > PAGE_SIZE ? messages.at(-1).id : null};
        if (textOnly && before === null) {
          const {results: ranked} = await env.DB.prepare(
            "SELECT message AS emoji, COUNT(*) AS count FROM messages WHERE name = ? AND message IN (" + reactionPlaceholders(REACTIONS) + ") GROUP BY message ORDER BY count DESC"
          ).bind("Anonymous", ...REACTIONS).all();
          result.reactions = ranked;
        }
        return json(origin, result);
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
