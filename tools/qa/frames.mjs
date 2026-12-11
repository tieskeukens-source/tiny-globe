// usage: node tools/qa/frames.mjs <CompositionId> <outdir> <scale> f1 f2 ...  (frames; bundles once)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
const [id, out, scale, ...fs] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const puppeteerInstance = await openBrowser('chrome', {browserExecutable: '/usr/bin/google-chrome', chromiumOptions: {gl: 'swangle'}});
const comp = await selectComposition({serveUrl, id, puppeteerInstance});
for (const f of fs) {
  await renderStill({serveUrl, composition: comp, frame: +f, output: `${out}/f_${String(f).padStart(5, '0')}.jpg`, imageFormat: 'jpeg', puppeteerInstance, scale: +scale, timeoutInMilliseconds: 120000});
  console.log('still', f);
}
await puppeteerInstance.close({silent: true});
