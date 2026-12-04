import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const blogSourceDir = join(rootDir, 'blog');
const siteDir = join(rootDir, 'site');
const siteBlogDir = join(siteDir, 'blog');

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (/^(?:https?:\/\/|\/|#|\.\/|\.\.\/)/i.test(trimmed)) return escapeHtml(trimmed);
  return '#';
}

function formatInline(text) {
  const tokens = [];
  const withCode = String(text).replace(/`([^`]+)`/g, (_, code) => {
    const id = `@@CODE_${tokens.length}@@`;
    tokens.push(`<code>${escapeHtml(code)}</code>`);
    return id;
  });
  const escaped = escapeHtml(withCode)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const external = /^https?:\/\//i.test(url.trim());
      const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a class="reference-link" href="${safeUrl(url)}"${attrs}>${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return escaped.replace(/@@CODE_(\d+)@@/g, (_, idx) => tokens[Number(idx)]);
}

export function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error('Markdown post must start with --- frontmatter ---');
  }
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (key) meta[key] = val;
  }
  for (const required of ['title', 'date', 'category', 'summary']) {
    if (!meta[required]) throw new Error(`Missing frontmatter field "${required}"`);
  }
  return { meta, body: match[2].trim() };
}

export function markdownToHtml(markdown) {
  const lines = markdown.split(/\r?\n/);
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }

    const fence = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
    if (fence) {
      const lang = fence[1];
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<pre><code${cls}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{2,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${formatInline(heading[2].trim())}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      out.push('<hr>');
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote><p>${formatInline(quoteLines.join(' '))}</p></blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].replace(/^[-*]\s+/, '').trim())}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].replace(/^\d+\.\s+/, '').trim())}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(?:```|#{2,4}\s|>\s?|[-*]\s+|\d+\.\s+|---+$)/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${formatInline(paraLines.join(' '))}</p>`);
  }

  return out.join('\n      ');
}

function formatDisplayDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function estimateReadTime(markdown) {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

function siteHeader(prefix) {
  return `<a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header wrap">
    <a class="wordmark" href="${prefix}" aria-label="Prakhar Pandey — home">prakhar<span>pandey</span></a>
    <nav aria-label="Main navigation">
      <a href="${prefix}#work">Work</a>
      <a href="${prefix}#experience">Experience</a>
      <a href="${prefix}#achievements">Achievements</a>
      <a href="${prefix}blog/">Blog</a>
      <a href="${prefix}#contact">Contact</a>
    </nav>
    <a class="header-cv" href="${prefix}assets/cv-one-page.pdf?v=20261204b" target="_blank" rel="noopener" aria-label="View CV (PDF)">CV <span aria-hidden="true">↗</span></a>
    <button class="theme-toggle" id="theme-toggle" type="button" aria-label="Switch to dark theme" hidden>
      <svg class="theme-moon" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20.7 13.1A9 9 0 0 1 10.9 3.3a9 9 0 1 0 9.8 9.8Z"/></svg>
      <svg class="theme-sun" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></svg>
      <span id="theme-label">Dark</span>
    </button>
  </header>`;
}

function siteFooter(prefix, year) {
  return `<footer class="site-footer wrap">
    <a class="wordmark" href="${prefix}" aria-label="Prakhar Pandey — Home">prakhar<span>pandey</span></a>
    <p>Prakhar Pandey <span>© ${year}</span></p>
    <a href="#main">Back to top <span aria-hidden="true">↑</span></a>
  </footer>`;
}

function renderPostPage(post, canonicalRoot) {
  const canonical = `${canonicalRoot}blog/${post.slug}.html`;
  const year = post.date.slice(0, 4) || '2026';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(post.summary)}">
  <meta name="author" content="Prakhar Pandey">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#f7f6f0">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com/cdn-cgi/rum; base-uri 'self'; object-src 'none'">
  <link rel="canonical" href="${canonical}">
  <meta property="og:site_name" content="Prakhar Pandey">
  <meta property="og:title" content="${escapeHtml(post.title)} — Prakhar Pandey">
  <meta property="og:description" content="${escapeHtml(post.summary)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${canonicalRoot}assets/social-card.png">
  <meta name="twitter:card" content="summary_large_image">
  <title>${escapeHtml(post.title)} | Prakhar Pandey</title>
  <link rel="icon" href="../favicon.svg?v=20261204" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../apple-touch-icon.png">
  <link rel="preload" href="../fonts/newsreader-regular.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
  <script src="../theme.js"></script>
  <link rel="stylesheet" href="../styles.css?v=20261204c">
</head>
<body>
  ${siteHeader('../')}
  <main id="main" class="blog-article wrap">
    <p class="blog-back"><a href="./">← All posts</a></p>
    <header class="blog-header">
      <p class="eyebrow">${escapeHtml(post.category)} · ${escapeHtml(formatDisplayDate(post.date))} · ${escapeHtml(post.readTime)}</p>
      <h1>${escapeHtml(post.title)}</h1>
      <p class="blog-summary">${escapeHtml(post.summary)}</p>
    </header>
    <article class="blog-body">
      ${post.html}
    </article>
    <footer class="blog-article-footer">
      <a class="button button-secondary" href="./">All posts <span aria-hidden="true">←</span></a>
      <a class="button" href="../#contact">Get in touch <span aria-hidden="true">↗</span></a>
    </footer>
  </main>
  ${siteFooter('../', year)}
  <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"af741668e5cf4840bc7b0750088748c9"}'></script>
