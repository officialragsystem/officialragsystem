#!/usr/bin/env python3
"""Fetch every document in registry/registry.csv, extract text (OCR when needed),
split into passages and write the search data used by the phone page.

Outputs
  data/text/<id>.json      cached page text per document (committed, so OCR runs once)
  data/fetch_status.csv    what happened to each row on the last run
  site/data/docs.json      document list with metadata
  site/data/chunks.json    passages: [docIndex, page, rule, quality, text]
  site/data/portals.json   tier 2/3 links
  site/data/meta.json      build time and counts
"""
import csv, hashlib, json, os, re, subprocess, sys, tempfile, time, unicodedata
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import requests
import urllib3

urllib3.disable_warnings()
ROOT = Path(__file__).resolve().parent.parent
REG = ROOT / "registry" / "registry.csv"
TEXT = ROOT / "data" / "text"
UPLOADS = ROOT / "data" / "uploads"   # PDFs uploaded by the laptop script when a site blocks GitHub
OUT = ROOT / "site" / "data"
RELEASE = "https://github.com/" + os.environ.get("GITHUB_REPOSITORY", "officialragsystem/officialragsystem") + "/releases/download/uploads"
SKIP_STATUS = {"out_of_scope", "unreachable", "mislabeled", "loads", "login_only"}
LATEST = {"current", "current_base", "current_amendment", "current_unverified",
          "current_only_known_edition", "current_best_available", "current_instruction", "reference"}
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}
FORCE = os.environ.get("FORCE_REBUILD") == "1"
OCR_WORKERS = os.cpu_count() or 2
BUDGET = float(os.environ.get("BUDGET_MIN", "100")) * 60   # stop starting new documents after this; next run continues
MAX_OCR_PAGES = int(os.environ.get("MAX_OCR_PAGES", "400"))  # per document
T0 = time.time()

STOP_EN = set("the of and to in a be or by is for on any shall as with such which that under this be from at an not may".split())


def group_of(cat):
    c = cat.lower()
    if c.startswith("hcs") or "revised pension" in c:
        return "hcs"
    if any(k in c for k in ("education", "school", "rte", "aided", "service rules")) and "law" not in c:
        return "edu"
    return "other"


def status_label(s):
    if s in ("superseded", "superseded_by_consolidated"):
        return "superseded"
    if s == "current_amendment":
        return "amendment"
    return "latest" if s in LATEST else "unknown"


# ---------- fetch ----------
def fetch(url):
    last = None
    for attempt in range(2):
        for verify in (True, False):
            try:
                r = requests.get(url, headers=UA, timeout=(15, 90), verify=verify)
                if r.status_code == 200 and r.content:
                    return r.content, r.headers.get("content-type", "")
                last = f"HTTP {r.status_code}"
                break
            except requests.exceptions.SSLError as e:
                last = f"SSL {e.__class__.__name__}"
                continue
            except Exception as e:
                last = f"{e.__class__.__name__}"
                break
        time.sleep(5 * (attempt + 1))
    raise RuntimeError(last or "failed")


# ---------- text quality ----------
DEVA = re.compile(r"[ऀ-ॿ]")
WORD = re.compile(r"[A-Za-z]{2,}")
LEGACY = re.compile(r"[a-zA-Z]+[;\[\]{}~`|\\@^][a-zA-Z]+|[À-ÿ‘-‡ˆ]")


def needs_ocr(t):
    t = t.strip()
    letters = sum(ch.isalnum() for ch in t)
    if letters < 60 or "(cid:" in t:
        return True
    if len(DEVA.findall(t)) > 40:
        return False
    words = WORD.findall(t)
    if len(words) < 15:
        return True
    stop = sum(w.lower() in STOP_EN for w in words) / len(words)
    legacy = len(LEGACY.findall(t)) / max(1, len(words))
    return stop < 0.04 or legacy > 0.12


def pdf_pages_text(pdf):
    out = subprocess.run(["pdftotext", "-enc", "UTF-8", "-layout", str(pdf), "-"],
                         capture_output=True, timeout=600).stdout.decode("utf-8", "replace")
    pages = out.split("\f")
    if pages and not pages[-1].strip():
        pages = pages[:-1]
    return pages


def ocr_page(pdf, n):
    try:
        return _ocr_page(pdf, n)
    except Exception as e:   # one bad page must not lose the whole document
        print(f"    page {n}: OCR skipped ({e.__class__.__name__})", flush=True)
        return ""


