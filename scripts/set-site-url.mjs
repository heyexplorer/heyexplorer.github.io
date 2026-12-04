import { readFile, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const url = process.argv[2]?.replace(/\/$/, '');
const allowed = [
  'https://heyexplorer.github.io/prkhr.github.io',
  'https://heyexplorer.github.io',
  'https://prkhr.me',
];
if (!allowed.includes(url)) {
  throw new Error(`Use one of: ${allowed.join(', ')}`);
}
const pattern = /https:\/\/(?:heyexplorer\.github\.io\/prkhr\.github\.io|heyexplorer\.github\.io|prakharpandey999\.github\.io\/prkhr\.github\.io|prakharpandey999\.github\.io|prkhr\.me)\//gi;
for (const file of ['index.html', 'privacy.html', 'robots.txt', 'sitemap.xml']) {
  const path = new URL(`../site/${file}`, import.meta.url);
  const content = await readFile(path, 'utf8');
  await writeFile(path, content.replaceAll(pattern, `${url}/`));
}
const cname = new URL('../site/CNAME', import.meta.url);
if (url === 'https://prkhr.me') await writeFile(cname, 'prkhr.me\n');
else await rm(cname, { force: true });
if (
  existsSync(new URL('../blog', import.meta.url)) &&
  existsSync(new URL('./build-blog.mjs', import.meta.url))
) {
  const { buildBlog } = await import('./build-blog.mjs');
  await buildBlog();
}
console.log(`Canonical, structured data, sharing URLs, sitemap, robots and CNAME now use ${url}/.`);
