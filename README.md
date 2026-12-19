<p align="center">
  <a href="https://www.gatsbyjs.com/?utm_source=starter&utm_medium=readme&utm_campaign=minimal-starter">
    <img alt="Gatsby" src="https://www.gatsbyjs.com/Gatsby-Monogram.svg" width="60" />
  </a>
</p>
<h1 align="center">
  <a href="https://jamieeverett.co.uk">jamieeverett.co.uk</a>
</h1>

[![Deploy](https://github.com/jreverett/jamieeverett.co.uk/actions/workflows/deploy.yml/badge.svg)](https://github.com/jreverett/jamieeverett.co.uk/actions/workflows/deploy.yml)

## Local Development

Requires [Node.js 24.x](https://nodejs.org/).

```bash
npm install
npm start
```

The site will be available at `http://localhost:8000`.

## Deploys

The site is hosted on [here.now](https://here.now) and deployed by GitHub Actions:

- **Live:** a push to `master` publishes to https://jamieeverett.co.uk (`deploy.yml`, slug in
  `herenow.json`).
- **Preview:** a push to any other branch publishes to https://tropic-coral-hh8d.here.now
  (`preview.yml`, slug in `herenow.preview.json`). The latest push wins. The preview has no
  analytics and a robots.txt that blocks search engines.

The void Hall of Fame runs separately as a Cloudflare Worker in `workers/hall`.

## Posts

Posts live in `content/posts/<slug>/index.md` and are published at `/posts/<slug>/`, newest first
on `/posts` and the homepage. Each one starts with front matter:

```markdown
---
title: "Post title"
date: "2026-12-18"
description: "One or two sentences for the posts list and link previews."
image: "/og/<slug>.png"   # optional 1200x630 share image in static/og
draft: true               # optional: shown by `npm start`, left out of production builds
---
```

Put images and video in `static/posts/<slug>/` and link them with absolute paths. An image with a
title becomes a captioned figure: `![Alt text](/posts/<slug>/diagram.png "Caption")`. Raw HTML,
such as a `<figure>` with a `<video>`, passes through as written.

`gray-matter` (used for front matter) needs js-yaml 3, so `overrides` pins it to `^3.15.3` for that
package only. Everything else keeps the js-yaml 4 override.

## Sharp security override compatibility

Sharp 0.35.5 is pinned outside Gatsby's declared 0.32.x range. The temporary,
site-owned `scripts/sharp-trim-compat.cjs` repair converts numeric trim thresholds
to Sharp's options-object API in both Gatsby shared transform implementations.
This covers workers (including StaticImage), inline previews and legacy APIs,
including numeric trim introduced by merged plugin defaults. It does not change
Sharp's validation of nonnumeric options.

The repair runs after installation and before npm build/develop/start. It checks
exact package versions and upstream file hashes, validates both files before any
write, and is idempotent. Unknown upstream code fails rather than receiving a
blind patch. The Gatsby config also applies it before plugin loading, covering
direct CLI
builds even when installation scripts were skipped. A required file already
loaded unpatched fails rather than attempting unsafe cache eviction.
Review/remove the repair when Gatsby gains native support for newer Sharp.

Run `npm run test:sharp-compat` for fresh-process native trim regressions.
Every Gatsby build also emits `FRESH_SHARP_NATIVE_PROOF` before bootstrap after
new PNG/WebP/AVIF outputs and an inline preview are processed in a unique temporary
directory. The proof records platform, Node, Sharp, libvips and librsvg versions;
a cached green deployment without this proof is insufficient for this PR's
hosting gate. For full-site fresh-image evidence, build with an empty `.cache`
and `public` directory and check the completed Sharp job count.
<!-- preview test -->