def _ocr_page(pdf, n):
    with tempfile.TemporaryDirectory() as d:
        base = os.path.join(d, "p")
        subprocess.run(["pdftoppm", "-r", "250", "-gray", "-png", "-f", str(n), "-l", str(n), str(pdf), base],
                       capture_output=True, timeout=300)
        imgs = sorted(Path(d).glob("p*.png"))
        if not imgs:
            return ""
        r = subprocess.run(["tesseract", str(imgs[0]), "-", "-l", "hin+eng", "--psm", "3"],
                           capture_output=True, timeout=180, env={**os.environ, "OMP_THREAD_LIMIT": "1"})
        return r.stdout.decode("utf-8", "replace")


def extract_pdf(pdf, prior=None):
    """Returns (pages, complete). OCR pages already done in an earlier partial run are reused."""
    pages = pdf_pages_text(pdf)
    done = {p["n"]: p for p in (prior or []) if p.get("m") == "o"}
    result = [done.get(i + 1) or {"n": i + 1, "text": t, "m": "t"} for i, t in enumerate(pages)]
    todo = [i for i, t in enumerate(pages) if needs_ocr(t) and (i + 1) not in done][:MAX_OCR_PAGES]
    complete = True
    if todo:
        print(f"    OCR {len(todo)} of {len(pages)} pages ({len(done)} reused)", flush=True)

        def job(i):
            if time.time() - T0 > BUDGET:
                return None
            return ocr_page(pdf, i + 1)
        with ThreadPoolExecutor(OCR_WORKERS) as ex:
            for i, txt in zip(todo, ex.map(job, todo)):
                if txt is None:
                    complete = False
                    continue
                if sum(c.isalnum() for c in txt) > sum(c.isalnum() for c in pages[i]) * 0.5:
                    result[i] = {"n": i + 1, "text": txt, "m": "o"}
                else:
                    result[i]["m"] = "t"
    return result, complete


def extract_html(raw):
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(raw, "html.parser")
    for tag in soup(["script", "style", "nav", "header", "footer"]):
        tag.decompose()
    text = soup.get_text("\n")
    text = re.sub(r"\n\s*\n+", "\n\n", text)
    # HTML has no pages: split into ~3000 character "sections" so results stay short
    parts, cur = [], ""
    for para in text.split("\n\n"):
        if len(cur) + len(para) > 3000 and cur:
            parts.append(cur)
            cur = ""
        cur += para + "\n\n"
    if cur.strip():
        parts.append(cur)
    return [{"n": i + 1, "text": p, "m": "h"} for i, p in enumerate(parts)]


# ---------- chunking ----------
RULE_LINE = re.compile(
    # "Rule 109:-" / "नियम 94:-" / "Section 7." or HCS style "44. Grant of Maternity leave.—"
    r"^\s{0,12}(?:(?:Rule|RULE|Section|नियम)\s+((?:\d{1,3}|[०-९]{1,3})[A-Z]?)\s*[.:\-–—]"
    r"|((?:\d{1,3})[A-Z]?)\.\s+[A-Z\"'][^\n]{2,90}?[.:]\s?[-–—▬―]+"
    r"|(\d{1,3}[A-Z]?)\.\s*\(1\))")
RULE_IN_TITLE = re.compile(r"Rule[- ]?(\d{1,3}[A-Z]?(?:\s?\(\w+\))*)", re.I)


