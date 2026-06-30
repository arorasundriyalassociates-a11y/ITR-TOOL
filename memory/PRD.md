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
- Client CRUD with cascading ITR deletion.
- ITR document (salary, HP, other sources, deductions, taxes paid) with autosave (600ms debounce).
- Form 16 PDF drag-and-drop → Gemini extraction → prefill (numeric coercion, JSON sanitization).
- Real-time `computeTax()` for AY 2025-26: slabs, 87A rebate (12.5k old / 25k new), 4% cess, Chapter VI-A caps, SOP interest cap, std deduction.
- Side-by-side Old vs New comparison card with "★ Pick" highlight + savings amount.
- Detailed per-regime computation breakdown (toggle tabs).
- Print/PDF computation sheet.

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
