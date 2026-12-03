// File every passage under Topic > Subtopic > Category (site/taxonomy.js). Rules only, no paid service.
// Adds a 6th field to each passage in site/data/chunks.json: [[categoryId, weight], ...].
import fs from 'node:fs';
import { TAX, tagPassage } from '../site/taxonomy.js';
const docs = JSON.parse(fs.readFileSync('site/data/docs.json', 'utf8'));
const chunks = JSON.parse(fs.readFileSync('site/data/chunks.json', 'utf8'));
const count = new Map();
let untagged = 0;
for (const c of chunks) {
  c[5] = tagPassage(c[4], docs[c[0]]);
  if (!c[5].length) untagged++;
  for (const [id] of c[5]) for (let p = id; p; p = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : null) count.set(p, (count.get(p) || 0) + 1);
}
fs.writeFileSync('site/data/chunks.json', JSON.stringify(chunks));
// counts per category, for the page's chips
fs.writeFileSync('site/data/topics.json', JSON.stringify(Object.fromEntries(TAX.map(n => [n.id, count.get(n.id) || 0]))));
console.log(`tagged ${chunks.length - untagged}/${chunks.length} passages`);
for (const n of TAX) console.log(String(count.get(n.id) || 0).padStart(5), n.id);
