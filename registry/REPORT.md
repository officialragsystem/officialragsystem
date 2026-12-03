# Phase 1 source registry report

Checked from the laptop's own network on 3 Dec 2026. Full list: `registry.csv` (73 rows: 62 Tier 1, 7 Tier 2, 4 Tier 3).

## Broken, blocked or login-only

| Link | Result | Recommendation |
|---|---|---|
| https://www.indiacode.nic.in/handle/123456789/18947?locale=hi | HTTP 504 / timeout, 3 tries | Retry at another time of day. Meanwhile use the schooleducationharyana copy of the Act (amended to Dec 2000). |
| https://hsic.gov.in/ | DNS does not resolve (www. too) | **Replaced** by https://cicharyana.gov.in/ (loads: RTI Act, RTI Rules, circulars). |
| https://ps.hryedumis.gov.in/Account/ | Login page only | Link-only, as planned. |
| rtionline.gov.in | Loads; it's a filing portal with a login | Link-only. |
| finhry: "Amendment in Rule 16 (a),(b) Allowances Rules" | The category pages link the wrong PDF (the Revised Pension Rule-5 file) | **Fixed**: the correct PDF is on the finhry post page (`2025/07/202507071545386695.pdf`). |
| schooleducationharyana: "HCS Rules 2016 (With index)" and "HCS Rules 2016 (Gazette Notification)" | Mislabeled. They are 2009 and 2014 School Education gazettes, not HCS | Ignore them for HCS and use finhry. |

Everything else loads. The Education Code link (plain http, bare IP 14.139.60.153:84) loads. It is a NIEPA DSpace repository record with one 283-page PDF dated 1978, not a listing of many documents.

## Gratuity
Gratuity is not a separate rule set. It is Chapter VII, "Death-cum-Retirement Gratuity", inside the HCS (Pension) Rules 2016.

## HCS Rules 2016: latest versions (finhry)
The three finhry pages (master, category, gazette) and lawandlegislativehry all link to the same files. The master page is just the consolidated list plus the amendments.

| Rule set | Working text (base) | Amendments to apply |
|---|---|---|
| General | Consolidated to 04.12.2017 | 19.02.2026 |
| Pay | 26.02.2018 | none listed |
| TA | 19.07.2016 | 19.02.2026 |
| Allowances | 19.07.2016 | Rule 16 amendment (link broken) |
| Leave | 08.12.2017 | 03.07.2025 (compensatory leave), 09.07.2025 |
| GPF | 04.12.2017 | none listed |
| Pension (includes Gratuity) | Consolidated to 04.12.2017 | Rule 95(2), 23.07.2025 |
| Conduct | 02.08.2016 | none listed |
| Punishment & Appeal | 02.08.2016 | none listed |
| Revised Pension Part-I 2017 (a separate rule set) | not on page | Rule 5, 20.06.2025 |

The 9 original 2016 gazette notifications are marked `superseded_by_consolidated` and kept for citation only.

**Amendment gap, partly filled.** The category pages show nothing between 2018 and mid-2025. The finhry site search and a web search turned up 11 more notices that are not on those pages. They are rows R074–R084 in `registry.csv`, and their dates are taken from the upload folder (month only):
- **2023:** Allowances (Jul), GPF rule 22(b) (Jun), Pension Rule 54 and Forms Pen 16/17 (Oct), General Rules 2 and 22 (Nov)
- **2024:** TA (Jul); Pension Rule 79 interest instruction (Jul)
- **2025:** TA (Jan), GPF (Jun), plus second copies of the Leave and Rule 95(2) notices

**Still missing: 2018 to mid-2023.** News reports mention a Pay (Second Amendment) Rules 2022, but no official file for it was found. Phase 2 should crawl the finhry search results and the gazette (egazetteharyana.gov.in) before treating the registry as complete.

**India Code alternative.** The second India Code record for the Act (handle 18351, Act 12 of 1999) also times out. No other official consolidated copy of the Act was found. A 2023 amendment bill exists on the Vidhan Sabha website, but whether it was enacted is unconfirmed.

## Other Tier 1 latest versions
- Haryana School Education Rules 2003, amended to 8 Dec 2021 (uploaded Oct 2023), plus the 28 Mar 2022 amendment. Eleven older amendments are superseded.
- Haryana School Education Act 1995, along with amendments (Dec 2000). India Code is needed for anything later.
- Haryana RTE Rules 2011 plus the 2022 amendment. RTE Act 2009 notification.
- Haryana Education Code 1978 (the only known edition).
- lawandlegislativehry rules.html holds that department's own staff service rules: Group A 2019, Group B 2026 (replaces 1979), Group C 1981, Group D 1996. It is not a collection of state Acts.

## Scanned vs text (14 PDFs sampled, then deleted)
- **Scanned, no text layer (need OCR):** all 6 finhry amendment notices from 2025-26.
- **Text:** the finhry consolidated Pension Rules and the 2016 Pension gazette; the School Education Rules 2021 consolidation; the 2022 amendment; the HSE Act 1995; the Law Dept Group B 2026 rules.
- **Scanned but with an OCR layer:** the Education Code (has OCR typos, so re-OCR is advised).
- Hindi parts of older gazettes use legacy fonts and come out as garbage. Hindi pages will need OCR.
