import express, { type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extractDocumentText, extractImageTextWithGemini } from './server/extract.ts';
import { analyzeRequestWithGemini } from './server/gemini.ts';
import { analyzeRequestWithGroq, isGroqConfigured } from './server/groq.ts';
import { analyzeRequestWithRules } from './server/ruleEngine.ts';
import { matchRepliesWithAI, matchRepliesWithRules, type OpenQuestionInput } from './server/replyMatcher.ts';
import { buildBriefPdfBuffer, slugifyFilename, type PdfBrandingOptions } from './server/pdf.ts';
import { buildBriefDocxBuffer } from './server/docx.ts';
import { normalizeTemplateId } from './server/templates.ts';
import {
  getMlBundle,
  getMlStatus,
  predictSentence,
  predictTemplate,
  recordMlFeedback,
  resetMlFeedback,
  trainAndPersistModels,
} from './server/ml/engine.ts';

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
app.use(express.json({ limit: '2mb' }));

function extractExportPayload(body: unknown): {
  project: Record<string, unknown> | null;
  branding: PdfBrandingOptions;
} {
  if (!body || typeof body !== 'object') {
    return { project: null, branding: {} };
  }
  const obj = body as Record<string, unknown>;
  if (obj.project && typeof obj.project === 'object') {
    return {
      project: obj.project as Record<string, unknown>,
      branding: obj.branding && typeof obj.branding === 'object' ? (obj.branding as PdfBrandingOptions) : {},
    };
  }
  return {
    project: obj,
    branding: obj.branding && typeof obj.branding === 'object' ? (obj.branding as PdfBrandingOptions) : {},
  };
}

// Health & runtime capability check (never exposes secrets or provider names)
app.get('/api/health', (_req: Request, res: Response) => {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const groqConfigured = isGroqConfigured();
  const ml = getMlBundle();
  res.json({
    status: 'ok',
    defaultMode: 'rules',
    ruleEngineAvailable: true,
    mlReady: true,
    mlSummary: {
      modelVersion: ml.modelVersion,
      statusAccuracy: ml.statusModel.metrics.accuracy,
      categoryAccuracy: ml.categoryModel.metrics.accuracy,
      templateAccuracy: ml.templateModel.metrics.accuracy,
      feedbackCount: ml.feedbackCount,
    },
    aiConfigured: geminiConfigured || groqConfigured,
    imageOcrAvailable: geminiConfigured,
    parsers: ['pdf', 'docx', 'txt', 'md', 'eml', 'csv'],
    pdfExport: true,
    docxExport: true,
    maxUploadMb: MAX_UPLOAD_MB,
  });
});

// ---- Local Machine Learning Endpoints (zero API keys, persisted on server) ----
app.get('/api/ml/status', (_req: Request, res: Response) => {
  try {
    res.json(getMlStatus());
  } catch (err: unknown) {
    const typed = err as { message?: string };
    res.status(500).json({ detail: typed?.message || 'Unable to read ML model status.' });
  }
});

app.post('/api/ml/train', (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const epochs = body.epochs !== undefined ? Number(body.epochs) : undefined;
    const learningRate = body.learningRate !== undefined ? Number(body.learningRate) : undefined;
    const l2 = body.l2 !== undefined ? Number(body.l2) : undefined;

    if (epochs !== undefined && (!Number.isFinite(epochs) || epochs < 10 || epochs > 120)) {
      res.status(400).json({ detail: 'Epochs must be a number between 10 and 120.' });
      return;
    }
    if (learningRate !== undefined && (!Number.isFinite(learningRate) || learningRate < 0.05 || learningRate > 2.5)) {
      res.status(400).json({ detail: 'Learning rate must be between 0.05 and 2.5.' });
      return;
    }
    if (l2 !== undefined && (!Number.isFinite(l2) || l2 < 0.00001 || l2 > 0.05)) {
      res.status(400).json({ detail: 'L2 regularization must be between 0.00001 and 0.05.' });
      return;
    }

    trainAndPersistModels({ epochs, learningRate, l2 }, true);
    res.json(getMlStatus());
  } catch (err: unknown) {
    const typed = err as { message?: string };
    res.status(500).json({ detail: typed?.message || 'Model training failed.' });
  }
});

app.post('/api/ml/predict', (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length < 4) {
      res.status(400).json({ detail: 'Enter at least 4 characters to classify.' });
      return;
    }
    const safeText = text.slice(0, 2000);
    const requirement = predictSentence(safeText);
    const template = predictTemplate(safeText);
    res.json({ requirement, template });
  } catch (err: unknown) {
    const typed = err as { message?: string };
    res.status(500).json({ detail: typed?.message || 'Prediction failed.' });
  }
});

