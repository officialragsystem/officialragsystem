# Topics and categories

Every passage is filed under **Topic > Subtopic > Category**. Example: `Leave > Casual leave > One-third day`.

## What the search does with it

1. Reads your question and detects the category (English, Hindi and short forms: `1/3`, `one third`, `c. leave`, `CL`, `CCL`, `EOL`, `HPL`, `आकस्मिक`, `शिशु देखभाल` ...).
2. Shows rules filed under that category first, then related rules. The main rule book for the topic (for leave: HCS Leave Rules 2016) ranks above other books.
3. The page shows "Detected topic: ...". Tap **Ignore topic** to search without it.
4. **Browse by topic**: tap a topic, then a subtopic, then a category. With an empty search box you get every rule filed there.
5. The "No confident match" guard and the document link on every result are unchanged.

## Topics (14)

Leave, Pay, Allowances, Travelling allowance, Provident fund (GPF), Pension and retirement, Discipline penalties and appeals, Conduct rules, Service conditions, Recruitment and appointment, School Education Act and Rules, Haryana Education Code, RTE, RTI. Full list with Hindi names: `site/taxonomy.js`.

Leave has: Casual leave (Full day and yearly limit, Half day, One-third day, Special casual leave), Earned leave (Leave encashment), Half pay, Commuted, Leave not due, Extraordinary, Maternity, Miscarriage/abortion, Paternity, Child care leave, Child adoption, Study, Hospital, Special disability, Leave preparatory to retirement, Quarantine, Compensatory, Medical certificate, Vacation, General conditions.

## Add or change a category (no coding needed beyond copying one line)

1. Open `site/taxonomy.js` on GitHub, click the pencil (Edit).
2. Copy a line close to what you want, for example the `leave/ccl` line.
3. Change `id` (parent/child), `en` (English name), `hi` (Hindi name), `k` (words that appear in the rule text), `q` (extra words people type, short forms, Hindi).
4. Click **Commit changes**. The build re-files every passage (about 5 minutes; no OCR is repeated) and runs the tests.

## Tests

`scripts/test_queries.mjs` has 58 questions, including one per leave type, major/minor penalties, everyday service questions (CCL, encashment, LTC, pension, GPF, HRA, DA, ACP, probation) and medical reimbursement. `scripts/test_websearch.mjs` checks the official-site search buttons. A category question passes only if the category is detected, the first answer is filed under it, and (where given) the expected rule number is in the top 3. Results appear on the GitHub Actions run page under "Test questions".
