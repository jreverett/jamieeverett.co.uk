// THE TRAIL's Hall of Fame. Checks a submitted flag against FLAG_HASH (a Worker
// secret, never in the repo) and, on a correct flag, returns the roll of
// {name, ts}, adding the visitor's name if they sent one. The roll lives in KV.
// Replaces the Netlify function the site used before it moved to here.now.

const MAX_NAME = 32
const MAX_ROLL = 500
const RL_PER_DAY = 1 // one Hall-of-Fame entry per IP per day
const ALLOWED_ORIGINS = new Set([
  "https://jamieeverett.co.uk",
  "https://www.jamieeverett.co.uk",
  "https://tropic-coral-hh8d.here.now", // preview site (herenow.preview.json)
  "http://localhost:8000",
  "http://localhost:9000",
])

async function sha256(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s)))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("")
}

function clean(name) {
  let out = ""
  for (const ch of String(name || "")) {
    const c = ch.codePointAt(0)
    if (c >= 32 && c !== 127) out += ch
  }
  return out.replace(/\s+/g, " ").trim().slice(0, MAX_NAME)
}

function cors(request) {
  const origin = request.headers.get("Origin") || ""
  const h = { Vary: "Origin" }
  if (ALLOWED_ORIGINS.has(origin)) {
    h["Access-Control-Allow-Origin"] = origin
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS"
    h["Access-Control-Allow-Headers"] = "Content-Type"
    h["Access-Control-Max-Age"] = "86400"
  }
  return h
}

const json = (request, status, obj) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(request) },
  })

// Best-effort email alert on a genuine solve, via Resend. No-ops if unset.
async function notify(env, entry) {
  if (!env.RESEND_API_KEY || !env.ALERT_TO) return
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.ALERT_FROM || "THE TRAIL <onboarding@resend.dev>",
        to: [env.ALERT_TO],
        subject: `🧂 Someone solved THE TRAIL — ${entry.name}`,
        text: `${entry.name} just signed the Hall of Fame.\n\nWhen: ${new Date(entry.ts).toUTCString()}\nHall: https://jamieeverett.co.uk/void/end/`,
      }),
      signal: AbortSignal.timeout(5000),
    })
  } catch (e) {
    // never let the alert break the submission
  }
}

async function underRateLimit(env, request) {
  try {
    const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0"
    const day = new Date().toISOString().slice(0, 10)
    const key = `rl:${day}:${(await sha256(ip)).slice(0, 16)}`
    const count = Number((await env.HALL.get(key)) || 0)
    if (count >= RL_PER_DAY) return false
    await env.HALL.put(key, String(count + 1), { expirationTtl: 172800 })
    return true
  } catch (e) {
    return true
  }
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request) })
    if (request.method !== "POST") return json(request, 405, { ok: false })

    let body
    try {
      body = await request.json()
    } catch (e) {
      return json(request, 400, { ok: false })
    }

    const flag = String(body.flag || "").trim()
    if (!env.FLAG_HASH || (await sha256(flag)) !== env.FLAG_HASH) {
      return json(request, 200, { ok: false })
    }

    let roll = (await env.HALL.get("roll", { type: "json" })) || []
    const name = clean(body.name)
    if (
      name &&
      roll.length < MAX_ROLL &&
      !roll.some(e => e.name.toLowerCase() === name.toLowerCase()) &&
      (await underRateLimit(env, request))
    ) {
      const entry = { name, ts: Date.now() }
      roll.push(entry)
      await env.HALL.put("roll", JSON.stringify(roll))
      ctx.waitUntil(notify(env, entry))
    }

    const hall = roll.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0))
    return json(request, 200, { ok: true, hall })
  },
}
