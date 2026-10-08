// Runs the real design-compiler pipeline and writes what the films show.
//   cd <design-compiler> && npx ts-node --transpile-only \
//     <this file> <design-compiler dir> <out dir>
// Output: compiler.json (statuses, gates, hash chain, plan) + render-*.rgba (raw pixels).

/* eslint-disable @typescript-eslint/no-var-requires */
import * as fs from 'fs';
import * as path from 'path';

const [dcDir, outDir] = process.argv.slice(2);
const dc = (p: string) => require(path.join(dcDir, p));
const { DesignCompiler } = dc('compiler-core');
const { PipelineRunner } = dc('compiler-core/pipeline-runner');
const { SoftwareRenderer } = dc('render-engine');

const pipeline = {
  g1Policy: JSON.parse(fs.readFileSync(path.join(dcDir, 'config/g1-policy.json'), 'utf8')),
  grammar: { packName: 'showreel', version: '1.0.0', description: 'showreel extraction', rules: [] },
  tierConfig: JSON.parse(fs.readFileSync(path.join(dcDir, 'config/tier-mapping.json'), 'utf8')),
};
const fp = { compilerVersion: '1.0.0', distillerVersion: '1.0.0', grammarVersion: '1.0.0', adapterVersion: '1.0.0' };
const caps = { webgl2: true, floatTextures: true, highPrecisionFragment: true, anisotropyExtension: true };

const param = (value: unknown, unit = 'normalized', confidence = 0.95) => ({
  value, unit, confidence, status: 'observed', evidence: ['showreel'], source: 'vision-estimation',
});

// Two design intents: a neutral test scene, and one set to the 境 palette (ink, moon, gold).
function rawIR(look: 'neutral' | 'jing', focalConfidence = 0.95) {
  const jing = look === 'jing';
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    meta: { sourceType: 'image', aspectRatio: '16:9', timestamp: '2026-10-08T00:00:00Z' },
    composition: {
      focalPoint: param(jing ? [0.38, 0.42] : [0.5, 0.4], 'vector2', focalConfidence),
      negativeSpaceRatio: param(jing ? 0.62 : 0.45, 'ratio'),
      depthLayerCount: param(jing ? 5 : 4, 'scalar'),
      symmetry: param(jing ? 0.55 : 0.85),
    },
    camera: { fov: param(35, 'degrees'), shotSize: param('long-shot'), angle: param(0, 'degrees'), height: param(1.6) },
    lighting: {
      keyLight: {
        azimuth: param(jing ? 160 : 45, 'degrees'), elevation: param(jing ? 18 : 30, 'degrees'),
        colorTemp: param(jing ? 4300 : 5500, 'kelvin'), intensity: param(jing ? 0.9 : 1.2), softness: param(0.75),
      },
      ambientRatio: param(jing ? 0.18 : 0.25, 'ratio'),
      rimLightPresent: param(true),
    },
    materials: [{ role: 'dominant', baseType: param(jing ? 'paper' : 'stone'), roughness: param(0.85), metalness: param(0.05), wear: param(0.4) }],
    color: {
      dominant: param(jing ? '#1a1a2e' : '#2b2b2b', 'hex'),
      secondary: param(jing ? '#e8e4d9' : '#7c7c7c', 'hex'),
      accent: param('#d4af37', 'hex'),
      contrastRatio: param(jing ? 9 : 4.5, 'ratio'),
      temperatureBias: param(jing ? -0.2 : 0.1),
    },
    provenance: {
      extractorVersion: '1.0.0', inferenceExecutionMs: 10, rawIntegrityStatus: 'READY',
      hashManifest: { algorithm: 'SHA-256', canonicalization: 'RFC8785' },
      inputHash: 'sha256:' + (jing ? 'e8e4d9d4af371a1a2e' : '0123456789abcdef').padEnd(64, '0'),
      rawIRHash: 'sha256:placeholder',
    },
  };
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const out: Record<string, unknown> = { generatedBy: 'showreel/series/data/extract-compiler.cts', cases: [] };
  const cases = out.cases as unknown[];

  const runs: Array<[string, unknown, typeof caps]> = [
    ['COMPLETE · neutral', rawIR('neutral'), caps],
    ['COMPLETE · 境', rawIR('jing'), caps],
    ['BLOCKED_DATA · focal confidence 0.52', rawIR('jing', 0.52), caps],
    ['BLOCKED_ENV · no WebGL2', rawIR('jing'), { ...caps, webgl2: false }],
  ];
  for (const [label, ir, hc] of runs) {
    const r = await new DesignCompiler(fp, { pipeline, hostCapabilities: hc, testCaseId: 'SHOWREEL' }).compile(ir);
    cases.push({
      label,
      status: r.context.status,
      errors: (r.context.errors || []).map((e: { code: string; message?: string }) => ({ code: e.code, message: e.message })),
      chain: (r.context.provenance.chain || []).map((c: { stage: string; hash?: string }) => ({ stage: c.stage, hash: c.hash })),
      provenance: r.context.provenance,
      plan: r.executionPlan ?? null,
    });
  }

  // Render the 境 case twice with the real software rasterizer: determinism, byte for byte.
  const runner = new PipelineRunner(pipeline);
  const res = runner.execute(rawIR('jing'), caps, 'SHOWREEL');
  const resN = runner.execute(rawIR('neutral'), caps, 'SHOWREEL');
  if (res.status === 'SUCCESS' && resN.status === 'SUCCESS') {
    const renders = [];
    for (const [name, r] of [['jing', res], ['neutral', resN]] as const) {
      const a = new SoftwareRenderer(480, 270); a.mount();
      const b = new SoftwareRenderer(480, 270); b.mount();
      const ra = a.render(r.validatedIR, r.executionPlan);
      const rb = b.render(r.validatedIR, r.executionPlan);
      fs.writeFileSync(path.join(outDir, `render-${name}.rgba`), Buffer.from(ra.pixelBuffer));
      renders.push({ name, width: ra.width, height: ra.height, renderHash: ra.renderHash, repeatHash: rb.renderHash, identical: ra.renderHash === rb.renderHash, pipeline: ra.rendererInfo.pipeline, post: ra.rendererInfo.postProcessing });
    }
    out.renders = renders;
    out.rawIR = rawIR('jing');
    out.validatedIR = res.validatedIR;
    out.hashChain = res.hashChain;
  }
  fs.writeFileSync(path.join(outDir, 'compiler.json'), JSON.stringify(out, null, 2));
  console.log('wrote', path.join(outDir, 'compiler.json'));
}
main().catch((e) => { console.error(e); process.exit(1); });
