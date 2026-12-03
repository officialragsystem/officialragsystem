// Runs 15 realistic questions (plus 2 checks) against the built index, keyword-only and with smart search.
import fs from 'node:fs';
import { Engine } from '../site/search.js';
const docs = JSON.parse(fs.readFileSync('site/data/docs.json', 'utf8'));
const chunks = JSON.parse(fs.readFileSync('site/data/chunks.json', 'utf8'));
const eng = new Engine(docs, chunks);
const T = [
  ['Education Code: grant-in-aid conditions for aided schools', ['R001']],
  ['recognition of a private school conditions', ['R029', 'R001']],
  ['maternity leave for female government employee', ['R007', 'R021', 'R015', 'R016', 'R083']],
  ['encashment of earned leave at retirement', ['R007', 'R021']],
  ['child care leave', ['R007', 'R021', 'R015', 'R016', 'R083']],
  ['date of annual increment', ['R004', 'R020']],
  ['daily allowance on tour', ['R005', 'R013', 'R027', 'R079', 'R081']],
  ['commutation of pension', ['R009', 'R014', 'R084', 'R023']],
  ['death cum retirement gratuity', ['R009', 'R023']],
  ['subsistence allowance during suspension', ['R003', 'R011', 'R019', 'R025']],
  ['major penalties', ['R011', 'R025']],
  ['government employee accepting gifts', ['R010', 'R024']],
  ['GPF advance withdrawal', ['R008', 'R022', 'R075', 'R082']],
  ['25 percent seats for disadvantaged children in private schools', ['R030', 'R039', 'R031']],
  ['time limit for public information officer to reply', ['R085', 'R086']],
  ['cricket world cup final score', null],
  ['अर्जित अवकाश का नकदीकरण', ['R007', 'R021']],
];
let embed = null;
if (fs.existsSync('site/data/emb.bin') && process.argv.includes('--smart')) {
  const { pipeline, env } = await import('@huggingface/transformers');
  env.cacheDir = process.env.HF_CACHE || '.hf-cache';
  const ex = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'q8' });
  eng.emb = new Int8Array(fs.readFileSync('site/data/emb.bin').buffer.slice(0));
  embed = async (q) => Array.from((await ex('query: ' + q, { pooling: 'mean', normalize: true })).data, x => x * 127);
}
let pass = 0; const lines = [];
for (const [q, want] of T) {
  const r = eng.search(q, { qv: embed ? await embed(q) : null });
  const top = r.results.slice(0, 3).map(x => docs[chunks[x.i][0]].id);
  const ok = want === null ? !r.confident : r.confident && want.some(w => top.includes(w));
  if (ok) pass++;
  const c = r.results[0] ? chunks[r.results[0].i] : null;
  lines.push(`${ok ? 'PASS' : 'FAIL'} | ${q} | conf=${r.confident} cov=${r.mainCov.toFixed(2)} cos=${r.topCos.toFixed(3)} | top3=${top.join(',')} | ` +
    (c ? `${docs[c[0]].id} p${c[1]} rule ${c[2]} :: ${c[4].replace(/\s+/g, ' ').slice(0, 140)}` : '-'));
}
console.log(lines.join('\n'));
console.log(`\n${embed ? 'SMART' : 'KEYWORD'}: ${pass}/${T.length} passed`);
