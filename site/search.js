// Search engine shared by the phone page (browser) and the test script (Node).
// Keyword search is BM25 over passages. Optional semantic search uses precomputed
// multilingual-e5-small vectors; results are fused by reciprocal rank.

const STOP = new Set(('a an the of and or to in on at by for with from as is are was were be been being this that these those it its ' +
  'what which who whom whose when where why how can could should would will shall may might must do does did ' +
  'i me my we our you your he she they them his her their there here any all some no not if then than so such ' +
  'about into under over per after before up out only also other rule rules haryana civil services service 2016 ' +
  'get give gets given much many tell please kya hai ka ki ke है का की के में से को और या तो क्या कैसे कितना कितनी').split(/\s+/));

// Domain phrases and Hindi words -> English terms used in the documents.
const SYN = [
  [/\bltc\b/, 'leave travel concession'], [/\bel\b|earned leave/, 'earned leave'], [/\bhpl\b/, 'half pay leave'],
  [/\bcl\b/, 'casual leave'], [/\bccl\b|child care/, 'child care leave'], [/\bda\b/, 'dearness allowance'],
  [/\bhra\b/, 'house rent allowance'], [/\bgpf\b/, 'general provident fund'], [/\bta\b/, 'travelling allowance'],
  [/\bmacp\b|\bacp\b/, 'assured career progression'], [/\brti\b/, 'information public information officer'],
  [/time limit|how many days|within how long|reply|respond/, 'within days period'], [/encash|नकदीकरण|नकद/, 'encashment'],
  [/\bpio\b/, 'public information officer'], [/first appeal|appellate/, 'appeal appellate authority'],
  [/\brte\b/, 'right children free compulsory education'], [/\bnoc\b/, 'permission'], [/\bvrs\b|voluntary retire/, 'voluntary retirement'],
  [/gratuity/, 'gratuity death retirement'], [/maternity/, 'maternity leave'], [/paternity/, 'paternity leave'],
  [/suspend|suspension/, 'suspension subsistence allowance'], [/increment/, 'increment pay'], [/commut/, 'commutation pension'],
  [/transfer/, 'transfer joining time'], [/joining time/, 'joining time'], [/promotion/, 'promotion'],
  [/fee|fees/, 'fee fees charge'], [/recogni[sz]/, 'recognition'], [/admission/, 'admission'],
  [/penalt|punish/, 'penalty penalties major minor'], [/appeal/, 'appeal appellate authority'],
  [/छुट्टी|अवकाश/, 'leave'], [/अर्जित/, 'earned'], [/आकस्मिक/, 'casual'], [/मातृत्व|प्रसूति/, 'maternity'],
  [/पेंशन/, 'pension'], [/ग्रेच्युटी|उपदान/, 'gratuity'], [/वेतन/, 'pay'], [/वेतन वृद्धि/, 'increment'], [/भत्ता/, 'allowance'],
  [/महंगाई/, 'dearness'], [/मकान किराया/, 'house rent'], [/यात्रा/, 'travelling journey'], [/स्थानांतरण|तबादला/, 'transfer'],
  [/सूचना का अधिकार|सूचना/, 'information'], [/शुल्क|फीस/, 'fee'], [/अपील/, 'appeal'], [/निलंबन/, 'suspension'],
  [/दंड|सजा/, 'penalty'], [/भविष्य निधि/, 'provident fund'], [/मान्यता/, 'recognition'], [/प्रवेश|दाखिला/, 'admission'],
  [/आचरण/, 'conduct'], [/सेवानिवृत्ति|रिटायर/, 'retirement'], [/पदोन्नति/, 'promotion'], [/विद्यालय|स्कूल/, 'school'],
  [/शिक्षक|अध्यापक/, 'teacher'], [/परिवार पेंशन/, 'family pension'], [/अग्रिम/, 'advance'], [/निकासी/, 'withdrawal'],
];

export function stem(w) {
  if (!/^[a-z]+$/.test(w) || w.length < 4) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('es') && /(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) return w.slice(0, -1);
  return w;
}

