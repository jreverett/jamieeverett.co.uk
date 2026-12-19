#!/usr/bin/env node
// Publishes the Gatsby build in public/ to here.now.
//
//   HERENOW_API_KEY=hnk_... node scripts/deploy-herenow.mjs
//
// The site's slug lives in herenow.json so every deploy updates the same site.
// With no slug there yet, the first run creates the site and writes the slug back.
// HERENOW_TARGET=preview publishes to the preview site instead, whose slug lives
// in herenow.preview.json.
// Unchanged files are skipped by hash, so a deploy only uploads what changed.
import { createHash } from "node:crypto"
import { readFile, readdir, stat, writeFile } from "node:fs/promises"
import path from "node:path"

const API = process.env.HERENOW_API_URL || "https://here.now"
const KEY = process.env.HERENOW_API_KEY
const ROOT = path.resolve("public")
const PREVIEW = process.env.HERENOW_TARGET === "preview"
const CONFIG = path.resolve(PREVIEW ? "herenow.preview.json" : "herenow.json")
const CLIENT = "claude-code/deploy-script"

// Netlify served /cv (any case) as the PDF. here.now has no rewrite rules, so the
// PDF is also published at each of those paths.
const ALIASES = { "cv.pdf": ["cv", "CV", "Cv", "cV"] }

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".webmanifest": "application/manifest+json",
}

// Never publish repository or secret files, whatever ends up in public/.
const skip = rel =>
  rel.split("/").some(seg => seg === ".git" || seg === ".herenow") ||
  /(^|\/)\.env(\.|$)/.test(rel)

async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walk(full)))
    else if (entry.isFile()) out.push(full)
  }
  return out
}

async function api(method, url, body) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}${url}`, {
      method,
      headers: {
        Authorization: `Bearer ${KEY}`,
        "X-HereNow-Client": CLIENT,
        "content-type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const text = await res.text()
    if (res.ok) return text ? JSON.parse(text) : {}
    if ((res.status === 409 || res.status >= 500) && attempt < 4) {
      const wait = Number(res.headers.get("retry-after")) || attempt * 2
      await new Promise(r => setTimeout(r, wait * 1000))
      continue
    }
    throw new Error(`${method} ${url} failed with ${res.status}: ${text}`)
  }
}

async function main() {
  if (!KEY) throw new Error("Set HERENOW_API_KEY to a here.now API key.")
  if (!(await stat(ROOT).catch(() => null))) throw new Error("No public/ folder. Run npm run build first.")

  let config = {}
  try {
    config = JSON.parse(await readFile(CONFIG, "utf8"))
  } catch (e) {
    // first deploy
  }

  const files = []
  const bytes = new Map()
  for (const full of await walk(ROOT)) {
    const rel = path.relative(ROOT, full).split(path.sep).join("/")
    if (skip(rel)) continue
    const data = await readFile(full)
    const entry = {
      path: rel,
      size: data.length,
      contentType: TYPES[path.extname(rel).toLowerCase()] || "application/octet-stream",
      hash: createHash("sha256").update(data).digest("hex"),
    }
    files.push(entry)
    bytes.set(rel, data)
    for (const alias of ALIASES[rel] || []) {
      files.push({ ...entry, path: alias })
      bytes.set(alias, data)
    }
  }
  console.log(`Publishing ${files.length} files from public/`)

  const body = {
    files,
    displayName: PREVIEW ? "jamieeverett.co.uk (preview)" : "jamieeverett.co.uk",
    displayDescription: PREVIEW
      ? "Preview of Jamie Everett's personal website, built from the latest push to any branch other than master"
      : "Jamie Everett's personal website, built from github.com/jreverett/jamieeverett.co.uk",
  }
  const created = config.slug
    ? await api("PUT", `/api/v1/publish/${config.slug}`, body)
    : await api("POST", "/api/v1/publish", body)
  const upload = created.upload
  const slug = config.slug || created.slug

  console.log(`Uploading ${upload.uploads.length} changed files (${(upload.skipped || []).length} unchanged)`)
  let next = 0
  const worker = async () => {
    while (next < upload.uploads.length) {
      const target = upload.uploads[next++]
      const res = await fetch(target.url, { method: "PUT", headers: target.headers, body: bytes.get(target.path) })
      if (!res.ok) throw new Error(`Upload of ${target.path} failed with ${res.status}: ${await res.text()}`)
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker))

  const done = await api("POST", `/api/v1/publish/${slug}/finalize`, { versionId: upload.versionId })
  for (const w of done.warnings || []) console.warn(`warning: ${typeof w === "string" ? w : JSON.stringify(w)}`)

  if (!config.slug) {
    await writeFile(CONFIG, JSON.stringify({ slug }, null, 2) + "\n")
    console.log(`Created site ${slug} and saved its slug to ${path.basename(CONFIG)}. Commit that file.`)
  }
  console.log(`Live at ${done.primaryUrl || done.siteUrl}`)
}

main().catch(err => {
  console.error(err.message)
  process.exit(1)
})
