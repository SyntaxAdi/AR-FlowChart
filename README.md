# AR Call Flowchart

Local-first interactive call-script and branching flowchart web app for AR / healthcare billing calls. Preloaded with the **Claim Not On File** flowchart from `https://www.arlearningonline.com/2019/11/1.html`.

## Features

- **Fuzzy search** (`/` to focus): instant match on exact phrases, typos, acronyms (`cnof`, `ncof`), and tags (`tfl`, `potf`, `bcbs`).
- **Live Runner**: shows the exact question to read aloud, inline field inputs (effective/termed date, TFL, Payer ID, Fax#, Mailing Address, Call Ref#), Yes/No branch buttons, breadcrumb trail, Back/Restart, and final Action Checklist.
- **Full Map**: interactive SVG flowchart highlighting your current step and visited path; click any node to jump.
- **Auto Call Notes**: builds copy-ready AR call notes as you click through the flow.
- **Local DB (`localStorage`)**: add, edit, delete, export, and import scenarios as JSON with no backend required.

## Run Locally

```bash
npm install
npm run dev
```

## Test & Build

```bash
npm test
npm run build
```

## Deploy to Vercel

1. Push repo to GitHub.
2. Import into Vercel (uses included `vercel.json` automatically).
3. Deploy — zero environment variables needed.