</body>
</html>
`;
}

function renderIndexPage(posts, canonicalRoot) {
  const canonical = `${canonicalRoot}blog/`;
  const content = posts.length
    ? `<div class="guide-grid">\n${posts.map(post => `      <a class="guide" href="${post.slug}.html">
        <span class="guide-category">${escapeHtml(post.category)} · ${escapeHtml(formatDisplayDate(post.date))}</span>
        <h3>${escapeHtml(post.title)}</h3>
        <p>${escapeHtml(post.summary)}</p>
        <span class="guide-read">Read post · ${escapeHtml(post.readTime)} <span aria-hidden="true">↗</span></span>
      </a>`).join('\n')}\n    </div>`
    : `<div class="blog-empty">
      <p>No posts published yet — engineering write-ups coming soon.</p>
      <p><a class="button button-secondary" href="../">Back to portfolio <span aria-hidden="true">←</span></a></p>
    </div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Engineering notes on authentication infrastructure, low-latency backends, HAProxy, and distributed systems by Prakhar Pandey.">
  <meta name="author" content="Prakhar Pandey">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#f7f6f0">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com/cdn-cgi/rum; base-uri 'self'; object-src 'none'">
  <link rel="canonical" href="${canonical}">
  <meta property="og:site_name" content="Prakhar Pandey">
  <meta property="og:title" content="Blog — Prakhar Pandey">
  <meta property="og:description" content="Engineering notes on authentication infrastructure, low-latency backends, HAProxy, and distributed systems.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${canonicalRoot}assets/social-card.png">
  <meta name="twitter:card" content="summary_large_image">
  <title>Blog | Prakhar Pandey</title>
  <link rel="icon" href="../favicon.svg?v=20261204" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../apple-touch-icon.png">
  <link rel="preload" href="../fonts/newsreader-regular.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
  <script src="../theme.js"></script>
  <link rel="stylesheet" href="../styles.css?v=20261204c">
</head>
<body>
  ${siteHeader('../')}
  <main id="main" class="section wrap">
    <div class="section-heading">
      <p class="eyebrow">Blog</p>
      <h1>Engineering notes.</h1>
      <p>Deep dives on authentication architecture, latency optimization, proxies, and backend systems.</p>
    </div>
    ${content}
  </main>
  ${siteFooter('../', '2026')}
  <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"af741668e5cf4840bc7b0750088748c9"}'></script>
