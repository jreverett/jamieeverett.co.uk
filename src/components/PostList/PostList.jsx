import React from "react"
import { Link } from "gatsby"

import { formatPostDate, readingTime } from "../../utils/posts"
import "./PostList.css"

// A list of post links, newest first. Used on /posts and on the homepage.
export default function PostList({ posts }) {
  return (
    <ul className="post-list">
      {posts.map(post => (
        <li key={post.fields.slug}>
          <Link to={post.fields.slug} className="post-list-item" data-splash="link">
            <span className="post-list-title">{post.frontmatter.title}</span>
            {post.frontmatter.description && (
              <span className="post-list-description">{post.frontmatter.description}</span>
            )}
            <span className="post-list-meta">
              {formatPostDate(post.frontmatter.date)} · {readingTime(post.timeToRead)}
            </span>
            <span className="post-list-read" aria-hidden="true">
              Read →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
