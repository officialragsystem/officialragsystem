// "Search official sites" buttons shown when the library has no confident answer
// (and as a smaller "check for newer orders" box under every answer).
// Free, no keys: each button only opens a pre-filled search in a new tab.
// To add a site, add one line to SITES. To add a button, add one line to ENGINES.
export const SITES = [
  'finhry.gov.in',                 // Finance Department: HCS Rules and instructions
  'csharyana.gov.in',              // Chief Secretary: GAD instructions
  'haryana.gov.in',                // State portal and department sub-sites
  'egazetteharyana.gov.in',        // Haryana Gazette notifications
  'schooleducationharyana.gov.in', // School Education Department
  'lawandlegislativehry.gov.in',   // Law Department: Acts and Rules
  'cdnbbsr.s3waas.gov.in',         // where finhry and other Haryana sites keep their PDFs
];

const withHaryana = (q) => /haryana|हरियाणा/i.test(q) ? q : 'Haryana ' + q;
export const siteFilter = () => '(' + SITES.map(s => 'site:' + s).join(' OR ') + ')';
export const aiPrompt = (q) => `${withHaryana(q)} (Haryana government employee rules). Answer only from official Haryana Government notifications or rules ` +
  `(${SITES.slice(0, 4).join(', ')}). Quote the rule number, notification number and date, give the official link, and say clearly if you are not sure.`;

const enc = encodeURIComponent;
export const ENGINES = [
  { id: 'google', label: 'Google (official sites only)', url: (q) => `https://www.google.com/search?q=${enc(withHaryana(q) + ' ' + siteFilter())}` },
  { id: 'googleai', label: 'Google AI Mode', ai: true, url: (q) => `https://www.google.com/search?udm=50&q=${enc(aiPrompt(q))}` },
  { id: 'bing', label: 'Bing (official sites only)', url: (q) => `https://www.bing.com/search?q=${enc(withHaryana(q) + ' ' + siteFilter())}` },
  { id: 'copilot', label: 'Copilot', ai: true, url: (q) => `https://copilot.microsoft.com/?q=${enc(aiPrompt(q))}` },
  { id: 'perplexity', label: 'Perplexity', ai: true, url: (q) => `https://www.perplexity.ai/search?q=${enc(aiPrompt(q))}` },
];

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// strong = no confident answer in the library; otherwise a small "check for newer orders" box.
export function webBox(q, strong) {
  if (!q) return '';
  const btn = (e) => `<a class="webbtn${e.ai ? ' ai' : ''}" href="${esc(e.url(q))}" target="_blank" rel="noopener" data-copy="${e.ai ? esc(aiPrompt(q)) : ''}">${esc(e.label)}</a>`;
  return `<section class="web${strong ? ' strong' : ''}">
    <h3>${strong ? 'Search official Haryana websites' : 'Check for newer orders on official websites'}</h3>
    <p class="small"><b>Outside the verified library.</b> These open a web search in a new tab. Results are not checked by this page.
    AI answers (Google AI Mode, Copilot, Perplexity) can be wrong: use them only to find the notification, then open the official PDF and confirm the rule number and date before acting.</p>
    <div class="webbtns">${ENGINES.map(btn).join('')}</div>
    <p class="small">If an AI page opens without your question, paste it: the question is copied when you tap an AI button.</p>
  </section>`;
}

// Copy the AI prompt when an AI button is tapped (some sites ignore the pre-filled question).
export function wireWebBox(root) {
  root.querySelectorAll('.webbtn.ai').forEach(a => a.addEventListener('click', () => {
    try { navigator.clipboard.writeText(a.dataset.copy); } catch {}
  }));
}