def clean(t):
    t = unicodedata.normalize("NFC", t)
    t = re.sub(r"[ \t ]+", " ", t)
    t = re.sub(r" ?\n ?", "\n", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def chunk_doc(pages, title_rule):
    chunks, current = [], title_rule or ""
    for pg in pages:
        text = clean(pg["text"])
        if len(text) < 30:
            continue
        lines = text.split("\n")
        blocks, buf, buf_rule = [], [], None
        for ln in lines:
            m = RULE_LINE.match(ln)
            if m and buf and sum(len(x) for x in buf) > 200:
                blocks.append((buf_rule, buf))
                buf, buf_rule = [], None
            if m and buf_rule is None:
                buf_rule = m.group(1) or m.group(2) or m.group(3)
            buf.append(ln)
            if sum(len(x) for x in buf) > 1100:
                blocks.append((buf_rule, buf))
                buf, buf_rule = [], None
        if buf:
            blocks.append((buf_rule, buf))
        # merge tiny blocks into the previous one
        merged = []
        for rule, b in blocks:
            s = "\n".join(b).strip()
            if merged and (len(s) < 250 or len(merged[-1][1]) < 250) and len(merged[-1][1]) + len(s) < 1500:
                r0, s0 = merged[-1]
                merged[-1] = (r0 or rule, s0 + "\n" + s)
            else:
                merged.append((rule, s))
        for rule, s in merged:
            if rule:
                current = rule
            if sum(c.isalnum() for c in s) < 40:
                continue
            chunks.append((pg["n"], rule or current, pg["m"], s))
    return chunks


# ---------- main ----------
def main():
    TEXT.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    rows = list(csv.DictReader(open(REG, encoding="utf-8-sig")))
    docs, chunks, portals, status = [], [], [], []
    for row in rows:
        rid, url, st = row["id"].strip(), row["document_url"].strip(), row["version_status"].strip()
        if row["tier"].strip() in ("2", "3") or row["category"].strip() == "portal":
            portals.append({"id": rid, "tier": row["tier"].strip(), "title": row["title"],
                            "url": row["source_page"].split(" ; ")[0].strip(), "notes": row["notes"]})
            continue
        if st in SKIP_STATUS or not url.startswith("http"):
            status.append([rid, "skipped", st or "no url"])
            continue
        cache = TEXT / f"{rid}.json"
        cached = json.loads(cache.read_text("utf-8")) if cache.exists() else None
        if cached and cached.get("url") != url:
            cached = None
        print(f"{rid} {row['title'][:70]}  [{int(time.time() - T0)}s]", flush=True)
        if time.time() - T0 > BUDGET and not cached:
            status.append([rid, "deferred", "time budget used; next run continues"])
            continue
        try:
            upload = UPLOADS / f"{rid}.pdf"
            if os.environ.get("OFFLINE") == "1":   # local preview: use saved text only
                if not cached:
                    raise RuntimeError("offline, no saved text")
                raw, ctype = b"", ""
                status.append([rid, "offline", ""])
            elif upload.exists():
                raw, ctype = upload.read_bytes(), "application/pdf"
            else:
                try:
                    raw, ctype = fetch(url)
                except Exception as e:
                    # site blocks GitHub: use a copy the user attached to the "uploads" release
                    try:
                        r = requests.get(f"{RELEASE}/{rid}.pdf", headers=UA, timeout=(15, 300))
                        if r.status_code != 200:
                            raise e
                        raw, ctype = r.content, "application/pdf"
                        print("    using copy from uploads release", flush=True)
                    except requests.RequestException:
                        raise e
            sha = hashlib.sha256(raw).hexdigest() if raw else cached["sha256"]
            if not raw:
                pass
            elif cached and (cached["sha256"] == sha and not FORCE or time.time() - T0 > BUDGET and not cached["sha256"].startswith("partial")):
                status.append([rid, "unchanged", ""])
            else:
                if raw[:5] == b"%PDF-":
                    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f:
                        f.write(raw)
                    pages, complete = extract_pdf(f.name, cached["pages"] if cached else None)
                    os.unlink(f.name)
                    if not complete:
                        sha = "partial:" + sha   # forces the next run to finish the OCR
                elif "html" in ctype or raw.lstrip()[:1] == b"<":
                    pages = extract_html(raw)
                else:
                    raise RuntimeError(f"not a PDF ({ctype})")
                cached = {"id": rid, "url": url, "sha256": sha,
                          "fetched": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "pages": pages}
                cache.write_text(json.dumps(cached, ensure_ascii=False), "utf-8")
                status.append([rid, "updated" if not cached["sha256"].startswith("partial") else "partial", f"{len(pages)} pages"])
        except Exception as e:
            print(f"    FAILED: {e}", flush=True)
            status.append([rid, "failed" if not cached else "failed_using_cache", str(e)])
            if not cached:
                continue
        pages = cached["pages"]
        ocr = sum(p["m"] == "o" for p in pages)
        tr = RULE_IN_TITLE.search(row["title"])
        di = len(docs)
        docs.append({"id": rid, "title": row["title"], "cat": row["category"], "group": group_of(row["category"]),
                     "date": row["date"], "status": status_label(st), "raw_status": st, "url": url,
                     "source": row["source_page"].split(" ; ")[0].strip(), "pages": len(pages),
                     "ocr_pages": ocr, "fetched": cached["fetched"], "html": pages and pages[0]["m"] == "h",
                     "notes": row["notes"]})
        for n, rule, m, s in chunk_doc(pages, tr.group(1) if tr else ""):
            chunks.append([di, n, rule, m, s])

    (OUT / "docs.json").write_text(json.dumps(docs, ensure_ascii=False), "utf-8")
    (OUT / "chunks.json").write_text(json.dumps(chunks, ensure_ascii=False, separators=(",", ":")), "utf-8")
    (OUT / "portals.json").write_text(json.dumps(portals, ensure_ascii=False), "utf-8")
    meta = {"built": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"), "docs": len(docs),
            "chunks": len(chunks), "failed": [s for s in status if s[1].startswith("failed")]}
    (OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), "utf-8")
    with open(ROOT / "data" / "fetch_status.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id", "result", "detail"])
        w.writerows(status)
    print(json.dumps(meta, indent=1))


if __name__ == "__main__":
    main()
