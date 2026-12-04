# Add a document (one page)

Every change rebuilds the search automatically in 5 to 30 minutes. Check progress at
**github.com/officialragsystem/officialragsystem → Actions tab**: a green tick means done, a red cross means failed.

## Way 1: the form (easiest, works from a phone browser)
1. Open https://github.com/officialragsystem/officialragsystem/actions/workflows/build.yml
2. Click **Run workflow** (grey button, right side).
3. Fill in:
   - **Optional: link to a new PDF to add**: paste the official PDF link, for example `https://cdnbbsr.s3waas.gov.in/.../file.pdf`
   - **Title**: for example `Amendment in HCS (Leave) Rules, 2016 dated 10.01.2027`
   - **Category**: pick from the list
   - **Date**: `YYYY-MM-DD`, for example `2027-01-10`
   - **Version status**: `current`, `current_amendment` or `superseded`
4. Click the green **Run workflow**. The new row is added to `registry/registry.csv` for you.

## Way 2: edit the registry directly (to change or fix rows)
1. Open https://github.com/officialragsystem/officialragsystem/blob/main/registry/registry.csv
2. Click the **pencil** icon (Edit this file).
3. Add a line at the bottom in this exact order (put text containing commas inside "double quotes"):
   `R094,1,HCS Rules 2016 - Leave,"Title here",<source page link>,<PDF link>,PDF,2027-01-10,current_amendment,any note`
   - Use the next free number after the last R-number.
   - A departmental order, circular or form (not a rule book): use `current_instruction`. It ranks below the rule book unless the question asks for an order, form or sanction.
   - To mark an old version: change its `version_status` to `superseded`. It stays searchable but is labelled Superseded.
4. Click **Commit changes…** → **Commit changes**.

## Way 3: the website blocks GitHub (row shows `failed` in `data/fetch_status.csv`)
1. On your laptop, open the PDF link in a browser and save the file.
2. Rename it to the row's id, for example `R001.pdf`.
3. Open https://github.com/officialragsystem/officialragsystem/releases → **Draft a new release**
   (first time only; later open the existing **uploads** release → pencil icon **Edit**).
   - **Choose a tag** → type `uploads` → **Create new tag: uploads on publish**
   - **Release title**: `uploads`
   - Drag the PDF into **Attach binaries by dropping them here** (files up to 2 GB are fine).
   - Click **Publish release** (or **Update release**).
4. Run the build: Actions tab → **Build search and publish** → **Run workflow** → green **Run workflow**.
   The search uses your copy but still links to the official URL.

## Way 4: you do not know the PDF link
Add the topic (or a page link) as a new line in `registry/discover.txt` (pencil icon, commit). The **Discover official documents** job lists the official PDFs it finds in `registry/DISCOVERED.md` in 10 to 20 minutes. Copy the right link into Way 1.

## Rules
- Official links only. Never upload student data, passwords or keys.
- A whole-document re-scan: Run workflow → tick **Re-extract every document** (slow, about 1 hour).
- Weekly automatic refresh: every Monday 07:00 IST. Changed files are re-read; unchanged ones are skipped.
