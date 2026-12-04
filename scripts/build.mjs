import { copyFile, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBlog } from './build-blog.mjs';

async function copyDir(src, dest) {
  await mkdir(dest, { recursive: true });
  for (const entry of await readdir(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(from, to);
    } else if (entry.isFile() || (await stat(from)).isFile()) {
      await copyFile(from, to);
    }
  }
}

const root = fileURLToPath(new URL('../', import.meta.url));
await buildBlog();
await rm(`${root}dist`, { recursive: true, force: true });
await copyDir(`${root}site`, `${root}dist`);
await writeFile(`${root}dist/.nojekyll`, '');
console.log('Static site built in dist/');
