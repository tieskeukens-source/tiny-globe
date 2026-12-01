// usage: node tools/qa/stills.mjs <CompositionId> <outdir> t1 t2 ...   (seconds; bundles once, renders a still per time)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
const [id, out, ...ts] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const comp = await selectComposition({serveUrl, id, browserExecutable: '/usr/bin/google-chrome'});
for (const t of ts) {
  const frame = Math.min(comp.durationInFrames - 1, Math.round(+t * comp.fps));
  await renderStill({serveUrl, composition: comp, frame, output: `${out}/s_${String(t).padStart(5, '0')}.png`, browserExecutable: '/usr/bin/google-chrome', scale: 0.5});
  console.log('still', t);
}
