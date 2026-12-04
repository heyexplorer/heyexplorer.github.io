import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseFrontmatter, markdownToHtml } from '../scripts/build-blog.mjs';
import { test } from './_harness.mjs';

test('parses markdown frontmatter and rejects missing required keys', () => {
  const { meta, body } = parseFrontmatter(`---
title: Test Post
date: 2026-12-04
category: Backend
summary: Short summary
---

Hello **world**.`);
  assert.equal(meta.title, 'Test Post');
  assert.equal(meta.date, '2026-12-04');
  assert.equal(body, 'Hello **world**.');

  assert.throws(() => parseFrontmatter('---\ntitle: Missing fields\n---\nBody'), /Missing frontmatter field/);
});

test('markdown renderer escapes unsafe HTML and formats headings, code, and safe links', () => {
  const html = markdownToHtml(`## Heading <script>alert(1)</script>

Paragraph with \`inline <tag>\`, **bold**, and [link](https://example.com) plus [bad](javascript:alert(1)).

\`\`\`python
print("hi")
\`\`\``);
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('<code>inline &lt;tag&gt;</code>'));
  assert.ok(html.includes('<strong>bold</strong>'));
  assert.ok(html.includes('href="https://example.com"'));
  assert.ok(!html.includes('javascript:alert'));
  assert.ok(html.includes('<pre><code class="language-python">print(&quot;hi&quot;)</code></pre>'));
});

test('blog index renders cleanly with zero posts and keeps valid navigation links', async () => {
  const blogRoot = new URL('../site/blog/', import.meta.url);
  const indexHtml = await readFile(new URL('index.html', blogRoot), 'utf8');
  assert.match(indexHtml, /Engineering notes\./);
  assert.ok(indexHtml.includes('../styles.css'));
  assert.ok(indexHtml.includes('../theme.js'));
  assert.match(indexHtml, /No posts published yet/);
});
