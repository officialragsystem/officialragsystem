import { Engine, tokens } from './search.js';
import { TAX, BY_ID, childrenOf, parentOf, pathLabel } from './taxonomy.js';
import { webBox, wireWebBox } from './websearch.js';
const $ = (s) => document.querySelector(s);
const TJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2';
let eng, docs, extractor = null, smartLoading = null;
const groups = new Set();
let latestOnly = false;
let topic = null, auto = true, topicCount = {};   // chosen category; auto = use the category detected in the question

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const statusTag = { latest: ['latest', 'Latest'], amendment: ['latest', 'Amendment (in force)'], superseded: ['superseded', 'Superseded'], unknown: ['', 'Status not verified'] };

async function load() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const [d, c, p, m] = await Promise.all(['docs', 'chunks', 'portals', 'meta'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
  docs = d; eng = new Engine(d, c);
  topicCount = await fetch('data/topics.json').then(r => r.json()).catch(() => ({}));
  renderTopics();
  $('#portals').innerHTML = p.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></li>`).join('');
  $('#meta').textContent = `${m.docs} documents, ${m.chunks} passages. Updated ${m.built}.` + (m.failed.length ? ` ${m.failed.length} source(s) could not be fetched on the last run.` : '');
  $('#doclist').innerHTML = d.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> (${esc(x.date || 'no date')}, ${statusTag[x.status][1]}${x.ocr_pages ? `, ${x.ocr_pages} scanned pages` : ''})</li>`).join('');
  $('#status').textContent = 'Ready. Type a question or words from a rule.';
  try { if (localStorage.getItem('smart') === '1') { $('#smart').checked = true; enableSmart(); } } catch {}
  const q = new URLSearchParams(location.search).get('q');
  if (q) { $('#q').value = q; run(); }
}

// Topic > Subtopic > Category chips. Choosing one limits results to passages filed there.
function chipRow(nodes, sel) {
  return nodes.filter(n => topicCount[n.id]).map(n => `<button type="button" class="chip" data-t="${n.id}" aria-pressed="${sel === n.id || (sel || '').startsWith(n.id + '/')}">${esc(n.en)}<span class="n">${topicCount[n.id]}</span></button>`).join('');
}
function renderTopics() {
  if (!Object.keys(topicCount).length) return;
  $('#topics').hidden = false;
  const parts = topic ? topic.split('/') : [];
  const tops = TAX.filter(n => !n.id.includes('/') && (!topic || n.id === parts[0]));
  $('#t1').innerHTML = chipRow(tops, topic) + (topic ? '<button type="button" class="chip" data-t="">All topics</button>' : '');
  $('#tsum').textContent = topic ? `Topic: ${pathLabel(topic)}` : 'Browse by topic';
  if (topic) $('#topics').open = true;
  $('#t2').innerHTML = parts[0] ? chipRow(childrenOf(parts[0]).filter(n => parts.length < 3 || n.id === parts[0] + '/' + parts[1]), topic) : '';
  $('#t3').innerHTML = parts[1] ? chipRow(childrenOf(parts[0] + '/' + parts[1]), topic) : '';
}
$('#topics').onclick = (e) => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  const id = b.dataset.t;
  topic = !id ? null : topic === id ? parentOf(id) : id;   // tap again: go one level up
  auto = true; renderTopics(); run();
};
function showDetected(r) {
  const box = $('#detected');
  const msg = topic ? `Showing only: <b>${esc(pathLabel(topic))}</b> <button type="button" data-act="clear">Show all topics</button>`
    : r.detected && r.detected.length ? `Detected topic: <b>${r.detected.map(id => esc(pathLabel(id))).join('</b> and <b>')}</b> (matching rules shown first) <button type="button" data-act="off">Ignore topic</button>`
    : !auto ? `Topic detection is off for this search. <button type="button" data-act="on">Use detected topic</button>` : '';
  box.innerHTML = msg; box.hidden = !msg;
}
$('#detected').onclick = (e) => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'clear') { topic = null; renderTopics(); $('#topics').open = false; }
  else auto = a.dataset.act === 'on';
  run();
};

async function enableSmart() {
  if (smartLoading) return smartLoading;
  $('#status').textContent = 'Downloading smart search (first time only)…';
  smartLoading = (async () => {
    const [{ pipeline, env }, buf] = await Promise.all([import(TJS), fetch('data/emb.bin').then(r => r.arrayBuffer())]);
    env.allowLocalModels = false;
    eng.emb = new Int8Array(buf);
    extractor = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'q8',
      progress_callback: (p) => { if (p.status === 'progress' && p.total > 5e6) $('#status').textContent = `Downloading smart search: ${Math.round(p.progress)}%`; } });
    $('#status').textContent = 'Smart search ready.';
  })().catch(e => { smartLoading = null; extractor = null; $('#smart').checked = false; $('#status').textContent = 'Smart search could not load. Keyword search still works.'; console.error(e); });
  return smartLoading;
}

