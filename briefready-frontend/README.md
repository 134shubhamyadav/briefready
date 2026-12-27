# BriefReady — Frontend

**BriefReady** turns raw client project requests (pasted chat/email messages, or PDF/DOCX uploads) into clear, editable project briefs. It separates **Confirmed** requirements from **Unclear** wording and **Missing** decisions, quotes exact phrases verbatim from the source request, drafts prioritised clarification questions, and keeps unresolved fields explicitly marked **`To be confirmed`**—never inventing assumptions as facts.

> **Frontend-Only Build (Demo Mode Active):** This repository implements the complete React.js frontend with a clean, backend-ready API service layer. When `VITE_USE_MOCK_API=true` (default), document extraction, requirement analysis, and saved briefs run locally in the browser using deterministic rules and `localStorage`.

---

## Technology Stack

| Layer | Technology | Status in This Build |
| :--- | :--- | :--- |
| **Frontend Framework** | React.js 18 + Vite 6 (JSX) | Implemented |
| **Routing** | React Router v6 | Implemented |
| **Styling** | Tailwind CSS 3 + CSS variables + `print.css` | Implemented |
| **Icons** | Lucide React | Implemented |
| **State Management** | React Context + custom hooks | Implemented |
| **Backend (Future)** | Python + FastAPI | Ready via `src/services/apiClient.js` |
| **AI/ML (Future)** | Google Gemini API | Mocked via `src/services/mockEngine.js` |
| **PDF / DOCX Parsing (Future)** | PyMuPDF / `python-docx` | Validated upload UI + simulated preview |
| **Database (Future)** | SQLite | Mocked via `localStorage` in `projectService.js` |
| **PDF Export (Future)** | ReportLab | Endpoint wired + client Print/MD/TXT export |

---

## Installation & Local Development

### Prerequisites
- Node.js 18+ and npm

### Setup
```bash
cd "D:\One Drive\OneDrive\Desktop\YAKSH\CODING\hackathon\briefready-frontend"
npm install
```

### Environment Variables
Copy `.env.example` to `.env` if you want to customize runtime behavior:
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_USE_MOCK_API=true
VITE_MAX_UPLOAD_MB=10
VITE_MOCK_DELAY_MS=450
```

### Run Locally
```bash
npm run dev
```
Open the URL printed by Vite (default: `http://localhost:5173`).

### Production Build
```bash
npm run build
npm run preview
```

---

## Available Routes

| Route | Page | Description |
| :--- | :--- | :--- |
| `/` | `HomePage` | Overview, value proposition, live preview, and workflow summary. |
| `/dashboard` | `DashboardPage` | Saved project briefs list with stats, search, filter, sort, duplicate, delete, and reset demo data. |
| `/new` | `NewRequestPage` | Intake form supporting Paste Text, Upload PDF, and Upload DOCX with sample presets and validation preview. |
| `/projects/:projectId` | `ReviewWorkspacePage` | Split-screen workspace pairing highlighted original text with **Analysis**, **Questions**, and **Brief & Checklist** tabs (`?tab=analysis\|questions\|brief`). |
| `/projects/:projectId/export` | `ExportPreviewPage` | Clean print/PDF preview with Copy Text, Copy Markdown, `.md` download, `.txt` download, and Print/Save PDF. |
| `/workflow` | `HowItWorksPage` | End-to-end processing diagram, responsible-design commitments, and transparent mock/API disclosures. |
| `*` | `NotFoundPage` | Clean 404 fallback page. |

---

## Folder Structure

```text
briefready-frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── common/         # StatusBadge, CopyButton, EmptyState, ErrorBanner, ConfirmModal, ToastContainer, ModeBadge
│   │   ├── forms/          # FileDropzone, SearchFilterBar
│   │   ├── layout/         # AppHeader, AppFooter
│   │   ├── navigation/     # WorkspaceTabs
│   │   ├── ui/             # Button, Card, Badge, Modal, ProgressBar
│   │   └── features/
│   │       ├── brief/      # EditableBriefSection, DeliverablesChecklist
│   │       ├── dashboard/  # ProjectStatsRow, ProjectCard
│   │       ├── export/     # PrintableBriefDocument
│   │       ├── intake/     # SamplePresetPicker, AnalysisProgressStepper
│   │       ├── questions/  # QuestionCard, ClientMessageComposer
│   │       └── review/     # HighlightedSourcePane, RequirementCard, AddRequirementModal
│   ├── constants/          # config.js, routes.js, taxonomy.js
│   ├── context/            # ProjectContext.jsx, ToastContext.jsx
│   ├── hooks/              # useClipboard.js, useDebounce.js, useProjectReview.js
│   ├── layouts/            # MainLayout.jsx, WorkspaceLayout.jsx
│   ├── pages/              # HomePage, DashboardPage, NewRequestPage, ReviewWorkspacePage, ExportPreviewPage, HowItWorksPage, NotFoundPage
│   ├── routes/             # AppRoutes.jsx
│   ├── services/           # apiClient.js, mockEngine.js, mockData.js, projectService.js, analysisService.js, exportService.js
│   ├── styles/             # index.css, print.css
│   ├── utils/              # validators.js, formatters.js, highlightText.js
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## Backend Integration Requirements (FastAPI)

To connect the live **Python + FastAPI + Gemini + PyMuPDF + python-docx + SQLite + ReportLab** backend, set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL` in `.env`, and expose the following endpoints:

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/projects` | List all saved briefs from SQLite. |
| `GET` | `/projects/:id` | Fetch a single brief record by ID. |
| `POST` | `/projects` | Persist a newly analyzed project brief. |
| `PATCH` | `/projects/:id` | Update brief sections, requirements, questions, checklist, or status. |
| `DELETE` | `/projects/:id` | Delete a brief record. |
| `POST` | `/inputs/extract` | Multipart upload (`file`) parsed via PyMuPDF (`.pdf`) or `python-docx` (`.docx`). Returns `{ text, fileName, fileType }`. |
| `POST` | `/analysis/run` | Accepts `{ sourceText, title, clientName, inputType, fileName }` and runs Gemini extraction/ambiguity/missing analysis returning the structured project payload. |
| `POST` | `/projects/:id/export/pdf` | Generates and streams a downloadable PDF via ReportLab (`application/pdf`). |

---

## Core Design Principles

1. **Verbatim Quotes:** Confirmed and unclear points cite exact substrings from the original client request.
2. **No Silent Assumptions:** Unresolved fields remain marked `To be confirmed` until confirmed by the client or edited by the user.
3. **Honest Mock Transparency:** Demo Mode clearly discloses local processing and provides immediate client-side copy/download/print alternatives without pretending server integrations are active.
