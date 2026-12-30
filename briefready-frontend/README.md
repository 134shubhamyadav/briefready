# BriefReady

BriefReady turns raw client project requests (pasted emails, chat messages, PDFs, DOCX files, or screenshots) into structured, editable project briefs. It separates **Confirmed** requirements from **Unclear** wording, **Conflicting** statements, and **Missing** decisions—quoting exact phrases verbatim from the source text and leaving unresolved fields marked **`To be confirmed`**.

## Stack

- **Frontend:** React 18, Vite 6, React Router 6, Tailwind CSS, Framer Motion, Lucide Icons (`briefready-frontend/`)
- **Server:** Express 5 (`server.ts`), TypeScript via `tsx`
- **Parsing & Exports:** `pdf-parse`, `mammoth`, `pdfkit`, `docx`, `multer`
- **Storage:** Browser `localStorage` (`briefready_projects_v3`)

## Getting Started

```bash
npm install
npm run dev
```

The server runs on port `3000` and serves both the frontend and `/api/*` endpoints.

### Optional Environment Variables

Copy `.env.example` to `.env` if you want to enable optional server-side Smart AI review or screenshot OCR:

- `GROQ_API_KEY` / `GROQ_MODEL`
- `GEMINI_API_KEY` / `GEMINI_MODEL`
- `VITE_API_BASE_URL` (defaults to `/api`)
- `VITE_MAX_UPLOAD_MB` (defaults to `10`)

Without any API keys, the built-in rule engine, PDF/DOCX extraction, brief editor, client clarification tools, and PDF/DOCX/Markdown/TXT exports work out of the box.

## Scripts

```bash
npm run dev     # Start Express + Vite dev server on port 3000
npm run build   # Build the frontend bundle
npm start       # Start the server
npm test        # Run backend analysis & extraction tests
```

## Routes

- `/` — Landing page and workflow overview
- `/dashboard` — Saved briefs, search/filter, bulk actions, backup import/export
- `/new` — New intake form (paste text, upload PDF/DOCX, screenshot OCR)
- `/projects/:projectId` — Split-screen review workspace (source highlight, requirements, questions, brief & checklist)
- `/projects/:projectId/export` — Export preview with branding options, PDF/DOCX/MD/TXT downloads, and print view
- `/share` — Client clarification form link
- `/workflow` — Workflow guide

## API Endpoints

- `GET /api/health` — Server and optional Smart AI availability
- `POST /api/inputs/extract` — Extract text from uploaded `.pdf`, `.docx`, or image files
- `POST /api/analysis/run` — Run built-in or Smart AI analysis on raw client text
- `POST /api/analysis/match-replies` — Match pasted client replies to open clarification questions
- `POST /api/export/pdf` — Stream a formatted PDF brief
- `POST /api/export/docx` — Stream a formatted DOCX brief

## Core Rules

1. **Verbatim Quotes:** Confirmed, unclear, and conflicting items keep exact slices from the original request so highlighting stays accurate.
2. **No Silent Assumptions:** Missing or unresolved decisions remain explicitly marked `To be confirmed` until approved.
