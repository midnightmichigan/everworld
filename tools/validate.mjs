// EVERWORLD validation suite — repeatable build gate (no dependencies).
// Runs the checks that were previously one-off manual audits in STATUS.md:
//   1. Syntax: `node --check` on every JS file (src/, sw.js, tools/).
//   2. Import graph: every relative import in src/ resolves to a real file;
//      the only bare specifier allowed is 'three' (pinned by the importmap).
//   3. Asset integrity: every local src/href in index.html exists on disk,
//      and every entry in the service worker's SHELL precache list exists.
//   4. JSON: manifest.webmanifest + capacitor.config.json parse and carry
//      their required fields.
//   5. Icons: PNG signature + IHDR dimensions match the sizes in filenames.
// Exit code 0 = all checks pass; 1 = at least one failure.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
const ok = (msg) => console.log(`  PASS ${msg}`);
const fail = (msg) => { failures++; console.log(`  FAIL ${msg}`); };

// --- 1. Syntax -------------------------------------------------------------
console.log('[1] Syntax (node --check)');
const jsFiles = [
  ...readdirSync(join(ROOT, 'src')).filter((f) => f.endsWith('.js')).map((f) => join('src', f)),
  'sw.js',
  ...readdirSync(join(ROOT, 'tools')).filter((f) => /\.(cjs|mjs|js)$/.test(f) && f !== 'validate.mjs').map((f) => join('tools', f)),
];
for (const rel of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', join(ROOT, rel)], { stdio: 'pipe' });
    ok(rel);
  } catch (e) {
    fail(`${rel}: ${String(e.stderr || e.message).split('\n')[0]}`);
  }
}

// --- 2. Import graph --------------------------------------------------------
console.log('[2] Import graph');
const importRe = /(?:from\s+|import\s+)['"]([^'"]+)['"]/g;
for (const rel of jsFiles.filter((f) => f.startsWith('src/'))) {
  const text = readFileSync(join(ROOT, rel), 'utf8');
  for (const m of text.matchAll(importRe)) {
    const spec = m[1];
    if (spec.startsWith('.')) {
      const target = resolve(ROOT, dirname(rel), spec);
      if (existsSync(target)) ok(`${rel} -> ${spec}`);
      else fail(`${rel} -> ${spec} (missing file)`);
    } else if (spec === 'three') {
      ok(`${rel} -> 'three' (importmap pin)`);
    } else {
      fail(`${rel} -> '${spec}' (bare specifier other than 'three')`);
    }
  }
}
const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');
if (/type="importmap"/.test(indexHtml) && indexHtml.includes('"three"')) ok('index.html importmap pins "three"');
else fail('index.html importmap missing or does not pin "three"');

// --- 3. Asset integrity ------------------------------------------------------
console.log('[3] Asset integrity');
for (const m of indexHtml.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const ref = m[1];
  if (/^(https?:|#|data:|mailto:)/.test(ref)) continue;
  const clean = ref.replace(/^\.\//, '');
  if (existsSync(join(ROOT, clean))) ok(`index.html -> ${clean}`);
  else fail(`index.html -> ${clean} (missing file)`);
}
const swText = readFileSync(join(ROOT, 'sw.js'), 'utf8');
const shellBlock = swText.match(/const SHELL = \[([\s\S]*?)\];/);
if (!shellBlock) {
  fail('sw.js SHELL list not found');
} else {
  for (const m of shellBlock[1].matchAll(/'([^']+)'/g)) {
    const clean = m[1].replace(/^\.\//, '');
    if (clean === '') continue; // './' = project root
    if (existsSync(join(ROOT, clean))) ok(`sw SHELL -> ${clean}`);
    else fail(`sw SHELL -> ${clean} (missing file; breaks offline precache)`);
  }
}

// --- 4. JSON configs ---------------------------------------------------------
console.log('[4] JSON configs');
try {
  const man = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  if (man.name && Array.isArray(man.icons) && man.icons.length >= 3 && man.display) ok('manifest.webmanifest (name, icons, display)');
  else fail('manifest.webmanifest missing name/icons/display');
  for (const icon of man.icons) {
    if (existsSync(join(ROOT, icon.src))) ok(`manifest icon -> ${icon.src}`);
    else fail(`manifest icon -> ${icon.src} (missing file)`);
  }
} catch (e) { fail(`manifest.webmanifest: ${e.message}`); }
try {
  const cap = JSON.parse(readFileSync(join(ROOT, 'capacitor.config.json'), 'utf8'));
  if (cap.appId) ok(`capacitor.config.json (appId ${cap.appId})`);
  else fail('capacitor.config.json missing appId');
} catch (e) { fail(`capacitor.config.json: ${e.message}`); }

// --- 5. Icon PNGs --------------------------------------------------------------
console.log('[5] Icon PNGs');
const expectedIcons = { 'icon-192.png': 192, 'icon-512.png': 512, 'icon-180.png': 180, 'icon-512-maskable.png': 512 };
for (const [name, size] of Object.entries(expectedIcons)) {
  const buf = readFileSync(join(ROOT, 'icons', name));
  const sigOk = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const w = buf.readUInt32BE(16); const h = buf.readUInt32BE(20);
  if (sigOk && w === size && h === size) ok(`${name} (${w}x${h})`);
  else fail(`${name}: signature=${sigOk} dims=${w}x${h}, expected ${size}x${size}`);
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