export function tokens(s, keepStop = false) {
  const m = s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  const out = [];
  for (const w of m) {
    if (!keepStop && (STOP.has(w) || (w.length < 2 && !/\d/.test(w)))) continue;
    out.push(stem(w));
  }
  return out;
}

export class Engine {
  constructor(docs, chunks) {
    this.docs = docs; this.chunks = chunks;
    this.N = chunks.length;
    this.post = new Map();   // term -> [chunkIdx, tf, chunkIdx, tf, ...]
    this.len = new Float32Array(this.N);
    const titleTok = docs.map(d => tokens(d.title + ' ' + d.cat));
    let total = 0;
    for (let i = 0; i < this.N; i++) {
      const c = chunks[i];
      const tf = new Map();
      const tk = tokens(c[4]).concat(titleTok[c[0]], c[2] ? ['rule' + String(c[2]).toLowerCase()] : []);
      for (const t of tk) tf.set(t, (tf.get(t) || 0) + 1);
      this.len[i] = tk.length; total += tk.length;
      for (const [t, f] of tf) { let a = this.post.get(t); if (!a) this.post.set(t, a = []); a.push(i, f); }
    }
    this.avg = total / Math.max(1, this.N);
    this.vocab = null;
    this.emb = null;
  }
  idf(t) { const a = this.post.get(t); const df = a ? a.length / 2 : 0; return Math.log(1 + (this.N - df + 0.5) / (df + 0.5)); }
  expand(t) {
    if (this.post.has(t) || t.length < 4 || !/^[a-z]+$/.test(t)) return [t];
    if (!this.vocab) this.vocab = [...this.post.keys()].filter(k => /^[a-z]+$/.test(k)).sort();
    const out = [];   // prefix matches for words not found as typed
    let lo = 0, hi = this.vocab.length;
    while (lo < hi) { const m = (lo + hi) >> 1; this.vocab[m] < t ? lo = m + 1 : hi = m; }
    for (let i = lo; i < this.vocab.length && this.vocab[i].startsWith(t) && out.length < 4; i++) out.push(this.vocab[i]);
    return out.length ? out : [t];
  }
  parse(q) {
    const low = q.toLowerCase();
    const main = [...new Set(tokens(q))];
    const extra = new Set();
    for (const [re, add] of SYN) if (re.test(low)) for (const t of tokens(add)) extra.add(t);
    const rm = q.match(/\brule\s*(\d{1,3}[a-z]?)/i);
    const deva = (q.match(/[\u0900-\u097F]/g) || []).length > q.replace(/\s/g, '').length / 2;
    let first = main, second = [...extra].filter(t => !main.includes(t));
    if (deva && second.length) [first, second] = [second, main];   // Hindi query: search the English terms first
    const groups = first.map(t => this.expand(t));          // each query word -> alternatives
    for (const t of second) groups.push([t]);
    return { groups, nMain: first.length, rule: rm ? 'rule' + rm[1].toLowerCase() : null };
  }
  keyword(q, allowed) {
    const { groups, nMain, rule } = this.parse(q);
    const score = new Float32Array(this.N);
    const k1 = 1.2, b = 0.75;
    const gIdf = groups.map(g => Math.max(...g.map(t => this.post.has(t) ? this.idf(t) : this.idf('__none__'))));
    const hitMask = new Uint32Array(this.N);
    groups.forEach((g, gi) => {
      const w = gi < nMain ? 1 : 0.6;
      for (const t of g) {
        const a = this.post.get(t); if (!a) continue;
        const idf = this.idf(t) * w;
        for (let j = 0; j < a.length; j += 2) {
          const i = a[j], f = a[j + 1];
          score[i] += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * this.len[i] / this.avg));
          if (gi < 32) hitMask[i] |= (1 << gi);
        }
      }
    });
    if (rule && this.post.has(rule)) { const a = this.post.get(rule); for (let j = 0; j < a.length; j += 2) score[a[j]] *= 1.5; }
    const list = [];
    for (let i = 0; i < this.N; i++) if (score[i] > 0 && allowed(i)) {
      // reward passages that contain more of the distinct query words
      let cov = 0, tot = 0;
      groups.forEach((g, gi) => { const w = gIdf[gi] * (gi < nMain ? 1 : 0.5); tot += w; if (gi < 32 && hitMask[i] & (1 << gi)) cov += w; });
      const c = tot ? cov / tot : 0;
      const d = this.docs[this.chunks[i][0]];
      const boost = d.status === 'superseded' ? 0.85 : 1;
      list.push({ i, s: score[i] * (0.5 + c) * boost, cov: c });
    }
    list.sort((a, b) => b.s - a.s);
    return { list, mainCov: (i) => {
      let cov = 0, tot = 0;
      for (let gi = 0; gi < nMain; gi++) { tot += gIdf[gi]; if (hitMask[i] & (1 << gi)) cov += gIdf[gi]; }
      return tot ? cov / tot : 0; }, nMain };
  }
  semantic(qv, allowed) {
    const D = qv.length, E = this.emb, out = [];
    for (let i = 0; i < this.N; i++) {
      if (!allowed(i)) continue;
      let s = 0; const o = i * D;
      for (let k = 0; k < D; k++) s += qv[k] * E[o + k];
      out.push({ i, s: s / (127 * 127) });
    }
    out.sort((a, b) => b.s - a.s);
    return out.slice(0, 200);
  }
  search(q, opts = {}) {
    const { groups: G = null, latestOnly = false, qv = null, perDoc = 3, k = 10 } = opts;
    const allowed = (i) => {
      const d = this.docs[this.chunks[i][0]];
      if (G && !G.has(d.group)) return false;
      if (latestOnly && d.status === 'superseded') return false;
      return true;
    };
    const kw = this.keyword(q, allowed);
    let ranked = kw.list.slice(0, 200).map((x, r) => ({ ...x, kr: r }));
    let sem = null;
    if (qv && this.emb) {
      sem = this.semantic(qv, allowed);
      const m = new Map();
      ranked.forEach((x, r) => m.set(x.i, { i: x.i, f: 1 / (60 + r), cov: x.cov }));
      sem.forEach((x, r) => { const e = m.get(x.i) || { i: x.i, f: 0, cov: kw.mainCov(x.i) }; e.f += 0.7 / (60 + r); e.cos = x.s; m.set(x.i, e); });
      ranked = [...m.values()].sort((a, b) => b.f - a.f);
    }
    const top = ranked[0];
    const topCos = sem && sem.length ? sem[0].s : 0;
    const kwTop = kw.list[0];
    const mainCov = kwTop ? kw.mainCov(kwTop.i) : 0;
    const confident = !!top && (
      (kw.nMain > 0 && mainCov >= 0.6) ||
      (sem && topCos >= 0.88));
    const perDocCount = new Map(), results = [];
    for (const x of ranked) {
      const di = this.chunks[x.i][0];
      const n = perDocCount.get(di) || 0;
      if (n >= perDoc) continue;
      perDocCount.set(di, n + 1);
      results.push(x);
      if (results.length >= k) break;
    }
    // similar documents (used when not confident)
    const docScore = new Map();
    ranked.slice(0, 300).forEach((x, r) => { const di = this.chunks[x.i][0]; docScore.set(di, (docScore.get(di) || 0) + 1 / (10 + r)); });
    const qt = new Set(tokens(q));
    this.docs.forEach((d, di) => {
      if (G && !G.has(d.group)) return; if (latestOnly && d.status === 'superseded') return;
      const hit = tokens(d.title + ' ' + d.cat).filter(t => qt.has(t)).length;
      if (hit) docScore.set(di, (docScore.get(di) || 0) + 0.05 * hit);
    });
    const similarDocs = [...docScore.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(e => e[0]);
    return { confident, results, similarDocs, mainCov, topCos, words: groups_words(this.parse(q).groups) };
  }
}

function groups_words(groups) { return [...new Set(groups.flat())]; }
