export function test(name, fn) {
  if (typeof globalThis.__PORTFOLIO_TEST__ === 'function') {
    globalThis.__PORTFOLIO_TEST__(name, fn);
  } else {
    throw new Error('Run tests via `npm test` (node scripts/test.mjs).');
  }
}
