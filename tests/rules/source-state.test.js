import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sourceState } from '../../scripts/lib/sheet-emitter.mjs';

/*
 * Where a sheet's `source_ref.commit` comes from (review finding PR6-R7-01).
 *
 * A skill installed as `<consumer>/.claude/skills/<name>`, or under `<consumer>/node_modules`, sits inside ANOTHER
 * repository: asking git from there answers with the consumer's HEAD, which is not a commit of this skill. The rules,
 * each pinned below:
 *   - an explicit SKILL_COMMIT is the skill commit (a malformed one is an error, never ignored);
 *   - git is believed only when the skill root is itself the top of a git work tree (a real checkout, a submodule);
 *   - otherwise there is no skill commit to report and emission refuses; it never borrows an enclosing repository's HEAD.
 */

// Scratch space. GIT_CEILING_DIRECTORIES stops git from walking above it, so "outside any repository" really is.
const base = realpathSync(mkdtempSync(join(tmpdir(), 'cas-state-')));
after(() => rmSync(base, { recursive: true, force: true }));
const ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'SKILL_COMMIT')),
  GIT_CEILING_DIRECTORIES: base,
};
const SKILL_SHA = 'a'.repeat(40);

let seq = 0;
const dir = (...sub) => {
  const d = join(base, `t${seq++}`, ...sub);
  mkdirSync(d, { recursive: true });
  return d;
};
const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=cas-test', '-c', 'user.email=cas-test@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/** A git work tree at `cwd` holding one commit (plus the given files); returns its HEAD. The content is the path, so no two fixtures share a sha. */
function repo(cwd, files = {}) {
  git(cwd, 'init', '-q');
  writeFileSync(join(cwd, 'f.txt'), `${cwd}\n`);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(cwd, name), text);
  git(cwd, 'add', '-A');
  git(cwd, 'commit', '-q', '-m', `fixture ${cwd}`);
  return git(cwd, 'rev-parse', 'HEAD');
}

/** Run `fn` with these variables set in the REAL process environment (undefined deletes), which is what git inherits by default. */
function withProcessEnv(vars, fn) {
  const saved = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  const apply = (v) => { for (const [k, val] of Object.entries(v)) { if (val === undefined) delete process.env[k]; else process.env[k] = val; } };
  apply(vars);
  try { return fn(); } finally { apply(saved); }
}

test('A: a real skill checkout derives its own commit from git, and is dirty only when its tree is', () => {
  const root = dir();
  const head = repo(root);
  assert.deepEqual(sourceState(root, ENV), { commit: head, dirty: false });
  writeFileSync(join(root, 'scratch.txt'), 'untracked\n');
  assert.deepEqual(sourceState(root, ENV), { commit: head, dirty: true });
});

test('an explicit SKILL_COMMIT identifies the skill commit even inside a real checkout; the real dirty flag survives only when it is the checkout\'s own HEAD', () => {
  const root = dir();
  const head = repo(root);
  writeFileSync(join(root, 'scratch.txt'), 'untracked\n');
  assert.deepEqual(sourceState(root, { ...ENV, SKILL_COMMIT: head }), { commit: head, dirty: true });
  assert.deepEqual(sourceState(root, { ...ENV, SKILL_COMMIT: SKILL_SHA }), { commit: SKILL_SHA, dirty: false });
});

test('B: a packaged copy outside any git repository takes SKILL_COMMIT, and without it refuses', () => {
  const root = dir();
  assert.deepEqual(sourceState(root, { ...ENV, SKILL_COMMIT: SKILL_SHA }), { commit: SKILL_SHA, dirty: false });
  assert.throws(() => sourceState(root, ENV), /cannot determine the skill commit[\s\S]*SKILL_COMMIT/);
});

