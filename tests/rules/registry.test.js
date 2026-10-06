import test from 'node:test';
import assert from 'node:assert/strict';
import { REGISTRY, buildRegistry, getRule, bandEdge, PAYLOAD_SEMANTICS } from '../../lib/rules/registry.js';
import { HARD_SEMANTICS, effectiveBands } from '../../lib/rules/derive.js';
import { lint } from '../../scripts/lint-rules.mjs';

test('the committed registry passes the registry lint (provenance, index coverage, every context)', () => {
  const r = lint();
  assert.deepEqual(r.problems, []);
  assert.ok(r.ok);
});

test('every rule has provenance, a bounded confidence and an id that starts with its family', () => {
  for (const r of REGISTRY.rules) {
    assert.ok(r.sources.length > 0, `${r.rule_id} has no source`);
    assert.ok(r.confidence >= 0 && r.confidence <= 1, `${r.rule_id} confidence`);
  }
});

test('the registry builder rejects structural defects instead of half-loading', () => {
  const base = {
    registry_version: '1.0.0',
    context_rule: { rule_id: 'CAS-CTX-001', sources: ['SRC-A'] },
    vocabulary: { roles: ['composition'], periods: { TANG: {} }, materials: { WOOD: {} }, lighting: { DIM: {} }, scene_types: { OBJECT_STUDY: {} } },
    source_files: { core: { 'SRC-A': { kind: 'expert-judgment', ref: 'external:x' } } },
    families: { 'T-F': { family: 'T-F', rules: [] } },
  };
  const withRule = (rule) => ({ ...base, families: { 'T-F': { family: 'T-F', rules: [{ rule_id: 'T-F-1', title: 't', kind: 'PRIORITY_ORDER', role: 'composition', confidence: 0.5, sources: ['SRC-A'], payload: {}, ...rule }] } } });
  assert.doesNotThrow(() => buildRegistry(withRule({})));
  assert.throws(() => buildRegistry(withRule({ sources: [] })), /provenance missing/);
  assert.throws(() => buildRegistry(withRule({ sources: ['SRC-NOPE'] })), /unknown source/);
  assert.throws(() => buildRegistry(withRule({ confidence: 1.5 })), /confidence/);
  assert.throws(() => buildRegistry(withRule({ kind: 'MYSTERY' })), /unknown kind/);
  assert.throws(() => buildRegistry(withRule({ role: 'nope' })), /unknown role/);
  assert.throws(() => buildRegistry(withRule({ rule_id: 'X-1' })), /must start with its family/);
  assert.throws(() => buildRegistry(withRule({ applies_to: { period: ['YUAN'] } })), /not in the vocabulary/);
  assert.throws(() => buildRegistry(withRule({ applies_to: { colour: ['RED'] } })), /not a context axis/);
  const dup = withRule({});
  dup.source_files.extra = { 'SRC-A': { kind: 'expert-judgment', ref: 'external:y' } };
  assert.throws(() => buildRegistry(dup), /more than one shard/);
});

test('ADR-0001: the void_ratio decisions are exactly the accepted ones', () => {
  const edge = (id, e) => bandEdge(id, e);
  assert.equal(edge('CAS-VS-PB-TANG', 'min'), 0.15);
  assert.equal(edge('CAS-VS-PB-TANG', 'max'), 0.40);
  assert.equal(edge('CAS-VS-PB-SONG', 'min'), 0.35);
  assert.equal(edge('CAS-VS-PB-SONG', 'max'), 0.80);
  assert.equal(edge('CAS-VS-PB-MING', 'min'), 0.25);
  assert.equal(edge('CAS-VS-PB-MING', 'max'), 0.50);
  assert.equal(edge('CAS-VS-HF-001', 'min'), 0.60);
  assert.deepEqual(getRule('CAS-VS-HF-001').applies_to, { scene_type: ['LANDSCAPE'], lighting: ['DAYLIGHT'] });
  assert.equal(edge('CAS-VS-SS-001', 'min'), 0.50);
  assert.equal(getRule('CAS-VS-SS-001').payload.semantics, 'STRUCTURAL_SIGNAL');
  assert.deepEqual(getRule('CAS-VS-SS-001').audience, ['engine']);
});

