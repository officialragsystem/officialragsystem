#!/usr/bin/env python3
"""Append one row to registry.csv from the 'Run workflow' form. Inputs come from env vars."""
import csv, os, re, sys
from pathlib import Path
REG = Path(__file__).resolve().parent.parent / "registry" / "registry.csv"
url = os.environ.get("ADD_URL", "").strip()
if not url:
    sys.exit(0)
if not re.match(r"^https?://\S+$", url):
    sys.exit(f"Not a valid link: {url}")
rows = list(csv.DictReader(open(REG, encoding="utf-8-sig")))
if any(r["document_url"].strip() == url for r in rows):
    print("Already in registry; nothing added.")
    sys.exit(0)
nums = [int(r["id"][1:]) for r in rows if re.match(r"^R\d+$", r["id"])]
rid = f"R{max(nums) + 1:03d}"
title = os.environ.get("ADD_TITLE", "").strip() or url.rsplit("/", 1)[-1]
row = {"id": rid, "tier": "1", "category": os.environ.get("ADD_CATEGORY", "").strip() or "Other",
       "title": title, "source_page": url, "document_url": url, "type": "PDF",
       "date": os.environ.get("ADD_DATE", "").strip(),
       "version_status": os.environ.get("ADD_STATUS", "").strip() or "current",
       "notes": "Added from Run workflow form"}
with open(REG, "a", newline="", encoding="utf-8") as f:
    csv.DictWriter(f, fieldnames=list(rows[0].keys())).writerow(row)
print(f"Added {rid}: {title}")