app.post('/api/ml/predict-template', (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length < 15) {
      res.json({ templateId: 'general', confidence: 0, scores: {}, topSignals: [] });
      return;
    }
    res.json(predictTemplate(text.slice(0, 4000)));
  } catch (err: unknown) {
    const typed = err as { message?: string };
    res.status(500).json({ detail: typed?.message || 'Template detection failed.' });
  }
});

app.post('/api/ml/feedback', (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const status = typeof body.status === 'string' ? body.status.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const updated = recordMlFeedback({ text, status, category });
    res.json(updated);
  } catch (err: unknown) {
    const typed = err as { status?: number; message?: string };
    res.status(typed?.status || 500).json({
      detail: typed?.message || 'Could not save training feedback.',
    });
  }
});

app.delete('/api/ml/feedback', (_req: Request, res: Response) => {
  try {
    res.json(resetMlFeedback());
  } catch (err: unknown) {
    const typed = err as { message?: string };
    res.status(500).json({ detail: typed?.message || 'Could not reset training feedback.' });
  }
});

// Multi-format document text extraction (in-memory only)
app.post('/api/inputs/extract', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({
        detail: 'Please attach a .pdf, .docx, .txt, .md, .eml, .csv, or screenshot image.',
      });
      return;
    }
    const result = await extractDocumentText(req.file);
    res.json(result);
  } catch (err: unknown) {
    const typed = err as { status?: number; message?: string; code?: string };
    res.status(typed?.status || 500).json({
      ...(typed?.code ? { code: typed.code } : {}),
      detail: typed?.message || 'Unable to extract text from this document.',
    });
  }
});

// Dedicated image OCR endpoint
app.post('/api/inputs/ocr', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ detail: 'Please attach a PNG, JPG, or WebP screenshot.' });
      return;
    }
    const result = await extractImageTextWithGemini(req.file);
    res.json(result);
  } catch (err: unknown) {
    const typed = err as { status?: number; message?: string; code?: string };
    res.status(typed?.status || 500).json({
      ...(typed?.code ? { code: typed.code } : {}),
      detail: typed?.message || 'Unable to read text from this image.',
    });
  }
});

// Structured brief analysis:
//   'rules' (default): instant built-in Rule Engine
//   'ai' (also accepts legacy 'groq'/'gemini'): tries configured AI providers in order,
//       then automatically falls back to the built-in Rule Engine if unavailable.
app.post('/api/analysis/run', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const sourceText = typeof body.sourceText === 'string' ? body.sourceText.trim() : '';

    const validModes = new Set(['rules', 'ai', 'groq', 'gemini']);
    if (body.mode !== undefined && !validModes.has(String(body.mode))) {
      res.status(400).json({
        detail: 'Invalid analysis mode. Choose "rules" or "ai".',
      });
      return;
    }

    const rawMode = String(body.mode || 'rules');
    const useAi = rawMode === 'ai' || rawMode === 'groq' || rawMode === 'gemini';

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
    const allowedInputTypes = new Set(['text', 'pdf', 'docx', 'image', 'multi']);
    const inputType = allowedInputTypes.has(String(body.inputType)) ? String(body.inputType) : 'text';
    const fileName = typeof body.fileName === 'string' ? body.fileName.slice(0, 180) : null;
    const templateId = normalizeTemplateId(body.templateId);

    const commonInput = { sourceText, title, clientName, inputType, fileName, templateId };

    if (!useAi) {
      res.json(analyzeRequestWithRules(commonInput));
      return;
    }

    // Build ordered failover chain of configured AI providers (never expose provider names to UI)
    const providers: Array<'groq' | 'gemini'> = [];
    if (rawMode === 'gemini') {
      if (process.env.GEMINI_API_KEY?.trim()) providers.push('gemini');
      if (isGroqConfigured()) providers.push('groq');
    } else {
      if (isGroqConfigured()) providers.push('groq');
      if (process.env.GEMINI_API_KEY?.trim()) providers.push('gemini');
    }

    for (const provider of providers) {
      try {
        const result =
          provider === 'groq'
            ? await analyzeRequestWithGroq(commonInput)
            : await analyzeRequestWithGemini(commonInput);
        res.json({
          ...result,
          analysisSource: 'smart-ai',
        });
        return;
      } catch (providerErr) {
        console.warn(
          `AI provider ${provider} failed, trying fallback:`,
          providerErr instanceof Error ? providerErr.message : providerErr
        );
      }
    }

    // Automatic fallback to free built-in Rule Engine so users always get a working brief
    const fallbackProject = analyzeRequestWithRules(commonInput);
    res.json({
      ...fallbackProject,
      usedFallback: true,
      fallbackNote:
        providers.length === 0
          ? 'Smart AI is not configured on the server yet, so BriefReady ran the Built-in engine.'
          : 'Smart AI was temporarily unavailable, so BriefReady completed this review using the Built-in engine.',
    });
  } catch (err: unknown) {
    const typed = err as { status?: number; message?: string; code?: string };
    res.status(typed?.status || 500).json({
      ...(typed?.code ? { code: typed.code } : {}),
      detail: typed?.message || 'Analysis failed. Please try again.',
    });
  }
});

