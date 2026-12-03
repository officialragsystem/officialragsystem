# Haryana Rules Search

Free, evidence-only search over official Haryana documents: Education Code, School Education Act and Rules, RTE, RTI, and HCS Rules 2016 with amendments.

- **Search page (phone):** https://officialragsystem.github.io/officialragsystem/
- **Add a document:** [docs/ADD_A_DOCUMENT.md](docs/ADD_A_DOCUMENT.md)
- **Topics and categories (how search files each rule):** [docs/TOPICS.md](docs/TOPICS.md)
- **Document list:** [registry/registry.csv](registry/registry.csv). Last fetch results: [data/fetch_status.csv](data/fetch_status.csv)

How it works: a weekly GitHub Actions run downloads each official PDF, reads the text (Tesseract OCR in Hindi and English for scanned pages), splits it into passages with page and rule number, and publishes a static page. The search runs in your browser. Results are always exact passages with a link to the official document. If nothing matches well, the page says "No confident match", shows buttons that search the official Haryana websites (Google, Bing, Google AI Mode, Copilot, Perplexity; free, no keys), and lists the closest documents. Web results are marked "Outside the verified library": confirm in the official PDF before acting. Guide: [docs/WEB_SEARCH.md](docs/WEB_SEARCH.md)

Every passage is also filed under Topic > Subtopic > Category (for example Leave > Casual leave > One-third day). The page detects the category named in a question and shows rules filed there first; you can also tap topic chips to narrow or browse.
