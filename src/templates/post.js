import React, { useEffect, useRef, useState } from "react"
import { Link, graphql } from "gatsby"

import { FluidBackground } from "../components"
import SEO from "../components/SEO/SEO.jsx"
import { enhancePostHtml, formatPostDate, headingId, readingTime } from "../utils/posts"
import "./post.css"

const BackIcon = () => (
  <svg
    width="24" height="24" viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m15 18-6-6 6-6" />
  </svg>
)

// A thin bar along the top of the window that fills as the article is read.
function useReadingProgress(articleRef) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const el = articleRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = rect.height - window.innerHeight
      const read = total > 0 ? -rect.top / total : 1
      setProgress(Math.min(1, Math.max(0, read)))
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [articleRef])
  return progress
}

// The id of the section heading the reader has most recently scrolled past.
function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    if (!ids.length) return undefined
    const onScroll = () => {
      let current = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.3) current = id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [ids])
  return active
}

export default function PostTemplate({ data }) {
  const { post, newer, older } = data
  const { title, date } = post.frontmatter
  const slugName = post.fields.slug.split("/").filter(Boolean).pop()
  const sections = (post.headings || []).map(h => ({ id: headingId(h.value), title: h.value }))
  const sectionIds = sections.map(s => s.id).join(" ")

  const articleRef = useRef(null)
  const progress = useReadingProgress(articleRef)
  const active = useActiveSection(React.useMemo(() => sectionIds.split(" ").filter(Boolean), [sectionIds]))

  // Looping clips in a post play muted; respect a visitor who asked for less motion.
  useEffect(() => {
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    document.querySelectorAll(".post-body video[autoplay]").forEach(video => {
      video.pause()
      video.removeAttribute("autoplay")
    })
  }, [])

  return (
    <>
      <FluidBackground />
      <div className="post-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />

      <div className="post-page">
        <nav className="post-nav">
          <Link to="/posts/" className="post-back" data-splash="link">
            <BackIcon />
            All posts
          </Link>
          <span className="post-breadcrumb">
            posts / <strong>{slugName}</strong>
          </span>
        </nav>

        <header className="post-hero">
          <h1 className="post-title">{title}</h1>
          <div className="post-byline">
            <img src="/me.jpg" alt="" width="36" height="36" />
            <span className="post-byline-name">Jamie Everett</span>
            <span className="post-byline-meta">
              {formatPostDate(date)} · {readingTime(post.timeToRead)}
            </span>
          </div>
        </header>

        <div className="post-layout">
          {sections.length > 2 && (
            <aside className="post-toc" aria-label="Contents">
              <span className="post-toc-label">Contents</span>
              <ol>
                {sections.map(section => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className={section.id === active ? "active" : undefined}
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </aside>
          )}

          <article className="post-card" ref={articleRef}>
            <div className="glow-line" />
            <div
              className="post-body"
              dangerouslySetInnerHTML={{ __html: enhancePostHtml(post.html) }}
            />
          </article>
        </div>

        {(newer || older) && (
          <nav className="post-pager" aria-label="More posts">
            {older ? (
              <Link to={older.fields.slug} className="post-pager-link" data-splash="link">
                <span className="post-pager-label">← Older</span>
                <span className="post-pager-title">{older.frontmatter.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {newer && (
              <Link to={newer.fields.slug} className="post-pager-link post-pager-newer" data-splash="link">
                <span className="post-pager-label">Newer →</span>
                <span className="post-pager-title">{newer.frontmatter.title}</span>
              </Link>
            )}
          </nav>
        )}

        <footer className="post-footer">
          <Link to="/posts/" className="post-footer-link" data-splash="link">
            ← All posts
          </Link>
          <Link to="/" className="post-footer-link" data-splash="link">
            Back to portfolio
          </Link>
        </footer>
      </div>
    </>
  )
}

export const query = graphql`
  query PostById($id: String!, $newerId: String!, $olderId: String!) {
    post: markdownRemark(id: { eq: $id }) {
      html
      timeToRead
      headings(depth: h2) {
        value
      }
      fields {
        slug
      }
      frontmatter {
        title
        date
        description
        image
      }
    }
    newer: markdownRemark(id: { eq: $newerId }) {
      fields {
        slug
      }
      frontmatter {
        title
      }
    }
    older: markdownRemark(id: { eq: $olderId }) {
      fields {
        slug
      }
      frontmatter {
        title
      }
    }
  }
`

// eslint-disable-next-line react/jsx-pascal-case
export const Head = ({ data }) => {
  const { post } = data
  return (
    <SEO
      title={post.frontmatter.title}
      description={post.frontmatter.description}
      image={post.frontmatter.image}
      pathname={post.fields.slug}
      twitterCard={post.frontmatter.image ? "summary_large_image" : "summary"}
    >
      <meta property="article:published_time" content={post.frontmatter.date} />
    </SEO>
  )
}
