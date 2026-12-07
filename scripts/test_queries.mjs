// Runs realistic questions (general + one per leave type and penalty category) against the built index, keyword-only and with smart search.
import fs from 'node:fs';
import { Engine } from '../site/search.js';
const docs = JSON.parse(fs.readFileSync('site/data/docs.json', 'utf8'));
const chunks = JSON.parse(fs.readFileSync('site/data/chunks.json', 'utf8'));
const eng = new Engine(docs, chunks);
const T = [
  ['grant-in-aid conditions for aided schools', ['R029', 'R046', 'R001']],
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
  // category questions: [question, documents, expected category, rule numbers (any; null = do not check)]
  ['give rule for one third 1/3 c. leave(casual leave)', ['R007', 'R021'], 'leave/casual/third', ['77', '78', '73']],
  ['1/3 day casual leave for late coming', ['R007', 'R021'], 'leave/casual/third', ['77', '78', '73']],
  ['half day casual leave', ['R007', 'R021'], 'leave/casual/half', ['77', '78', '73']],
  ['how many casual leaves in a year', ['R007', 'R021', 'R029', 'R046'], 'leave/casual', null],
  ['special casual leave for blood donation', ['R007', 'R021'], 'leave/casual/special', null],
  ['CCL rules', ['R007', 'R021', 'R015', 'R083'], 'leave/ccl', ['46', '40']],
  ['extraordinary leave limit', ['R007', 'R021'], 'leave/eol', ['40', '41', '42', '36', '37']],
  ['EOL without medical certificate', ['R007', 'R021'], 'leave/eol', null],
  ['study leave conditions', ['R007', 'R021'], 'leave/study', ['50', '51', '52', '53', '46', '47', '48', '49']],
  ['abortion leave', ['R007', 'R021'], 'leave/abortion', null],
  ['miscarriage leave for female employee', ['R007', 'R021'], 'leave/abortion', null],
  ['paternity leave days', ['R007', 'R021'], 'leave/paternity', ['47', '43']],
  ['child adoption leave', ['R007', 'R021'], 'leave/adoption', ['45', '41', '42']],
  ['half pay leave', ['R007', 'R021'], 'leave/halfpay', null],
  ['commuted leave', ['R007', 'R021'], 'leave/commuted', ['38', '34']],
  ['leave not due', ['R007', 'R021'], 'leave/notdue', ['39', '35']],
  ['hospital leave', ['R007', 'R021'], 'leave/hospital', ['48', '44']],
  ['earned leave for vacation department teachers', ['R007', 'R021', 'R029'], 'leave/vacation', null],
  ['compensatory leave', ['R016', 'R007', 'R021'], 'leave/compensatory', null],
  ['major penalties list', ['R011', 'R025'], 'discipline/major', ['4', '3']],
  ['minor penalty procedure', ['R011', 'R025', 'R029'], 'discipline/minor', null],
  ['आकस्मिक अवकाश आधा दिन', ['R007', 'R021'], 'leave/casual/half', null],
  ['शिशु देखभाल अवकाश', ['R007', 'R021', 'R015', 'R083'], 'leave/ccl', null],
  // everyday service questions (sweep 2026-12-03)
  ['CCL', ['R007', 'R021'], 'leave/ccl', ['46']],
  ['how many days child care leave', ['R007', 'R021'], 'leave/ccl', ['46']],
  ['maternity leave 180 days', ['R007', 'R021'], 'leave/maternity', null],
  ['paternity leave 15 days', ['R007', 'R021'], 'leave/paternity', ['47']],
  ['earned leave encashment', ['R007', 'R021'], 'leave/earned/encashment', null],
  ['leave travel concession home town', ['R003', 'R017'], 'allowance/ltc', null],
  ['family pension', ['R009', 'R023'], 'pension/family', null],
  ['GPF withdrawal', ['R008', 'R022', 'R075', 'R082'], 'gpf/withdrawal', null],
  ['gratuity', ['R009', 'R023'], 'pension/gratuity', null],
  ['house rent allowance', ['R006'], 'allowance/hra', null],
  ['joining time', ['R003', 'R017'], 'service/joining', null],
  ['dearness allowance', ['R006'], 'allowance/da', null],
  ['ACP scale', ['R004', 'R020'], 'pay/acp', null],
  ['extension of probation', ['R056', 'R003', 'R017', 'R019'], 'service/probation', null],
  ['CCL application form', ['R090'], 'leave/ccl', null],
  ['CCL sanction by DEO', ['R087', 'R088'], 'leave/ccl', null],
  ['medical reimbursement', ['R091', 'R092', 'R093'], 'allowance/medical', null],
  ['medical reimbursement package rates empanelled hospital', ['R091', 'R092'], 'allowance/medical', null],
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
for (const [q, want, cat, rules] of T) {
  const r = eng.search(q, { qv: embed ? await embed(q) : null });
  const top = r.results.slice(0, 3).map(x => docs[chunks[x.i][0]].id);
  let ok = want === null ? !r.confident : r.confident && want.some(w => top.includes(w));
  let why = '';
  if (ok && cat) {   // the category must be detected and the first answer must be filed under it
    const first = r.results[0];
    if (!r.detected.some(d => d === cat || d.startsWith(cat + '/'))) { ok = false; why = ` [category not detected: ${r.detected.join(',') || 'none'}]`; }
    else if (!eng.inTopic(first.i, cat)) { ok = false; why = ' [first answer not in category]'; }
    else if (rules && !r.results.slice(0, 3).some(x => rules.includes(String(chunks[x.i][2])))) { ok = false; why = ` [rule not in top 3]`; }
  }
  if (ok) pass++;
  const c = r.results[0] ? chunks[r.results[0].i] : null;
  lines.push(`${ok ? 'PASS' : 'FAIL'} | ${q}${why} | cat=${r.detected.join(',')} | conf=${r.confident} cov=${r.mainCov.toFixed(2)} cos=${r.topCos.toFixed(3)} | top3=${top.join(',')} | ` +
    (c ? `${docs[c[0]].id} p${c[1]} rule ${c[2]} :: ${c[4].replace(/\s+/g, ' ').slice(0, 140)}` : '-'));
}
console.log(lines.join('\n'));
console.log(`\n${embed ? 'SMART' : 'KEYWORD'}: ${pass}/${T.length} passed`);
