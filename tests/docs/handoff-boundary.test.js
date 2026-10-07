import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * The boundary this repository keeps toward a compiler:
 *   - it is the authority for aesthetic knowledge (rules, thresholds, provenance) and emits an explicit
 *     hand-off artefact (the AestheticConstraintSheet); it does not implement or enforce compiler logic;
 *   - the cross-repo binding is DEFERRED / UNBOUND: no compiler commit, schema version or contract hash is
 *     pinned or claimed anywhere, and no CI job reaches into another repository, until an independent
 *     binding task decides and verifies the consumer-side schema.
 * These tests make the second point impossible to break silently.
 */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

function* walk(rel) {
  const abs = join(ROOT, rel);
  if (!existsSync(abs)) return;
  if (statSync(abs).isFile()) { yield rel; return; }
  for (const name of readdirSync(abs).sort()) {
    if (['node_modules', '.git', 'dist'].includes(name)) continue;
    yield* walk(`${rel}/${name}`);
  }
}

// What would pin or vouch for a consumer. This file is not scanned, so it may name them.
const CLAIMS = /dc-contract|contract[-_.]pin|098b8e4|contract_hash|schema_version/;
const SCANNED = ['README.md', 'SKILL.md', 'skill.yaml', 'package.json', '.github', 'docs', 'playbooks', 'scripts', 'lib', 'rules'];

test('no document, script or CI file pins a compiler commit, schema version or contract hash', () => {
  const hits = [];
  for (const root of SCANNED) for (const f of walk(root)) if (CLAIMS.test(read(f))) hits.push(f);
  assert.deepEqual(hits, []);
});

test('there is no pin location: no contract/ directory and no *.pin.json file', () => {
  assert.ok(!existsSync(join(ROOT, 'contract')));
  const pins = [];
  for (const root of ['.', 'scripts', 'lib', 'rules', 'docs', 'playbooks']) {
    if (root === '.') { for (const f of readdirSync(ROOT)) if (/\.pin\.json$/.test(f)) pins.push(f); continue; }
    for (const f of walk(root)) if (/\.pin\.json$/.test(f)) pins.push(f);
  }
  assert.deepEqual(pins, []);
});

test('CI never reaches into another repository (no cross-repo checkout, no compiler job)', () => {
  for (const f of walk('.github/workflows')) {
    const t = read(f);
    assert.ok(!/design-compiler/.test(t), `${f} mentions design-compiler`);
    assert.ok(!/\.cross-repo/.test(t), `${f} uses a cross-repo checkout directory`);
    assert.ok(!/^\s+repository:\s/m.test(t), `${f} checks out another repository`);
  }
});

test('README and SKILL.md state the binding status explicitly: DEFERRED / UNBOUND', () => {
  for (const f of ['README.md', 'SKILL.md']) assert.match(read(f), /DEFERRED \/ UNBOUND/, f);
});

test('the skill emits constraints and decides nothing about enforcement: no engine or script imports a compiler', () => {
  const hits = [];
  for (const root of ['lib', 'scripts', 'rules']) {
    for (const f of walk(root)) {
      if (!/\.(m?js|cjs|ts)$/.test(f)) continue;
      const bad = read(f).split('\n').some((l) => /^\s*(import\b.*from|const .*require\()\s*['"][^'"]*(design-compiler|compiler-core|\.cross-repo)/.test(l));
      if (bad) hits.push(relative(ROOT, join(ROOT, f)));
    }
  }
  assert.deepEqual(hits, []);
});

// ---- PR6-R5-03: the forbidden-claim scan must cover the whole rules/ tree, not just rules/index.js ----

test('R5-03: the whole rules/ tree is in scope, carries legitimate external: provenance, and no forbidden pin', () => {
  assert.ok(SCANNED.includes('rules'), 'the boundary scan covers the whole rules/ tree');
  let externalRefs = 0;
  const claimHits = [];
  for (const f of walk('rules')) {
    const t = read(f);
    if (/external:hanjun88\/design-compiler@[0-9a-f]{7,40}/.test(t)) externalRefs++;
    if (CLAIMS.test(t)) claimHits.push(f);
  }
  assert.ok(externalRefs > 0, 'rules/sources carries legitimate external: design-compiler provenance (allowed)');
  assert.deepEqual(claimHits, [], 'no rules/** file carries a forbidden compiler/contract/schema pin');
});

test('R5-03: a forbidden pin in rules/families/** or rules/sources/** is caught; legitimate external provenance is not', () => {
  const base = mkdtempSync(join(tmpdir(), 'cas-rules-'));
  try {
    const mk = (rel, body) => { const abs = join(base, rel); mkdirSync(dirname(abs), { recursive: true }); writeFileSync(abs, body); };
    // ALLOWED: an external: ref naming a design-compiler commit is provenance, not a binding
    mk('rules/sources/core.json', JSON.stringify({ 'SRC-X': { kind: 'expert-judgment', ref: 'external:hanjun88/design-compiler@6465c9ff25aacbb4a4c21dcbd042bd3141e91db7:config/grammar-rules.json' } }, null, 2));
    // FORBIDDEN: a schema/contract pin hidden inside a family file and inside a source file
    mk('rules/families/EVIL.json', JSON.stringify({ family: 'EVIL', rules: [{ payload: { schema_version: '1.0.0' } }] }));
    mk('rules/sources/pin.json', JSON.stringify({ 'SRC-PIN': { contract_hash: 'deadbeef' } }));
    const hits = [];
    const walkAbs = function* (root, rel) {
      for (const name of readdirSync(rel ? join(root, rel) : root).sort()) {
        const childRel = rel ? `${rel}/${name}` : name;
        if (statSync(join(root, childRel)).isDirectory()) yield* walkAbs(root, childRel);
        else yield childRel;
      }
    };
    const rulesRoot = join(base, 'rules');
    for (const rel of walkAbs(rulesRoot, '')) if (CLAIMS.test(readFileSync(join(rulesRoot, rel), 'utf8'))) hits.push(rel);
    assert.deepEqual(hits.sort(), ['families/EVIL.json', 'sources/pin.json'],
      'the family pin and the source pin are both caught; the legitimate external: provenance is not flagged');
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
