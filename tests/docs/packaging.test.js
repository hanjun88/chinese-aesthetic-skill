import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { contextKey } from '../../lib/rules/derive.js';
import { emitSheet, enumerateContexts } from '../../scripts/lib/sheet-emitter.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** All files below `dir` as sorted posix paths relative to `dir`. */
function listFiles(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listFiles(p, base));
    else out.push(relative(base, p).split('\\').join('/'));
  }
  return out.sort();
}

// `pack-skill.cjs --out <dir>` is the dry-run: it collects, copies and self-checks without installing anywhere
const out = mkdtempSync(join(tmpdir(), 'cas-pack-'));
after(() => rmSync(out, { recursive: true, force: true }));
const pack = spawnSync(process.execPath, ['scripts/pack-skill.cjs', '--out', out], { cwd: ROOT, encoding: 'utf8' });
const packed = listFiles(out);
const has = (rel) => packed.includes(rel);

test('the pack succeeds and its self-check (which runs emit-sheet from the pack) passes', () => {
  assert.equal(pack.status, 0, pack.stdout + pack.stderr);
  assert.match(pack.stdout, /自检通过/);
});

test('the registry is part of the skill: rules/ ships complete, and there is no contract/ pin to ship while the binding is deferred', () => {
  const inRepo = listFiles(join(ROOT, 'rules')).map((f) => `rules/${f}`);
  assert.ok(inRepo.length > 0);
  for (const f of inRepo) assert.ok(has(f), `${f} is missing from the pack`);
  assert.ok(has('rules/index.js') && has('rules/vocabulary.json') && has('rules/superseded.json'));
  assert.deepEqual(packed.filter((f) => f.startsWith('contract/')), []);
});

test('everything the registry and the sheet emitter import ships too: lib/, scripts/ and scripts/lib/', () => {
  for (const f of ['lib/index.js', 'lib/rules/registry.js', 'lib/rules/derive.js', 'scripts/emit-sheet.mjs', 'scripts/lib/sheet-emitter.mjs', 'scripts/lib/jcs.mjs', 'scripts/lint-rules.mjs', 'scripts/lint-docs.mjs', 'SKILL.md', 'skill.yaml', 'package.json']) {
    assert.ok(has(f), `${f} is missing from the pack`);
  }
});