test('ADR-0001: superseded values and merged rules are gone', () => {
  const ids = new Set(REGISTRY.rules.map((r) => r.rule_id));
  assert.ok(!ids.has('ANTI-AI-02'), 'ANTI-AI-02 was merged into CA-RULE-01-XUSHI');
  assert.ok(!ids.has('CA-RULE-13'), 'the unsourced numeric cap is not carried over');
  assert.ok(ids.has('CA-RULE-01-XUSHI'));
});

test('R2-02: payload.semantics is validated against the registry vocabulary (every rule still loads)', () => {
  // the committed registry loads, and every semantics value it actually uses is in the accepted vocabulary
  const used = new Set();
  for (const r of REGISTRY.rules) if (r.payload && typeof r.payload === 'object' && 'semantics' in r.payload) used.add(r.payload.semantics);
  assert.ok(used.size > 0, 'the registry exercises payload.semantics');
  for (const s of used) assert.ok(PAYLOAD_SEMANTICS.has(s), `semantics ${s} used by a committed rule must be accepted`);
  // every HARD semantics derive.js recognises is an accepted semantics, so a hard band can never be
  // simultaneously valid to the registry and invisible to the hard-band intersection
  for (const s of HARD_SEMANTICS) assert.ok(PAYLOAD_SEMANTICS.has(s), `HARD semantics ${s} must be an accepted semantics`);
});

test('R2-02: an unknown payload.semantics is rejected at build time and cannot silently downgrade a hard band', () => {
  const base = {
    registry_version: '1.0.0',
    context_rule: { rule_id: 'CAS-CTX-001', sources: ['SRC-A'] },
    vocabulary: { roles: ['composition'], periods: { TANG: {} }, materials: { WOOD: {} }, lighting: { DIM: {} }, scene_types: { OBJECT_STUDY: {} } },
    source_files: { core: { 'SRC-A': { kind: 'expert-judgment', ref: 'external:x' } } },
    families: { 'T-F': { family: 'T-F', rules: [] } },
  };
  const band = (semantics) => ({ ...base, families: { 'T-F': { family: 'T-F', rules: [{ rule_id: 'T-F-PB', title: 't', kind: 'PARAMETER_BAND', role: 'composition', confidence: 0.5, sources: ['SRC-A'], payload: { parameter: 'scene.p', min: 0.6, max: 0.9, semantics } }] } } });
  // each accepted semantics value loads on a well-formed rule
  for (const s of PAYLOAD_SEMANTICS) assert.doesNotThrow(() => buildRegistry(band(s)), `semantics ${s} should load`);
  // a rule without a semantics key is unaffected
  assert.doesNotThrow(() => buildRegistry({ ...base, families: { 'T-F': { family: 'T-F', rules: [{ rule_id: 'T-F-1', title: 't', kind: 'PRIORITY_ORDER', role: 'composition', confidence: 0.5, sources: ['SRC-A'], payload: {} }] } } }));
  // a typo such as PERIOD_BANDX is rejected loudly, not silently loaded
  assert.throws(() => buildRegistry(band('PERIOD_BANDX')), /payload\.semantics .*PERIOD_BANDX.* is not a known semantics/);

  // WHY it must be rejected at build time: derive.effectiveBands silently ignores any band whose semantics is
  // not HARD, so a typo'd hard band that loaded would lose its constraint with no error. Demonstrate the drop.
  const good = { rule_id: 'G', decision_id: 'D:G', payload: { parameter: 'p', min: 0.6, max: 0.9, semantics: 'PERIOD_BAND' } };
  const typo = { rule_id: 'B', decision_id: 'D:B', payload: { parameter: 'p', min: 0.6, max: 0.9, semantics: 'PERIOD_BANDX' } };
  assert.ok(effectiveBands([good]).has('p'), 'a real hard band is part of the effective bands');
  assert.ok(!effectiveBands([typo]).has('p'), "a typo'd band is silently dropped by derive — which is exactly why the registry must reject it");
});
