import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const tests = [];
globalThis.__PORTFOLIO_TEST__ = (name, fn) => {
  tests.push({ name, fn });
};

const testDir = new URL('../tests/', import.meta.url);
const files = (await readdir(testDir))
  .filter(name => name.endsWith('.test.mjs'))
  .sort();

for (const file of files) {
  await import(pathToFileURL(new URL(file, testDir).pathname).href);
}

let passed = 0;
let failed = 0;

for (const { name, fn } of tests) {
  try {
    await fn();
    passed += 1;
    console.log(`ok - ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`not ok - ${name}`);
    console.error(error);
  }
}

console.log(`\nTotal: ${tests.length}, Passed: ${passed}, Failed: ${failed}`);
if (failed > 0) process.exit(1);
