import React, { useEffect } from "react"
import { Link, graphql } from "gatsby"

import { FluidBackground } from "../components"
import SEO from "../components/SEO/SEO.jsx"
import { enhancePostHtml, formatPostDate, readingTime } from "../utils/posts"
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

export default function PostTemplate({ data }) {
  const { post, newer, older } = data
  const { title, date, description } = post.frontmatter
  const slugName = post.fields.slug.split("/").filter(Boolean).pop()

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
          <span className="post-eyebrow">
            {formatPostDate(date)} · {readingTime(post.timeToRead)}
          </span>
          <h1 className="post-title">{title}</h1>
          {description && <p className="post-tagline">{description}</p>}
        </header>

        <article className="post-card">
          <div className="glow-line" />
          <div
            className="post-body"
            dangerouslySetInnerHTML={{ __html: enhancePostHtml(post.html) }}
          />
        </article>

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
