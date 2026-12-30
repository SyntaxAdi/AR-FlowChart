# AR Call Desk

Interactive flowchart runner and call-script desk for healthcare AR / medical billing calls. Built for fast live phone calls: search a denial code, read the exact prompt aloud, enter dates/amounts once, let the app run the math, avoid off-script questions, and copy a real-world AR account note at call end.

### Live Links

- **Primary (Vercel):** [ar-flowchart.vercel.app](https://ar-flowchart.vercel.app)
- **Backup 1 (Cloudflare Pages):** [ar-flowchart.pages.dev](https://ar-flowchart.pages.dev)
- **Backup 2 (Render):** [ar-flowchart.onrender.com](https://ar-flowchart.onrender.com)
- **Source (GitHub):** [github.com/SyntaxAdi/AR-FlowChart](https://github.com/SyntaxAdi/AR-FlowChart)

---

## Screenshots

### Live Call Desk (Quick Scripts, Call Info, Runner & NATO / Do Not Ask Rail)
![AR Call Desk live runner view with Quick Scripts, Call Info, NATO Phonetic speller, and Do Not Ask guardrails](./docs/screenshots/runner-call-desk.png)

### Jr. AR Pre-Call Checks & Rules
![Detailed Jr. AR Pre-Call Checks, plain-English rule definitions, and Watch Out callout](./docs/screenshots/precall-jr-ar-guide.png)

### Call Summary Note & Adaptive End Action
![Notebook-format Call Summary Note with adaptive End Action banner and clickable skipped field chips](./docs/screenshots/summary-end-action.png)

### Interactive SVG Flowchart Map
![Full-width clickable SVG flowchart map with word-wrapped node titles and branch indicators](./docs/screenshots/flowchart-map.png)

---

## What It Does

- **Multi-token fuzzy search (`/` to focus):** matches denial codes, acronyms, tags, and typos (`co 29`, `cnof`, `m50`, `n587`, `non c`, `no cliam on fle`).
- **Quick-Script Pills:** one-click `Call Opening` (with recording disclosure), `Hold`, `Off Hold`, and `Thanks / Closing` phrases with copy button.
- **Sticky Right Call Rail:**
  - **NATO Phonetic (`A–Z`) + Live Speller:** official ICAO alphabet in a compact 2-column grid (`A–M` | `N–Z`) with a live `Spell name or ID` input, letter highlighting, and one-click copy.
  - **Do Not Ask Guardrails:** scenario-specific reminders (all 24 scenarios) showing what **not** to ask on that call so callers stay on script.
- **Jr. AR Pre-Call Checks & Rules:** plain-English pre-dial checklists (with CMS-1500 boxes), acronym/policy rules, and a **Watch out** tip for all 24 scenarios.
- **Call Info Strip (in-memory only, no PHI stored in `localStorage`):**
  - Tagged with **CMS-1500 Box # / UB-04 FL** locators (`Box 2 · FL 8`, `Box 3 · FL 10`, `Box 1a · FL 60`, `Box 24A · FL 6`, `Box 24B · FL 4`, `Box 28 · FL 47`, `Box 24J · FL 76`, `Box 25 · FL 5`, `Box 33 · FL 1`).
  - Includes Billing Provider Name, Billing Provider NPI, and Rendering Provider Name alongside Rendering NPI, Tax ID, and Billing Address.
  - **Live spoken-readout hints:** `12/10/2026` → `December 10, 2026`, NPI `3-3-4`, Tax ID `3-2-4`, Policy ID 3-char chunks, dollar readout, and conditional `SSN (Last 4)` on `PR 31`.
  - **Quick-date parser:** accepts `jul 15 26`, `05 15 1980`, `7/15/26`, `071526`, or `Active` with prefix month-jump chips (`Tab` completes month, `Enter` formats then advances).
- **Live Auto-Calculators (banner + `Match` button highlight):**
  - **Policy / Contract Active Check:** `DOS` vs `Effective Date` / `Termed Date` (`Claim Not On File`, `PR 31`, `PR 26 / 27`, `CO 22`, `CO 24`).
  - **TAT Calendar Days:** `Today - Received Date` vs normal TAT (`OA 133`).
  - **TFL Check:** `Received Date - DOS` vs Timely Filing Limit (`CO 29`).
  - **Deadline Checker (`AFL`, `CC TFL`, `DOC LIMIT`, `30-DAY WAIT`, `45-DAY CHECK`, `7-DAY EFT`):** elapsed days from Denial Date, Letter Sent Date, or Paid Date.
  - **Payment Balance Check (`AA = PA + PTR`):** verifies Paid Amount + Patient Responsibility equals Allowed Amount (`100: Paid to Patient`, `Claim Paid to Provider`).
  - **Deductible / Offset vs Allowed Check:** compares `PR 1` deductible or `OA 88` offset against allowed amount and shows exact difference (`Paid/Offset/PTR`).
  - **Global Period Check:** `DOS` vs `Surgery Date + Global Days` (`Global to Surgery — N525 / M144`).
  - **CO 23 Paid vs Allowed:** compares primary paid against secondary allowed and shows exact remaining dollar gap or write-off verdict.
  - **CO 119 / N587 Benefit Max:** compares met vs allowed dollar amount or visit count.
  - **POS Emergency Check:** flags `POS 23` (Emergency) vs `11`, `12`, `20`, `21`, `22`, `24`, `31`, `81`.
- **Cross-Scenario Jumping & Field Carry-Over:** `CO 18` and `CO 96 / PR 96` jump directly into `OA 133`, `242`, or any dynamically registered denial scenario while preserving `Call Info`, `Denial Date`, `Remark Code (RARC)`, `Claim#`, `Call Ref#`, dates, and payer contact details.
- **Visual Map View:** full-width clickable SVG flowchart with word-wrapped titles (no ellipsis truncation), native `<title>` tooltips, current step highlight, and visited path.
- **Complete & Generate Summary:** clicking **Complete & Generate Summary** on any `end` step hides the upper prompt/fields/checklist and displays a clean notebook-format **Call Summary Note**, an adaptive **End Action** banner (changes based on captured info + missing fields), and clickable **Skipped / missing** chips.
- **Keyboard-First Controls:** `/` search, `1`/`2`/`3`/`4` pick branch, `Tab` complete month, `Enter` commit date / advance step, `Esc` blur.
- **Dual OKLCH Themes:** daylight stone-paper light mode and warm espresso-charcoal dim-shift mode.

## Included Scenarios (24)

| Scenario | Codes / Keywords |
| --- | --- |
| Claim Not On File | `cnof`, `ncof`, `no claim on file` |
| PR 31: Patient Not Identified | `pr 31`, `mbi`, `ssn`, `dob` |
| OA 133: Claim In Process | `oa 133`, `in process`, `tat`, `backlog` |
| PR 26 / 27: Coverage Termed / Prior | `pr 26`, `pr 27`, `pr 2627` |
| CO 29: Timely Filing Expired | `co 29`, `tfl`, `afl`, `potf` |
| Provider OON / Non-Par (242) | `242`, `oon`, `non-par`, `hmo`, `ppo`, `epo`, `pos` |
| Additional Info (CO 16 / PR 16 / 227) | `co 16`, `pr 16`, `227`, `cob`, `patient letter` |
| CO 22: Other Payer Is Primary (COB) | `co 22`, `primary insurance` |
| CO 23: Primary Paid Maximum | `co 23`, `secondary allowed` |
| CO 50: Medically Not Necessary | `co 50`, `lcd`, `ncd` |
| CO 11: DX Inconsistent With PX | `co 11`, `dx inconsistent`, `coding tool` |
| Missing / Invalid Codes | `co 146`, `co 181`, `m50`, `m49`, `m45`, `n434`, `poa` |
| CO 119 / N587: Maximum Benefits Met | `co 119`, `n587`, `visits`, `dollar limit` |
| Missing / Invalid Referral | `co 288`, `m737`, `co 183`, `co 187`, `pr 242`, `pcp`, `scp` |
| Missing / Invalid Prior Auth | `co 15`, `co 62`, `co 197`, `co 198`, `retro auth`, `evicore` |
| Duplicate Claim | `co 18`, `m20`, `n347`, `m86`, `b20`, `modifier 76`, `modifier 77` |
| CO 96 / PR 96: Non-Covered Charges | `co 96`, `pr 96`, `rarc`, `non-covered`, `truecare`, `lcd`, `ncd` |
| CO 97: Mutually Inclusive / Bundled | `co 97`, `mutually inclusive`, `incidental`, `bundled`, `ncci`, `modifier 25`, `modifier 59` |
| Global to Surgery (N525 / M144) | `n525`, `m144`, `global period`, `globally inclusive`, `post-op`, `pre-op`, `modifier 24`, `modifier 79` |
| PR 1: Processed Towards Deductible | `pr 1`, `deductible`, `allowed amount`, `ptr`, `offset`, `in-network deductible` |
| OA 88: Claim Applied Towards Offset | `oa 88`, `offset`, `recoupment`, `overpayment`, `prior payment`, `receivable` |
| CO 24: Claim Applied Towards Capitation | `co 24`, `capitation`, `managed care`, `capitated`, `hmo`, `pos`, `pcp`, `scp` |
| 100: Claim Paid to Patient | `100`, `paid to patient`, `aob`, `assignment of benefits`, `bill patient` |
| Claim Paid to Provider | `paid to provider`, `check tracker`, `bulk check`, `eft`, `transaction id`, `w-9` |

## Practice Data

[sample-cms-1500.txt](./sample-cms-1500.txt) includes a complete fictional CMS-1500 (02/12) claim form (Boxes `1`–`33`, zero real PHI) plus a demo cheat sheet with values that trigger every auto-calculator.

## Local Development

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest (69 tests: graph integrity, fuzzy search, calculators, summaries, NATO, Do Not Ask, Jr. AR guide)
npm run build    # tsc -b && vite build
```

## Project Layout

```text
docs/
  screenshots/             # Labeled README screenshots
src/
  App.tsx                  # Shell, fuzzy search, quick scripts, Call Info strip, shortcuts, theme
  components/
    FlowRunner.tsx         # Live script runner, Jr. AR guide, verdict banners, summary & end action
    FlowMap.tsx            # Theme-aware clickable SVG flowchart with wrapped titles
    NatoPanel.tsx          # Sticky NATO Phonetic (A-Z) speller + Do Not Ask panel
  data/
    seedScenarios.ts       # Barrel exporting all 24 scenarios
    doNotAsk.ts            # Scenario-specific Do Not Ask guardrails (24/24)
    jrArGuide.ts           # Plain-English Jr. AR pre-call checks, rules & watch-out tips (24/24)
    scenarios/             # One module per scenario
  lib/
    fuzzySearch.ts         # Multi-token typo-tolerant search
    quickDate.ts           # Date parser, spoken readouts, POS/TAT/TFL/deadline/global/balance checks
    summaryNote.ts         # Notebook-format AR summary builder, missing-field detector & adaptive end action
tests/
  app.test.ts              # 69 unit & graph-integrity tests
```

## Deployment

- **Primary (Vercel):** Connected to `syntaxadis-projects/ar-flowchart`. Every push to `main` deploys automatically to [ar-flowchart.vercel.app](https://ar-flowchart.vercel.app).
- **Backup 1 (Cloudflare Pages):** Deployed to [ar-flowchart.pages.dev](https://ar-flowchart.pages.dev).
- **Backup 2 (Render Static Site):** Connected to `SyntaxAdi/AR-FlowChart` (`main` auto-deploy) at [ar-flowchart.onrender.com](https://ar-flowchart.onrender.com).
