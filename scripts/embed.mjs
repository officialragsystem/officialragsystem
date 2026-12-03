// Embed every passage with multilingual-e5-small (same model the phone page loads),
// store int8 vectors in site/data/emb.bin. Re-uses vectors of unchanged passages.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { pipeline, env } from '@huggingface/transformers';
env.cacheDir = process.env.HF_CACHE || '.hf-cache';
const MODEL = 'Xenova/multilingual-e5-small', DIM = 384;
const chunks = JSON.parse(fs.readFileSync('site/data/chunks.json', 'utf8'));
const cacheFile = 'data/emb_cache.json';
let cache = {};
try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch {}
const docs = JSON.parse(fs.readFileSync('site/data/docs.json', 'utf8'));
const extractor = await pipeline('feature-extraction', MODEL, { dtype: 'q8' });
const out = new Int8Array(chunks.length * DIM);
const keys = chunks.map(c => crypto.createHash('sha1').update(docs[c[0]].title + '|' + c[4]).digest('base64').slice(0, 16));
const todo = [];
keys.forEach((k, i) => cache[k] ? out.set(Int8Array.from(Buffer.from(cache[k], 'base64')), i * DIM) : todo.push(i));
console.log(`passages ${chunks.length}, to embed ${todo.length}`);
const B = 16; const next = {};
for (let s = 0; s < todo.length; s += B) {
  const idx = todo.slice(s, s + B);
  const texts = idx.map(i => 'passage: ' + docs[chunks[i][0]].title + '. ' + chunks[i][4].slice(0, 1500));
  const t = await extractor(texts, { pooling: 'mean', normalize: true });
  idx.forEach((i, j) => {
    const v = Int8Array.from(t.data.slice(j * DIM, (j + 1) * DIM), x => Math.max(-127, Math.min(127, Math.round(x * 127))));
    out.set(v, i * DIM);
  });
  if (s % 320 === 0) console.log(`  ${s}/${todo.length}`);
}
keys.forEach((k, i) => next[k] = Buffer.from(out.buffer, i * DIM, DIM).toString('base64'));
fs.writeFileSync(cacheFile, JSON.stringify(next));
fs.writeFileSync('site/data/emb.bin', Buffer.from(out.buffer));
console.log('done');