</body>
</html>
`;
}

function renderHomepageSection(posts) {
  if (!posts.length) return '';
  const cards = posts.slice(0, 4).map(post => `        <a class="guide" href="blog/${post.slug}.html">
          <span class="guide-category">${escapeHtml(post.category)} · ${escapeHtml(formatDisplayDate(post.date))}</span>
          <h3>${escapeHtml(post.title)}</h3>
          <p>${escapeHtml(post.summary)}</p>
          <span class="guide-read">Read post · ${escapeHtml(post.readTime)} <span aria-hidden="true">↗</span></span>
        </a>`).join('\n');
  return `    <section class="section wrap" id="writing" aria-labelledby="writing-title">
      <div class="section-heading">
        <p class="eyebrow">Writing</p>
        <h2 id="writing-title">Engineering notes.</h2>
        <p>Write-ups on authentication infrastructure, proxy edge logic, and keeping backend tail latency low.</p>
      </div>
      <div class="guide-grid">
${cards}
      </div>
      <p class="writing-more"><a class="text-link" href="blog/">All blog posts <span aria-hidden="true">→</span></a></p>
    </section>\n`;
}

export async function buildBlog() {
  const indexHtmlPath = join(siteDir, 'index.html');
  const indexHtml = await readFile(indexHtmlPath, 'utf8');
  const canonicalMatch = indexHtml.match(/<link rel="canonical" href="([^"]+)"/);
  const canonicalRoot = canonicalMatch ? canonicalMatch[1] : 'https://heyexplorer.github.io/';
  const profileModifiedMatch = indexHtml.match(/"dateModified":\s*"([^"]+)"/);
  const homeLastmod = profileModifiedMatch ? profileModifiedMatch[1] : '2026-12-04T09:30:00Z';

  const entries = (await readdir(blogSourceDir))
    .filter(name => name.endsWith('.md') && name.toLowerCase() !== 'readme.md');

  const posts = [];
  for (const file of entries) {
    const slug = basename(file, '.md');
    const raw = await readFile(join(blogSourceDir, file), 'utf8');
    const { meta, body } = parseFrontmatter(raw);
    posts.push({
      slug,
      title: meta.title,
      date: meta.date,
      category: meta.category,
      summary: meta.summary,
      readTime: estimateReadTime(body),
      html: markdownToHtml(body),
    });
  }

  posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

  await rm(siteBlogDir, { recursive: true, force: true });
  await mkdir(siteBlogDir, { recursive: true });
  await writeFile(join(siteBlogDir, 'index.html'), renderIndexPage(posts, canonicalRoot));
  for (const post of posts) {
    await writeFile(join(siteBlogDir, `${post.slug}.html`), renderPostPage(post, canonicalRoot));
  }

  const startMarker = '<!-- BLOG_SECTION:START -->';
  const endMarker = '<!-- BLOG_SECTION:END -->';
  if (indexHtml.includes(startMarker) && indexHtml.includes(endMarker)) {
    const sectionHtml = renderHomepageSection(posts);
    const updatedIndex = indexHtml.replace(
      /<!-- BLOG_SECTION:START -->[\s\S]*?<!-- BLOG_SECTION:END -->/,
      sectionHtml ? `${startMarker}\n${sectionHtml}    ${endMarker}` : `${startMarker}\n    ${endMarker}`
    );
    await writeFile(indexHtmlPath, updatedIndex);
  }

  const urls = [
    `  <url>\n    <loc>${canonicalRoot}</loc>\n    <lastmod>${homeLastmod}</lastmod>\n  </url>`,
    `  <url>\n    <loc>${canonicalRoot}blog/</loc>\n    <lastmod>${homeLastmod}</lastmod>\n  </url>`,
    ...posts.map(post =>
      `  <url>\n    <loc>${canonicalRoot}blog/${post.slug}.html</loc>\n    <lastmod>${post.date}T00:00:00Z</lastmod>\n  </url>`
    ),
  ];
  await writeFile(
    join(siteDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  );

  return posts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const posts = await buildBlog();
  console.log(`Built ${posts.length} blog post(s) in site/blog/`);
}