test('the UI demo sources, CI config, lock files and reference images stay out of the pack', () => {
  assert.deepEqual(packed.filter((f) => /^(src|\.github|node_modules|dist|\.git)\//.test(f)), []);
  assert.deepEqual(packed.filter((f) => /(^|\/)(bun\.lock|package-lock\.json)$/.test(f) || /\.(jpe?g|png|webp|gif|mp4|mov)$/i.test(f)), []);
});

test('the packed skill can run `node scripts/emit-sheet.mjs --list` and lists the repo\'s contexts', () => {
  const r = spawnSync(process.execPath, ['scripts/emit-sheet.mjs', '--list'], { cwd: out, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const { valid, excluded } = enumerateContexts();
  assert.deepEqual(JSON.parse(r.stdout), { valid: valid.map(contextKey), excluded: excluded.map(contextKey) });
});

test('the packed skill emits the same AestheticConstraintSheet as the repository (non-git copy: SKILL_COMMIT)', () => {
  const sha = 'a'.repeat(40);
  const ctx = { period: 'SONG', material: 'STONE', lighting: 'DIM', scene_type: 'OBJECT_STUDY' };
  // GIT_CEILING_DIRECTORIES: the pack must behave as a copy that is not inside any git checkout
  const env = { ...process.env, SKILL_COMMIT: sha, GIT_CEILING_DIRECTORIES: dirname(out) };
  const r = spawnSync(process.execPath, ['scripts/emit-sheet.mjs', '--period', ctx.period, '--material', ctx.material, '--lighting', ctx.lighting, '--scene-type', ctx.scene_type], { cwd: out, encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `${JSON.stringify(emitSheet(ctx, { state: { commit: sha, dirty: false } }), null, 2)}\n`);
});

test('without SKILL_COMMIT a non-git copy refuses to emit a sheet instead of inventing provenance', () => {
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: dirname(out) };
  delete env.SKILL_COMMIT;
  const r = spawnSync(process.execPath, ['scripts/emit-sheet.mjs', '--period', 'SONG', '--material', 'STONE', '--lighting', 'DIM'], { cwd: out, encoding: 'utf8', env });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SKILL_COMMIT/);
});

// A pack installed under an unrelated consumer repository (<consumer>/.claude/skills/<name>, node_modules) sits inside ANOTHER git
// work tree. It must report the SKILL_COMMIT it was given, never the consumer's HEAD or dirty flag (review finding PR6-R7-01).
const scratch = [];
after(() => { for (const d of scratch) rmSync(d, { recursive: true, force: true }); });

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    if (statSync(from).isDirectory()) copyTree(from, join(dst, name));
    else copyFileSync(from, join(dst, name));
  }
}

/** A consumer repository with one commit and a copy of the pack installed under .claude/skills/cas (untracked: the consumer is dirty). */
function consumerWithPack() {
  const consumer = mkdtempSync(join(tmpdir(), 'cas-consumer-'));
  scratch.push(consumer);
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'SKILL_COMMIT')),
    GIT_CEILING_DIRECTORIES: dirname(consumer),
  };
  const git = (...args) => {
    const r = spawnSync('git', ['-c', 'user.name=cas-test', '-c', 'user.email=cas-test@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: consumer, env, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-q');
  writeFileSync(join(consumer, 'app.txt'), 'consumer\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'consumer commit');
  const nested = join(consumer, '.claude', 'skills', 'cas');
  copyTree(out, nested);
  return { consumerHead: git('rev-parse', 'HEAD'), nested, env };
}
const EMIT = ['scripts/emit-sheet.mjs', '--period', 'SONG', '--material', 'STONE', '--lighting', 'DIM', '--scene-type', 'OBJECT_STUDY'];

test('a pack nested under an unrelated consumer repository emits SKILL_COMMIT, never the consumer\'s HEAD, and the same bytes as a pack outside any repository', () => {
  const sha = 'a'.repeat(40);
  const { consumerHead, nested, env } = consumerWithPack();
  const inside = spawnSync(process.execPath, EMIT, { cwd: nested, encoding: 'utf8', env: { ...env, SKILL_COMMIT: sha } });
  assert.equal(inside.status, 0, inside.stderr);
  const sheet = JSON.parse(inside.stdout);
  assert.equal(sheet.source_ref.commit, sha);
  assert.notEqual(sheet.source_ref.commit, consumerHead);
  assert.equal(sheet.source_ref.dirty, false);
  assert.equal(sheet.binding.status, 'UNBOUND');
  const outside = spawnSync(process.execPath, EMIT, { cwd: out, encoding: 'utf8', env: { ...env, SKILL_COMMIT: sha, GIT_CEILING_DIRECTORIES: dirname(out) } });
  assert.equal(outside.status, 0, outside.stderr);
  assert.equal(inside.stdout, outside.stdout);
});

test('without SKILL_COMMIT a pack nested under a consumer repository refuses and prints no sheet instead of attributing the consumer\'s HEAD', () => {
  const { consumerHead, nested, env } = consumerWithPack();
  const r = spawnSync(process.execPath, EMIT, { cwd: nested, encoding: 'utf8', env });
  assert.notEqual(r.status, 0);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /SKILL_COMMIT/);
  assert.ok(!r.stderr.includes(consumerHead));
});

test('the engines of the pack load their thresholds from the packed registry and behave like the repository\'s', async () => {
  const mod = await import(pathToFileURL(join(out, 'lib', 'index.js')).href);
  const repo = await import(pathToFileURL(join(ROOT, 'lib', 'index.js')).href);
  assert.equal(mod.ENGINE_COUNT, 10);
  const design = { voidRatio: 0.65, colors: ['#E8E4D9', '#2C3E50', '#B8860B'], brightnessRatio: 4, buildingToHumanRatio: 10 };
  assert.deepEqual(mod.chineseness.assessChineseness(design), repo.chineseness.assessChineseness(design));
  assert.deepEqual(mod.spatialEngine.generateSpatialOrder({ sceneType: 'landscape' }), repo.spatialEngine.generateSpatialOrder({ sceneType: 'landscape' }));
});

test('the packed SKILL.md keeps its frontmatter', () => {
  assert.match(readFileSync(join(out, 'SKILL.md'), 'utf8'), /^---\nname: \S+/);
});
