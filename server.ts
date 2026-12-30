import express, { type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extractDocumentText } from './server/extract.ts';
import { analyzeRequestWithGemini, getActiveGeminiModel } from './server/gemini.ts';
import { analyzeRequestWithRules } from './server/ruleEngine.ts';
import { buildBriefPdfBuffer, slugifyFilename } from './server/pdf.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lightweight zero-dependency .env loader so dropping keys into .env works locally
function loadLocalEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore unreadable .env file
  }
}

loadLocalEnvFile();

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MAX_UPLOAD_MB = Math.min(25, Math.max(1, Number(process.env.VITE_MAX_UPLOAD_MB) || 10));
const MAX_TEXT_CHARS = 30000;
const MIN_TEXT_CHARS = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_MB * 1024 * 1024,
    files: 1,
  },
});

const app = express();
app.disable('x-powered-by');
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});
app.use(express.json({ limit: '1mb' }));

// Health & runtime capability check (never exposes secrets)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    aiModel: getActiveGeminiModel(),
    ruleEngineAvailable: true,
    parsers: ['pdf', 'docx'],
    pdfExport: true,
    maxUploadMb: MAX_UPLOAD_MB,
  });
});

// Real PDF / DOCX text extraction (in-memory only)
app.post('/api/inputs/extract', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ detail: 'Please attach a .pdf or .docx file to extract text.' });
      return;
    }
    const result = await extractDocumentText(req.file);
    res.json(result);
  } catch (err: unknown) {
    const typed = err as { status?: number; message?: string };
    res.status(typed?.status || 500).json({
      detail: typed?.message || 'Unable to extract text from this document.',
    });
  }
});

// Structured brief analysis: explicit mode validation ('gemini' | 'rules') — never silently falls back
app.post('/api/analysis/run', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const sourceText = typeof body.sourceText === 'string' ? body.sourceText.trim() : '';

    if (body.mode !== undefined && body.mode !== 'rules' && body.mode !== 'gemini') {
      res.status(400).json({
        detail: 'Invalid analysis mode. Choose "rules" or "gemini".',
      });
      return;
    }

    const aiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
    const requestedMode: 'rules' | 'gemini' =
      body.mode === 'rules' || body.mode === 'gemini'
        ? body.mode
        : aiConfigured
        ? 'gemini'
        : 'rules';

    if (sourceText.length < MIN_TEXT_CHARS) {
      res.status(400).json({
        detail: `Please provide at least ${MIN_TEXT_CHARS} characters of client request text.`,
      });
      return;
    }
    if (sourceText.length > MAX_TEXT_CHARS) {
      res.status(400).json({
        detail: `Request text exceeds the ${MAX_TEXT_CHARS.toLocaleString()}-character limit.`,
      });
      return;
    }

    const title = typeof body.title === 'string' ? body.title.slice(0, 120) : '';
    const clientName = typeof body.clientName === 'string' ? body.clientName.slice(0, 120) : '';
    const inputType = body.inputType === 'pdf' || body.inputType === 'docx' ? body.inputType : 'text';
    const fileName = typeof body.fileName === 'string' ? body.fileName.slice(0, 180) : null;

    if (requestedMode === 'rules') {
      const project = analyzeRequestWithRules({
        sourceText,
        title,
        clientName,
        inputType,
        fileName,
      });
      res.json(project);
      return;
    }

    if (!aiConfigured) {
      res.status(503).json({
        code: 'GEMINI_KEY_MISSING',
        detail:
          'Free Gemini API key is not configured yet. Add GEMINI_API_KEY in .env or Settings > Secrets anytime, or run the Built-in Rule Engine right now with no key.',
      });
      return;
    }

    const project = await analyzeRequestWithGemini({
      sourceText,
      title,
      clientName,
      inputType,
      fileName,
    });

    res.json(project);
  } catch (err: unknown) {
    const typed = err as { status?: number; message?: string; code?: string };
    res.status(typed?.status || 500).json({
      ...(typed?.code ? { code: typed.code } : {}),
      detail: typed?.message || 'Analysis failed. Please try again.',
    });
  }
});

// Shared server-side PDF export handler
async function handlePdfExport(req: Request, res: Response) {
  try {
    const payload = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    if (!payload || typeof payload.title !== 'string' || !payload.title.trim()) {
      res.status(400).json({ detail: 'Invalid project brief payload for PDF export.' });
      return;
    }

    const pdfBuffer = await buildBriefPdfBuffer(payload);
    const filename = `${slugifyFilename(payload.title)}-brief.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(pdfBuffer.length));
    res.send(pdfBuffer);
  } catch (err: unknown) {
    const typed = err as { message?: string };
    res.status(500).json({
      detail: typed?.message || 'Failed to generate downloadable PDF.',
    });
  }
}

app.post('/api/export/pdf', handlePdfExport);
app.post('/api/projects/:id/export/pdf', handlePdfExport);

// Error handler for Multer file-size limits and malformed JSON
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ detail: `File exceeds the maximum allowed size of ${MAX_UPLOAD_MB} MB.` });
      return;
    }
    res.status(400).json({ detail: err.message });
    return;
  }
  const typed = err as { type?: string; message?: string };
  if (typed?.type === 'entity.parse.failed') {
    res.status(400).json({ detail: 'Malformed JSON request body.' });
    return;
  }
  res.status(500).json({ detail: 'Unexpected server error.' });
});

async function startServer() {
  const frontendRoot = path.resolve(__dirname, 'briefready-frontend');
  const distDir = path.join(frontendRoot, 'dist');

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    let viteModule;
    try {
      viteModule = await import('vite');
    } catch {
      const workspaceViteEntry = pathToFileURL(
        path.join(frontendRoot, 'node_modules', 'vite', 'dist', 'node', 'index.js')
      ).href;
      viteModule = await import(workspaceViteEntry);
    }
    const { createServer: createViteServer } = viteModule;
    const vite = await createViteServer({
      root: frontendRoot,
      configFile: path.join(frontendRoot, 'vite.config.js'),
      server: {
        middlewareMode: true,
        host: HOST,
        port: PORT,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`BriefReady server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
