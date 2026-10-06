import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGISTRY } from '../../lib/rules/registry.js';

/*
 * PR6-R2-01 regression guard. A repo-local provenance ref looks like `git:<40-hex sha>:<path>` and must
 * resolve to a real file at that commit. SRC-HIST-STRUCTURAL-V1 used to point at 775d8a2 (the v1.0.0 initial
 * commit, which has no lib/ directory at all) instead of 29097c9, where lib/chineseness.js was introduced.
 *
 * Cross-repo `external:owner/repo@sha:path` refs are provenance for migrated numbers; they live in another
 * repository and are not resolved here (lint-rules already counts them as unverifiable). The file-at-commit
 * check needs git history: in a shallow clone (CI checks out the PR merge commit at depth 1) the referenced
 * commit object is absent, so that part is skipped there. The format check always runs, and the resolution
 * and the differential negative control run wherever the history is present (local dev, a full-history run).
 */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const GIT_REF = /^git:([0-9a-f]{40}):(.+)$/;

const git = (...args) =>
  execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const haveGit = () => { try { git('rev-parse', '--git-dir'); return true; } catch { return false; } };
const commitPresent = (sha) => { try { return git('cat-file', '-t', sha) === 'commit'; } catch { return false; } };
const pathAtCommit = (sha, path) => { try { git('cat-file', '-e', `${sha}:${path}`); return true; } catch { return false; } };

function repoLocalGitRefs() {
  const out = [];
  for (const [id, s] of Object.entries(REGISTRY.sources)) {
    const ref = s.ref ?? '';
    if (!ref.startsWith('git:')) continue; // external: / guideline / doc refs are out of scope here
    const m = GIT_REF.exec(ref);
    assert.ok(m, `source ${id}: malformed repo-local git ref ${JSON.stringify(ref)} (expected git:<40-hex>:<path>)`);
    out.push({ id, sha: m[1], path: m[2] });
  }
  return out;
}

test('R2-01: every repo-local git: provenance ref is well-formed (40-hex sha + non-empty path)', () => {
  const refs = repoLocalGitRefs();
  assert.ok(refs.length > 0, 'the registry has at least one repo-local git: provenance ref to validate');
  for (const r of refs) {
    assert.match(r.sha, /^[0-9a-f]{40}$/, `${r.id}: sha must be a full 40-hex commit id`);
    assert.ok(r.path.length > 0, `${r.id}: path must be non-empty`);
  }
});

test('R2-01: each repo-local git: provenance resolves to a real file at its commit, when the history is present', () => {
  if (!haveGit()) return; // a packaged copy outside a checkout: nothing to resolve
  let verified = 0;
  let skipped = 0;
  for (const r of repoLocalGitRefs()) {
    if (!commitPresent(r.sha)) { skipped++; continue; } // shallow clone: object truncated, cannot verify here
    assert.ok(pathAtCommit(r.sha, r.path), `${r.id}: ${r.path} does not exist at ${r.sha}`);
    verified++;
  }
  // Differential negative control: when BOTH the old (broken) and the corrected commits are in the clone,
  // prove the check distinguishes them — the file is absent at 775d8a2 and present at 29097c9. This is the
  // exact PR6-R2-01 defect; it is asserted only when history is available so the shallow CI checkout stays green.
  const OLD = '775d8a20bfc03c176c490baa0bf513fdd886e2e2';
  const NEW = '29097c962fd858937012901ce98fc6f35304647b';
  if (commitPresent(OLD) && commitPresent(NEW)) {
    assert.equal(pathAtCommit(OLD, 'lib/chineseness.js'), false, 'lib/chineseness.js must NOT exist at 775d8a2 (the bug)');
    assert.equal(pathAtCommit(NEW, 'lib/chineseness.js'), true, 'lib/chineseness.js must exist at the corrected commit 29097c9');
  }
  assert.ok(verified + skipped >= 1, 'the registry had repo-local git refs to consider');
});
