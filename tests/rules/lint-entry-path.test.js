import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * PR6-R9-01 regression guard. The three lint entrypoints used the guard
 *   import.meta.url === `file://${process.argv[1]}`
 * which is false when the checkout path contains a space or a non-ASCII character (import.meta.url
 * percent-encodes them, process.argv[1] does not), so the script printed nothing and exited 0 — a silent
 * no-op that would let CI pass on an unchecked tree. The fix uses the repo's pathToFileURL(...).href form.
 *
 * These tests copy the working tree into an awkward path and run the real entrypoints there: on a clean tree
 * they must print their signature and PASS (exit 0); a real violation must still exit 1 with output.
 */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCRATCH = [];
after(() => { for (const d of SCRATCH) { try { rmSync(d, { recursive: true, force: true }); } catch { /* best effort */ } } });

/** Copy the repo (minus .git / node_modules) into <tmp>/<awkwardName>, returning that destination path. */
function repoCopyUnder(awkwardName) {
  const base = mkdtempSync(join(tmpdir(), 'cas-lint-'));
  SCRATCH.push(base);
  const dest = join(base, awkwardName);
  cpSync(ROOT, dest, {
    recursive: true,
    filter: (src) => {
      if (src === ROOT) return true;
      const rel = src.slice(ROOT.length + 1);
      return !(rel === '.git' || rel.startsWith(`.git${'/'}`) || rel === 'node_modules' || rel.startsWith(`node_modules${'/'}`));
    },
  });
  return dest;
}

function run(cwd, scriptRel, args = []) {
  try {
    const stdout = execFileSync(process.execPath, [join(cwd, scriptRel), ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { code: 0, stdout, stderr: '' };
  } catch (e) {
    return { code: e.status ?? 1, stdout: (e.stdout ?? '').toString(), stderr: (e.stderr ?? '').toString() };
  }
}

const LINTS = [
  { script: 'scripts/lint-rules.mjs', signature: /rules lint:/ },
  { script: 'scripts/lint-docs.mjs', signature: /docs lint:/ },
  { script: 'scripts/lint-conflicts.mjs', signature: /threshold conflicts:/ },
];

test('R9-01: from a path containing a space, each lint entrypoint actually runs and PASSes (no silent no-op)', () => {
  const dest = repoCopyUnder('a b');
  assert.ok(dest.includes(' '), 'the run path contains a space');
  for (const { script, signature } of LINTS) {
    const r = run(dest, script);
    assert.match(r.stdout, signature, `${script}: printed nothing recognisable — the main guard did not fire (stderr: ${r.stderr})`);
    assert.match(r.stdout, /PASS/, `${script}: should report PASS on the clean tree`);
    assert.equal(r.code, 0, `${script}: clean tree must exit 0 from a spaced path`);
  }
});

test('R9-01: the fix also holds for a non-ASCII path (which percent-encodes the same way)', () => {
  const dest = repoCopyUnder('收藏 测试'); // non-ASCII plus a space
  for (const { script, signature } of LINTS) {
    const r = run(dest, script);
    assert.match(r.stdout, signature, `${script}: non-ASCII path must still execute (stderr: ${r.stderr})`);
    assert.equal(r.code, 0, `${script}: clean tree must exit 0 from a non-ASCII path`);
  }
});

test('R9-01: from a spaced path a real violation still fails loudly — non-zero exit with output, never a silent pass', () => {
  const dest = repoCopyUnder('a b viol');
  // break one provenance quote so lint-rules must report a problem
  const src = join(dest, 'rules/sources/core.json');
  const j = JSON.parse(readFileSync(src, 'utf8'));
  j['SRC-GUIDE-VOID-SOLID-73'].quote = 'THIS QUOTE DOES NOT APPEAR IN ANY GUIDELINE 0xCAFED00D';
  writeFileSync(src, JSON.stringify(j, null, 2));

  const r = run(dest, 'scripts/lint-rules.mjs');
  assert.equal(r.code, 1, 'a broken provenance quote must make lint-rules exit 1 from a spaced path');
  assert.ok((r.stdout + r.stderr).trim().length > 0, 'a failing lint must say something, not exit silently');

  // --json goes through the same guard and still flushes (process.exitCode, not process.exit)
  const rj = run(dest, 'scripts/lint-rules.mjs', ['--json']);
  assert.equal(rj.code, 1, '--json run must also exit 1 on a violation');
  const parsed = JSON.parse(rj.stdout);
  assert.equal(parsed.ok, false, 'the JSON report must mark the tree not-ok');
});
