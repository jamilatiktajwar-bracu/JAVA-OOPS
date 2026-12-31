// Docs truth smoke: every Spring controller route must appear in docs/API.md,
// and the README/status docs must not resurrect stale claims. Run: node web/docs-truth-smoke.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let failures = 0;
const check = (ok, label) => { if (!ok) { failures++; console.error('FAIL', label); } };

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const routes = new Set();
for (const file of walk(path.join(root, 'backend/src/main/java')).filter(f => f.endsWith('.java'))) {
  const text = fs.readFileSync(file, 'utf8');
  if (!text.includes('@RestController') && !text.includes('@Controller')) continue;
  const base = (text.match(/@RequestMapping\("([^"]*)"\)/) || [])[1] || '';
  for (const m of text.matchAll(/@(Get|Post|Put|Delete|Patch)Mapping(?:\(\s*(?:value\s*=\s*)?"([^"]*)")?/g)) {
    routes.add(`${m[1].toUpperCase()} ${base}${m[2] || ''}`);
  }
}
check(routes.size > 100, `route extraction sanity (got ${routes.size})`);

const api = fs.readFileSync(path.join(root, 'docs/API.md'), 'utf8');
for (const route of routes) {
  const [method, routePath] = route.split(' ');
  check(api.includes(`| ${method} | \`${routePath}\` |`), `API.md documents ${route}`);
}
check(api.includes(`Total routes: **${routes.size}**`), 'API.md total matches code');

const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
for (const doc of ['docs/ARCHITECTURE.md', 'docs/API.md', 'docs/STATUS.md', 'docs/RUNBOOKS.md']) {
  check(readme.includes(doc), `README links ${doc}`);
  check(fs.existsSync(path.join(root, doc)), `${doc} exists`);
}
check(!readme.includes('streaming pipeline, payment integration'), 'README has no stale future-work claim');

const status = fs.readFileSync(path.join(root, 'docs/STATUS.md'), 'utf8');
check(status.includes('fail-closed') && status.includes('sandbox'), 'STATUS states fail-closed + sandbox-only payments');
const arch = fs.readFileSync(path.join(root, 'docs/ARCHITECTURE.md'), 'utf8');
check(arch.includes('ObjectStorage') && arch.includes('FFmpeg'), 'ARCHITECTURE covers storage + transcoding');

if (failures) { console.error(`docs-truth smoke: ${failures} failure(s)`); process.exit(1); }
console.log(`docs-truth smoke ok (${routes.size} routes documented)`);
