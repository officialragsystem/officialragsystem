import { Engine, tokens } from './search.js';
const $ = (s) => document.querySelector(s);
const TJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2';
let eng, docs, extractor = null, smartLoading = null;
const groups = new Set();
let latestOnly = false;

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const statusTag = { latest: ['latest', 'Latest'], amendment: ['latest', 'Amendment (in force)'], superseded: ['superseded', 'Superseded'], unknown: ['', 'Status not verified'] };

async function load() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const [d, c, p, m] = await Promise.all(['docs', 'chunks', 'portals', 'meta'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
  docs = d; eng = new Engine(d, c);
  $('#portals').innerHTML = p.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></li>`).join('');
  $('#meta').textContent = `${m.docs} documents, ${m.chunks} passages. Updated ${m.built}.` + (m.failed.length ? ` ${m.failed.length} source(s) could not be fetched on the last run.` : '');
  $('#doclist').innerHTML = d.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> (${esc(x.date || 'no date')}, ${statusTag[x.status][1]}${x.ocr_pages ? `, ${x.ocr_pages} scanned pages` : ''})</li>`).join('');
  $('#status').textContent = 'Ready. Type a question or words from a rule.';
  try { if (localStorage.getItem('smart') === '1') { $('#smart').checked = true; enableSmart(); } } catch {}
  const q = new URLSearchParams(location.search).get('q');
  if (q) { $('#q').value = q; run(); }
}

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
  if (!q || !eng) return;
  history.replaceState(null, '', '?q=' + encodeURIComponent(q));
  let qv = null;
  if ($('#smart').checked) {
    await enableSmart();
    if (extractor) { const t = await extractor('query: ' + q, { pooling: 'mean', normalize: true }); qv = Array.from(t.data, x => x * 127); }
  }
  const r = eng.search(q, { groups: groups.size ? groups : null, latestOnly, qv });
  const out = $('#out');
  if (!r.confident) {
    $('#status').textContent = '';
    out.innerHTML = `<div class="warn"><b>No confident match.</b> No passage clearly answers this. These documents are the closest; open them to check.` +
      `<ol>${r.similarDocs.map(di => { const d = docs[di]; return `<li><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title)}</a> <span class="small">(${esc(d.date || '')}, ${statusTag[d.status][1]})</span></li>`; }).join('') || '<li>No related document found.</li>'}</ol></div>`;
    return;
  }
  const words = r.words.concat(tokens(q, true));
  $('#status').textContent = `${r.results.length} passages. Best first.`;
  out.innerHTML = r.results.map((x, n) => {
    const ch = eng.chunks[x.i], d = docs[ch[0]], st = statusTag[d.status];
    return `<article class="card"><h2>${esc(d.title)}</h2>
      <div class="tags">${ch[2] ? `<span class="tag">Rule/para ${esc(ch[2])}</span>` : ''}<span class="tag">${d.html ? 'Section' : 'Page'} ${ch[1]}</span>
      ${d.date ? `<span class="tag">${esc(d.date)}</span>` : ''}<span class="tag ${st[0]}">${st[1]}</span>${ch[3] === 'o' ? '<span class="tag ocr">Scanned page, check original</span>' : ''}</div>
      <p class="passage">${highlight(ch[4], words)}</p>
      <div class="actions"><a href="${esc(docLink(d, ch[1]))}" target="_blank" rel="noopener">Open document</a>
      <button type="button" data-cite="${n}">Copy citation</button><button type="button" data-more="${n}">Show full passage</button></div></article>`;
  }).join('');
  out.querySelectorAll('[data-cite]').forEach(b => b.onclick = async () => {
    const x = r.results[+b.dataset.cite], ch = eng.chunks[x.i];
    try { await navigator.clipboard.writeText(citation(docs[ch[0]], ch)); b.textContent = 'Copied'; } catch { prompt('Copy this citation:', citation(docs[ch[0]], ch)); }
  });
  out.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { b.closest('.card').querySelector('.passage').classList.toggle('open'); });
}

$('#f').onsubmit = (e) => { e.preventDefault(); run(); };
$('#chips').onclick = (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
  if (b.id === 'latest') latestOnly = on; else on ? groups.add(b.dataset.g) : groups.delete(b.dataset.g);
  if ($('#q').value.trim()) run();
};
$('#smart').onchange = (e) => { try { localStorage.setItem('smart', e.target.checked ? '1' : '0'); } catch {} if (e.target.checked) enableSmart(); };
load().catch(e => { $('#status').textContent = 'Could not load the documents. Check your connection and reload.'; console.error(e); });
