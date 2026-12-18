// Shared helpers for the posts pages and the homepage's latest posts.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function ordinal(day) {
  const rem100 = day % 100
  if (rem100 >= 11 && rem100 <= 13) return `${day}th`
  return `${day}${{ 1: "st", 2: "nd", 3: "rd" }[day % 10] || "th"}`
}

// "2026-12-18" -> "18th December 2026". Parsed as a calendar date, so the
// result doesn't shift with the visitor's time zone.
export function formatPostDate(value) {
  if (!value) return ""
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number)
  if (!year || !month || !day) return ""
  return `${ordinal(day)} ${MONTHS[month - 1]} ${year}`
}

// "What's next" -> "whats-next". Used for heading ids and the contents list,
// so both sides must go through this one function.
export function headingId(text) {
  return String(text || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;|&#39;|&apos;|['’]/g, "")
    .replace(/&amp;/g, "and")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function readingTime(minutes) {
  return `${Math.max(1, minutes || 1)} min read`
}

// Small, predictable touches on the Markdown HTML:
// - an image with a title ("![alt](src "caption")") becomes a figure with a caption,
//   linked to the full-size file so small screens can open it
// - images load lazily
// - external links open in a new tab
// - second-level headings get ids, for the contents list and shareable links
export function enhancePostHtml(html) {
  return (html || "")
    .replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, text) => `<h2 id="${headingId(text)}">${text}</h2>`)
    .replace(
      /<p>\s*<img([^>]*?)title="([^"]*)"([^>]*?)>\s*<\/p>/g,
      (_m, before, caption, after) =>
        `<figure><a class="post-figure-link" href="${(before + after).match(/src="([^"]+)"/)?.[1] || ""}" target="_blank" rel="noreferrer"><img${before}${after} loading="lazy" decoding="async"></a><figcaption>${caption}</figcaption></figure>`
    )
    .replace(/<img(?![^>]*loading=)/g, '<img loading="lazy" decoding="async"')
    .replace(
      /<a href="(https?:\/\/[^"]+)"(?![^>]*target=)/g,
      '<a href="$1" target="_blank" rel="noreferrer"'
    )
}
