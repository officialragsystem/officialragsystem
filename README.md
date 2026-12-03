# Haryana Rules Search

Free, evidence-only search over official Haryana documents: Education Code, School Education Act and Rules, RTE, RTI, and HCS Rules 2016 with amendments.

- **Search page (phone):** https://officialragsystem.github.io/officialragsystem/
- **Add a document:** [docs/ADD_A_DOCUMENT.md](docs/ADD_A_DOCUMENT.md)
- **Document list:** [registry/registry.csv](registry/registry.csv). Last fetch results: [data/fetch_status.csv](data/fetch_status.csv)

How it works: a weekly GitHub Actions run downloads each official PDF, reads the text (Tesseract OCR in Hindi and English for scanned pages), splits it into passages with page and rule number, and publishes a static page. The search runs in your browser. Results are always exact passages with a link to the official document. If nothing matches well, the page says "No confident match" and lists the closest documents.