// Client reply matcher with unified AI failover -> built-in Rule Engine fallback
app.post('/api/analysis/match-replies', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const replyText = typeof body.replyText === 'string' ? body.replyText.trim() : '';
    const rawQuestions = Array.isArray(body.questions) ? body.questions : [];
    const questions: OpenQuestionInput[] = rawQuestions
      .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
      .map((q) => ({
        id: String(q.id || ''),
        question: String(q.question || '').slice(0, 400),
        reason: typeof q.reason === 'string' ? q.reason.slice(0, 240) : '',
      }))
      .filter((q) => q.id && q.question);

    if (replyText.length < 3) {
      res.status(400).json({ detail: 'Paste the client reply message before matching.' });
      return;
    }
    if (questions.length === 0) {
      res.status(400).json({ detail: 'There are no open questions to match against.' });
      return;
    }

    const rawMode = String(body.mode || 'rules');
    const useAi = rawMode === 'ai' || rawMode === 'groq' || rawMode === 'gemini';

    let hadConfiguredProvider = false;
    if (useAi) {
      const providers: Array<'groq' | 'gemini'> = [];
      if (isGroqConfigured()) providers.push('groq');
      if (process.env.GEMINI_API_KEY?.trim()) providers.push('gemini');
      hadConfiguredProvider = providers.length > 0;

      for (const provider of providers) {
        try {
          const matches = await matchRepliesWithAI(
            replyText.slice(0, MAX_TEXT_CHARS),
            questions,
            provider
          );
          res.json({ matches, engine: 'Smart AI', usedFallback: false });
          return;
        } catch (providerErr) {
          console.warn(
            `Reply matcher provider ${provider} failed, trying fallback:`,
            providerErr instanceof Error ? providerErr.message : providerErr
          );
        }
      }
    }

    const matches = matchRepliesWithRules(replyText.slice(0, MAX_TEXT_CHARS), questions);
    res.json({
      matches,
      engine: 'Built-in Engine',
      usedFallback: useAi,
      ...(useAi
        ? {
            fallbackNote: hadConfiguredProvider
              ? 'Smart AI was temporarily unavailable, so replies were matched with the Built-in engine.'
              : 'Smart AI is not configured yet, so replies were matched with the Built-in engine.',
          }
        : {}),
    });
  } catch (err: unknown) {
    const typed = err as { status?: number; message?: string; code?: string };
    res.status(typed?.status || 500).json({
      ...(typed?.code ? { code: typed.code } : {}),
      detail: typed?.message || 'Could not match client reply.',
    });
  }
});

// Shared server-side PDF export handler (supports optional branding & sign-off)
async function handlePdfExport(req: Request, res: Response) {
  try {
    const { project, branding } = extractExportPayload(req.body);
    if (!project || typeof project.title !== 'string' || !project.title.trim()) {
      res.status(400).json({ detail: 'Invalid project brief payload for PDF export.' });
      return;
    }

    const pdfBuffer = await buildBriefPdfBuffer(project, branding);
    const filename = `${slugifyFilename(project.title)}-brief.pdf`;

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

// Shared server-side Word (.docx) export handler
async function handleDocxExport(req: Request, res: Response) {
  try {
    const { project, branding } = extractExportPayload(req.body);
    if (!project || typeof project.title !== 'string' || !project.title.trim()) {
      res.status(400).json({ detail: 'Invalid project brief payload for DOCX export.' });
      return;
    }

    const docxBuffer = await buildBriefDocxBuffer(project, branding);
    const filename = `${slugifyFilename(project.title)}-brief.docx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(docxBuffer.length));
    res.send(docxBuffer);
  } catch (err: unknown) {
    const typed = err as { message?: string };
    res.status(500).json({
      detail: typed?.message || 'Failed to generate downloadable Word document.',
    });
  }
}

app.post('/api/export/pdf', handlePdfExport);
app.post('/api/projects/:id/export/pdf', handlePdfExport);
app.post('/api/export/docx', handleDocxExport);
app.post('/api/projects/:id/export/docx', handleDocxExport);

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

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection in BriefReady server:', reason);
});

export default app;

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start BriefReady server:', err);
    process.exit(1);
  });
}