function highlight(text, words) {
  const ws = words.filter(w => w.length > 2 && /^[\p{L}\p{N}]+$/u.test(w)).sort((a, b) => b.length - a.length).slice(0, 20);
  let h = esc(text);
  if (!ws.length) return h;
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${ws.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})[\\p{L}]{0,4}`, 'giu');
  return h.replace(re, '<mark>$&</mark>');
}

function docLink(d, page) { return d.html ? d.url : `${d.url}#page=${page}`; }
function citation(d, ch) {
  const where = d.html ? `section ${ch[1]}` : `page ${ch[1]}`;
  return `${d.title}${ch[2] ? `, rule/para ${ch[2]}` : ''}, ${where}${d.date ? `, dated ${d.date}` : ''} (${statusTag[d.status][1]}). Source: ${docLink(d, ch[1])}`;
}

async function run() {
  const q = $('#q').value.trim();
  if (!eng || (!q && !topic)) { $('#detected').hidden = true; if (eng) $('#out').innerHTML = ''; return; }
  history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname);
  let qv = null;
  if (q && $('#smart').checked) {
    await enableSmart();
    if (extractor) { const t = await extractor('query: ' + q, { pooling: 'mean', normalize: true }); qv = Array.from(t.data, x => x * 127); }
  }
  const r = eng.search(q, { groups: groups.size ? groups : null, latestOnly, qv, topic, auto });
  showDetected(r);
  const out = $('#out');
  if (!r.confident) {
    $('#status').textContent = '';
    out.innerHTML = `<div class="warn"><b>No confident match.</b> No passage in the verified library clearly answers this. Search the official websites below, or open the closest documents listed after it.</div>` +
      webBox(q, true) + `<div class="warn">Closest documents in the library:<ol>${r.similarDocs.map(di => { const d = docs[di]; return `<li><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title)}</a> <span class="small">(${esc(d.date || '')}, ${statusTag[d.status][1]})</span></li>`; }).join('') || '<li>No related document found.</li>'}</ol></div>`;
    wireWebBox(out);
    return;
  }
  const words = r.words.concat(tokens(q, true));
  $('#status').textContent = r.browse ? `${r.results.length} passages filed under this topic.` : `${r.results.length} passages. Best first.`;
  out.innerHTML = r.results.map((x, n) => {
    const ch = eng.chunks[x.i], d = docs[ch[0]], st = statusTag[d.status];
    const cats = (ch[5] || []).filter(([, w]) => w > 10).slice(0, 2).map(([id]) => `<span class="tag topic">${esc(pathLabel(id))}</span>`).join('');
    const exact = !r.browse && n === 0 && x.fit >= 0.75;
    return `<article class="card">${exact ? '<div class="best">Best match for the detected topic</div>' : ''}<h2>${esc(d.title)}</h2>
      <div class="tags">${cats}${ch[2] ? `<span class="tag">Rule/para ${esc(ch[2])}</span>` : ''}<span class="tag">${d.html ? 'Section' : 'Page'} ${ch[1]}</span>
      ${d.date ? `<span class="tag">${esc(d.date)}</span>` : ''}<span class="tag ${st[0]}">${st[1]}</span>${ch[3] === 'o' ? '<span class="tag ocr">Scanned page, check original</span>' : ''}</div>
      <p class="passage">${highlight(ch[4], words)}</p>
      <div class="actions"><a href="${esc(docLink(d, ch[1]))}" target="_blank" rel="noopener">Open document</a>
      <button type="button" data-cite="${n}">Copy citation</button><button type="button" data-more="${n}">Show full passage</button></div></article>`;
  }).join('') + (r.browse ? '' : webBox(q, false));
  wireWebBox(out);
  out.querySelectorAll('[data-cite]').forEach(b => b.onclick = async () => {
    const x = r.results[+b.dataset.cite], ch = eng.chunks[x.i];
    try { await navigator.clipboard.writeText(citation(docs[ch[0]], ch)); b.textContent = 'Copied'; } catch { prompt('Copy this citation:', citation(docs[ch[0]], ch)); }
  });
  out.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { b.closest('.card').querySelector('.passage').classList.toggle('open'); });
}

$('#f').onsubmit = (e) => { e.preventDefault(); auto = true; run(); };
$('#chips').onclick = (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
  if (b.id === 'latest') latestOnly = on; else on ? groups.add(b.dataset.g) : groups.delete(b.dataset.g);
  if ($('#q').value.trim() || topic) run();
};
$('#smart').onchange = (e) => { try { localStorage.setItem('smart', e.target.checked ? '1' : '0'); } catch {} if (e.target.checked) enableSmart(); };
load().catch(e => { $('#status').textContent = 'Could not load the documents. Check your connection and reload.'; console.error(e); });
