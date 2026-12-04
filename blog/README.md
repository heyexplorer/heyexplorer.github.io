# Writing Blog Posts

Add any `.md` file to this folder (`blog/<slug>.md`) with frontmatter at the top:

```markdown
---
title: Your post title
date: 2026-12-04
category: Backend · Auth
summary: One- or two-sentence summary shown on the homepage and blog index.
---

Your Markdown content here...
```

Then build and push:

```sh
npm run build
git add blog/ site/blog/ site/index.html site/sitemap.xml
git commit -m "Add blog post"
git push origin main
```

GitHub Actions (`.github/workflows/publish.yml`) also runs `npm run build` automatically on push, so adding a `.md` file directly on GitHub and committing to `main` builds and publishes it automatically.
