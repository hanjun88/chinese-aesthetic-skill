// Runs design-compiler's Chinese Aesthetic Evaluation Matrix on its own step6-a evidence.
//   cd <design-compiler> && npx ts-node --transpile-only --skipProject <this> <design-compiler dir> <out dir>
/* eslint-disable @typescript-eslint/no-var-requires */
import * as fs from 'fs';
import * as path from 'path';
const [dcDir, outDir] = process.argv.slice(2);
const { evaluateMachineAssertions, evaluateSemanticDimensions } = require(path.join(dcDir, 'chinese-aesthetic'));
const machine = evaluateMachineAssertions({ evaluatedAt: '2026-10-08T00:00:00Z' });
const semantic = evaluateSemanticDimensions({ machineReport: machine, evaluatedAt: '2026-10-08T00:00:00Z', testCaseId: 'SHOWREEL' });
fs.writeFileSync(path.join(outDir, 'matrix.json'), JSON.stringify({ generatedBy: 'showreel/series/data/extract-matrix.cts', evidence: 'design-compiler/step6-a/evidence', machine, semantic }, null, 2));
console.log('wrote matrix.json');
