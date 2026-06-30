# CA ITR Studio — Product Requirements

## Problem Statement
A 20-year CA needs a faster, smarter ITR filing tool. Pain points with existing market tools:
1. Form 16 figures must be entered manually — no auto-extraction from PDF.
2. No real-time computation. Switching to a "computation" view requires 1–2 minute waits, blocking iterative work.
3. No automatic Old-vs-New regime comparison to pick the cheaper one.
The new tool must auto-extract Form 16, compute tax live as data is typed, and compare both regimes side-by-side, using ICAI brand colors (navy, yellow, white, black).

## Personas
- **Practicing CA** — files dozens of ITRs per month for salaried clients; values speed and accuracy.
- **CA Article / Junior** — does data entry; needs auto-fill + sanity checks.

## Core Requirements (static)
- AY 2025-26 (FY 2024-25) salaried-individual computation (ITR-1 scope).
- Form 16 PDF upload → AI extraction → auto-prefill.
- Real-time split-screen: data entry left, live computation right.
- Old vs New regime comparison with savings + recommendation.
- Multiple clients, multiple ITRs per client (saved in MongoDB).
- ICAI palette: Navy `#0B1D3A`, Yellow `#FFC72C`, White, Black.

## Architecture
- **Backend**: FastAPI + Motor (MongoDB). Endpoints: `/api/clients`, `/api/itr`, `/api/compute`, `/api/form16/extract`.
- **Form 16 Extraction**: Gemini 3 Flash (`gemini-3-flash-preview`) via emergentintegrations, EMERGENT_LLM_KEY.
- **Frontend**: React + Tailwind + shadcn/ui. Pure client-side `computeTax()` for instant updates; server endpoint mirrors for PDF export.
- **Fonts**: Newsreader (headings, institutional feel) + IBM Plex Sans + Plex Mono (tabular numerals).

## What's Implemented (2026-06-30)
- Client CRUD with cascading ITR deletion. **Age category** field (general / senior / super-senior).
- ITR document (salary, HP, capital gains, other sources, deductions, taxes paid) with autosave (600ms debounce).
- Form 16 PDF drag-and-drop → Gemini extraction → prefill. **Multi-employer**: subsequent uploads ADD to existing values; employer list rendered with remove control.
- **26AS / AIS PDF import** → auto-aggregates TDS, interest, dividends, capital gains.
- Real-time `computeTax()` for AY 2025-26: slabs (general / senior ₹3L / super-senior ₹5L), 87A rebate, 4% cess, Chapter VI-A caps (80TTA: ₹50k for seniors), SOP interest cap, std deduction.
- **Marginal relief** for new regime (701k-800k) and old regime (500k-510k).
- **Capital gains** (post 23-Jul-2024 rates): LTCG equity 112A @12.5% above ₹1.25L, STCG equity 111A @20%, LTCG other 112 @12.5%, STCG other to slab. 87A excluded from CG portion.
- Side-by-side Old vs New comparison card with ★ Pick highlight + savings amount.
- **ITR-1 JSON export** (income-tax portal compatible scaffold) — one-click download.
- **WhatsApp + Email share dialog** — generates pre-formatted text summary with regime recommendation, refund amount, key figures.
- **Deadline tracker card** on Dashboard (31 Jul filing deadline countdown).
- Print/PDF computation sheet from the live panel.

## Prioritized Backlog
### P0 (next)
- Marginal relief for new regime around ₹7L threshold.
- Senior / super-senior citizen slabs toggle.
- Capital gains (LTCG/STCG @ 12.5%/20%) for ITR-2.
- Generate ITR-1 JSON for e-filing portal upload.

### P1
- 26AS / AIS PDF auto-import.
- Batch import of Form 16 across many clients.
- Multi-employer salary aggregation.
- ITR-3/4 (business / presumptive).

### P2
- E-sign + e-verify integration.
- Team mode (multiple article members, audit log).
- Practice analytics dashboard (filed vs pending, deadline tracker).

## Test Credentials
No authentication in MVP — single-user practice tool.
