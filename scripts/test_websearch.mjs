// Checks the "Search official sites" buttons: every link is a plain https search with the question in it, and no key is needed.
import { ENGINES, SITES, webBox } from '../site/websearch.js';
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('PASS', m); };
for (const q of ['CCL rules', 'शिशु देखभाल अवकाश', 'child care leave "single" father & <b>']) {
  for (const e of ENGINES) {
    const u = new URL(e.url(q));
    ok(u.protocol === 'https:' && !/key|token/i.test(u.search), `${e.id}: https, no key (${q})`);
    ok(decodeURIComponent(u.search.replace(/\+/g, ' ')).includes(q), `${e.id}: question is in the link (${q})`);
    if (!e.ai) ok(SITES.every(s => decodeURIComponent(u.search).includes('site:' + s)), `${e.id}: limited to official sites`);
  }
  const h = webBox(q, true);
  ok(h.includes('Outside the verified library') && !h.includes('<b>"single"') && !/<b>(?!Outside)/.test(h.replace('<b>Outside', '')), `box labelled and question escaped (${q})`);
}
ok(webBox('', true) === '', 'no box for empty question');
console.log(fail ? `WEB: ${fail} failed` : 'WEB: all passed');
process.exit(fail ? 1 : 0);
