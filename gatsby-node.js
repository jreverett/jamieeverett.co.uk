const path = require("path")

// Every build proves fresh native processing, including builds with cached Gatsby images.
exports.onPreInit = async ({ reporter }) => {
  const { verifyNativeTrim } = require("./scripts/verify-sharp-native.cjs")
  const proof = await verifyNativeTrim()
  reporter.info(`FRESH_SHARP_NATIVE_PROOF ${JSON.stringify(proof)}`)
}

// Posts are Markdown files at content/posts/<slug>/index.md. Declaring the
// fields up front keeps the queries valid even when there are no posts yet.
exports.createSchemaCustomization = ({ actions }) => {
  actions.createTypes(`
    type MarkdownRemark implements Node {
      frontmatter: PostFrontmatter
      fields: PostFields
    }
    type PostFrontmatter {
      title: String
      date: Date @dateformat
      description: String
      image: String
      draft: Boolean
    }
    type PostFields {
      slug: String
      published: Boolean
    }
  `)
}

exports.onCreateNode = ({ node, getNode, actions }) => {
  if (node.internal.type !== "MarkdownRemark") return
  const file = getNode(node.parent)
  if (!file || file.sourceInstanceName !== "posts") return
  // content/posts/herald/index.md -> /posts/herald/
  const name = file.relativeDirectory || file.name
  actions.createNodeField({ node, name: "slug", value: `/posts/${name}/` })
  // Drafts are built by `gatsby develop` so they can be previewed, never in production.
  const draft = node.frontmatter?.draft === true
  actions.createNodeField({
    node,
    name: "published",
    value: !draft || process.env.NODE_ENV !== "production",
  })
}

exports.createPages = async ({ graphql, actions, reporter }) => {
  const result = await graphql(`
    {
      allMarkdownRemark(
        filter: { fields: { published: { eq: true } } }
        sort: { frontmatter: { date: DESC } }
      ) {
        nodes {
          id
          fields {
            slug
          }
        }
      }
    }
  `)
  if (result.errors) {
    reporter.panicOnBuild("Could not load posts", result.errors)
    return
  }
  const posts = result.data.allMarkdownRemark.nodes
  posts.forEach((post, index) => {
    actions.createPage({
      path: post.fields.slug,
      component: path.resolve("src/templates/post.js"),
      context: {
        id: post.id,
        // Sorted newest first, so the next index is the older post. An empty id
        // matches nothing (a null one would match every post).
        newerId: index > 0 ? posts[index - 1].id : "",
        olderId: index < posts.length - 1 ? posts[index + 1].id : "",
      },
    })
  })
}