test('C: a copy nested inside an unrelated consumer repository takes SKILL_COMMIT: never the consumer\'s HEAD, never the consumer\'s dirty flag', () => {
  const consumer = dir();
  const consumerHead = repo(consumer);
  const nested = join(consumer, '.claude', 'skills', 'cas');
  mkdirSync(nested, { recursive: true });
  writeFileSync(join(nested, 'SKILL.md'), '# the pack\n'); // untracked inside the consumer: the consumer reports dirty
  const state = sourceState(nested, { ...ENV, SKILL_COMMIT: SKILL_SHA });
  assert.deepEqual(state, { commit: SKILL_SHA, dirty: false });
  assert.notEqual(state.commit, consumerHead);
});

test('D: a nested copy without SKILL_COMMIT never silently inherits the consumer\'s HEAD: it refuses (tracked, untracked and git-ignored locations alike)', () => {
  const consumer = dir();
  repo(consumer, { '.gitignore': 'node_modules/\n' });
  for (const sub of [['.claude', 'skills', 'cas'], ['node_modules', 'chinese-aesthetic-skill'], ['a', 'b', 'c']]) {
    const nested = join(consumer, ...sub);
    mkdirSync(nested, { recursive: true });
    assert.throws(() => sourceState(nested, ENV), /cannot determine the skill commit/, sub.join('/'));
  }
});

test('D2: git location variables in the process environment (a consumer\'s hook or wrapper) never redirect the skill\'s provenance', () => {
  const consumer = dir();
  const consumerHead = repo(consumer);
  const elsewhere = dir(); // a plain copy that is not inside the consumer
  const own = dir();
  const ownHead = repo(own);
  assert.notEqual(ownHead, consumerHead);
  for (const hostile of [{ GIT_DIR: join(consumer, '.git') }, { GIT_DIR: join(consumer, '.git'), GIT_WORK_TREE: consumer }]) {
    const label = Object.keys(hostile).join('+');
    const vars = { ...hostile, GIT_CEILING_DIRECTORIES: base, SKILL_COMMIT: undefined };
    withProcessEnv(vars, () => {
      assert.throws(() => sourceState(elsewhere), /cannot determine the skill commit/, label);
      assert.deepEqual(sourceState(own), { commit: ownHead, dirty: false }, label); // a real checkout still reads its own repository
    });
    withProcessEnv({ ...vars, SKILL_COMMIT: SKILL_SHA }, () => {
      assert.deepEqual(sourceState(elsewhere), { commit: SKILL_SHA, dirty: false }, label);
    });
  }
});

test('a skill checkout that is itself nested in a consumer repository (a submodule or vendored clone) still reports its own commit', () => {
  const consumer = dir();
  const consumerHead = repo(consumer);
  const vendored = join(consumer, 'vendor', 'cas');
  mkdirSync(vendored, { recursive: true });
  const ownHead = repo(vendored);
  const state = sourceState(vendored, ENV);
  assert.deepEqual(state, { commit: ownHead, dirty: false });
  assert.notEqual(state.commit, consumerHead);
});

test('a malformed SKILL_COMMIT is an error, never silently ignored (an empty one is "not set")', () => {
  const real = dir();
  const head = repo(real);
  const plain = dir();
  for (const bad of ['abc123', 'A'.repeat(40), 'a'.repeat(39), 'a'.repeat(41), 'HEAD']) {
    assert.throws(() => sourceState(real, { ...ENV, SKILL_COMMIT: bad }), /SKILL_COMMIT must be/, `real checkout, ${bad}`);
    assert.throws(() => sourceState(plain, { ...ENV, SKILL_COMMIT: bad }), /SKILL_COMMIT must be/, `plain copy, ${bad}`);
  }
  assert.deepEqual(sourceState(real, { ...ENV, SKILL_COMMIT: '' }), { commit: head, dirty: false });
});

test('E: the state is a pure function of the copy and its declaration: identical inputs give identical results wherever the copy lives', () => {
  const consumer = dir();
  repo(consumer);
  const nested = join(consumer, '.claude', 'skills', 'cas');
  mkdirSync(nested, { recursive: true });
  const plain = dir();
  const env = { ...ENV, SKILL_COMMIT: SKILL_SHA };
  const states = [sourceState(plain, env), sourceState(plain, env), sourceState(nested, env)];
  assert.deepEqual(states[1], states[0]);
  assert.deepEqual(states[2], states[0]);
});
