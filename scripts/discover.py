#!/usr/bin/env python3
"""Find official PDFs on Haryana government sites for the questions in registry/discover.txt.
Runs on GitHub (the sites block some other networks). Writes registry/DISCOVERED.md:
for each search word, the post title, post link and every PDF link on that post.
A person (or Claude) then picks the right PDFs and adds them to registry.csv."""
import re, sys, time
from pathlib import Path
from urllib.parse import quote_plus, urljoin
import requests, urllib3
from bs4 import BeautifulSoup
urllib3.disable_warnings()
ROOT = Path(__file__).resolve().parent.parent
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}
SITES = ["https://finhry.gov.in", "https://csharyana.gov.in", "https://haryanahealth.gov.in", "https://schooleducationharyana.gov.in"]

def get(url):
    for i in range(3):
        try:
            r = requests.get(url, headers=UA, timeout=40, verify=False)
            if r.ok:
                return r.text
        except Exception as e:
            print("  retry", url, e, file=sys.stderr)
        time.sleep(3)
    return ""

def pdfs(html, base):
    s = BeautifulSoup(html, "html.parser")
    out = []
    for a in s.find_all("a", href=True):
        h = urljoin(base, a["href"])
        if h.lower().split("?")[0].endswith(".pdf"):
            out.append((a.get_text(" ", strip=True)[:120], h))
    return out

def main():
    words = [w.strip() for w in (ROOT / "registry" / "discover.txt").read_text(encoding="utf-8").splitlines() if w.strip() and not w.startswith("#")]
    lines = ["# Discovered official documents", ""]
    for w in words:
        lines += [f"## {w}", ""]
        if w.startswith("http"):          # a page: list every PDF on it (and on its page/2 .. page/4)
            for n in range(1, 5):
                u = w if n == 1 else w.rstrip("/") + f"/page/{n}/"
                html = get(u)
                if not html:
                    break
                for t, h in pdfs(html, u):
                    lines.append(f"- {t} | {h}")
                for a in BeautifulSoup(html, "html.parser").select("a[href]"):
                    t, h = a.get_text(" ", strip=True), urljoin(u, a["href"])
                    if len(t) > 25 and h.startswith(u.split("/")[0] + "//" + u.split("/")[2]) and not h.lower().endswith(".pdf") and "/document/" in h:
                        lines.append(f"- post: {t} | {h}")
            lines.append("")
            continue
        for site in SITES:
            html = get(f"{site}/?s={quote_plus(w)}")
            if not html:
                lines.append(f"- {site}: not reachable"); continue
            soup = BeautifulSoup(html, "html.parser")
            posts, seen = [], set()
            for a in soup.select("h2 a, h3 a, .search-result a, article a, td a"):
                h = urljoin(site, a.get("href", ""))
                t = a.get_text(" ", strip=True)
                if not h.startswith(site) or h in seen or len(t) < 12 or "/category/" in h or "?s=" in h:
                    continue
                seen.add(h); posts.append((t, h))
            for t, h in pdfs(html, site):
                lines.append(f"- [{site}] PDF on search page: {t} | {h}")
            for t, h in posts[:12]:
                ph = get(h) if not h.lower().endswith(".pdf") else ""
                found = pdfs(ph, h) if ph else [(t, h)]
                lines.append(f"- [{site}] {t} | {h}")
                for pt, pu in found[:6]:
                    lines.append(f"    - PDF: {pt} | {pu}")
        lines.append("")
    (ROOT / "registry" / "DISCOVERED.md").write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))

main()
