import React from "react"
import { Link, graphql } from "gatsby"

import { FluidBackground, PostList } from "../../components"
import SEO from "../../components/SEO/SEO.jsx"
import "../../templates/post.css"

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

export default function PostsPage({ data }) {
  const posts = data.allMarkdownRemark.nodes

  return (
    <>
      <FluidBackground reactiveTitleSelector=".post-title" />

      <div className="post-page">
        <nav className="post-nav">
          <Link to="/" className="post-back" data-splash="link">
            <BackIcon />
            Back to portfolio
          </Link>
          <span className="post-breadcrumb">
            <strong>posts</strong>
          </span>
        </nav>

        <header className="post-hero">
          <span className="post-eyebrow">Notes from building things</span>
          <h1 className="post-title">Posts</h1>
          <p className="post-tagline">
            Write-ups of things I&apos;ve built and what I learned building them.
          </p>
        </header>

        <div className="post-card">
          <div className="glow-line" />
          <div className="posts-index">
            {posts.length > 0 ? (
              <PostList posts={posts} />
            ) : (
              <p className="posts-empty">Nothing here yet.</p>
            )}
          </div>
        </div>

        <footer className="post-footer">
          <Link to="/" className="post-footer-link" data-splash="link">
            ← Back to portfolio
          </Link>
        </footer>
      </div>
    </>
  )
}

export const query = graphql`
  query AllPosts {
    allMarkdownRemark(
      filter: { fields: { published: { eq: true } } }
      sort: { frontmatter: { date: DESC } }
    ) {
      nodes {
        timeToRead
        fields {
          slug
        }
        frontmatter {
          title
          date
          description
        }
      }
    }
  }
`

// eslint-disable-next-line react/jsx-pascal-case
export const Head = () => (
  <SEO
    title="Posts"
    description="Write-ups by Jamie Everett on things he's built and what he learned building them."
    pathname="/posts/"
  />
)
