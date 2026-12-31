import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';
import path from 'node:path';
import { getActiveGeminiModel } from './gemini.ts';

function ensurePdfGlobals() {
  const g = globalThis as Record<string, unknown>;
  if (typeof g.DOMMatrix === 'undefined') {
    g.DOMMatrix = class DOMMatrix {
      a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
      constructor() {}
      multiply() { return new (g.DOMMatrix as new () => object)(); }
      translate() { return new (g.DOMMatrix as new () => object)(); }
      scale() { return new (g.DOMMatrix as new () => object)(); }
      inverse() { return new (g.DOMMatrix as new () => object)(); }
    };
  }
  if (typeof g.ImageData === 'undefined') {
    g.ImageData = class ImageData { constructor() {} };
  }
  if (typeof g.Path2D === 'undefined') {
    g.Path2D = class Path2D { constructor() {} };
  }
}

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // "%PDF-"
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // "PK\x03\x04"

const ALLOWED_PDF_MIMES = new Set(['application/pdf', 'application/x-pdf', 'application/octet-stream']);
const ALLOWED_DOCX_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/octet-stream',
]);
const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const TEXT_EXTS = new Set(['.txt', '.md', '.eml', '.csv']);

export interface ExtractResult {
  text: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'text' | 'image';
  parser: string;
  characterCount: number;
  wordCount: number;
  isSimulated: false;
  note: string;
}

function stripEmlHeaders(raw: string): string {
  const parts = raw.split(/\r?\n\r?\n/);
  if (parts.length < 2) return raw;
  const headerLines = parts[0].split(/\r?\n/);
  const subjectLine = headerLines.find((l) => /^subject:/i.test(l));
  const fromLine = headerLines.find((l) => /^from:/i.test(l));
  const body = parts.slice(1).join('\n\n').trim();
  const prefix = [subjectLine, fromLine].filter(Boolean).join('\n');
  return prefix ? `${prefix}\n\n${body}` : body;
}

function normalizeAndFinalize(
  extracted: string,
  safeName: string,
  fileType: 'pdf' | 'docx' | 'text' | 'image',
  parserLabel: string
): ExtractResult {
  const normalized = extracted
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (normalized.length < 5) {
    const err = new Error(
      fileType === 'pdf'
        ? 'No selectable text was found in this PDF (it may be a scanned image). Please paste the text or upload a screenshot image.'
        : fileType === 'image'
        ? 'No readable text was detected in this image.'
        : 'No readable text was found inside this file.'
    ) as Error & { status?: number };
    err.status = 422;
    throw err;
  }

  const capped = normalized.slice(0, 30000);
  const wordCount = capped.split(/\s+/).filter(Boolean).length;

  return {
    text: capped,
    fileName: safeName,
    fileType,
    parser: parserLabel,
    characterCount: capped.length,
    wordCount,
    isSimulated: false,
    note: `Extracted ${wordCount} words from ${safeName} (${parserLabel}). Review or edit before analyzing.`,
  };
}

export async function extractDocumentText(file: Express.Multer.File): Promise<ExtractResult> {
  const safeName = path.basename(file.originalname || 'document').slice(0, 180);
  const ext = path.extname(safeName).toLowerCase();
  const mime = (file.mimetype || '').split(';')[0].trim().toLowerCase();
  const buffer = file.buffer;

  if (!buffer || buffer.length === 0) {
    const err = new Error('The uploaded file is empty.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  if (ext === '.pdf') {
    if (!ALLOWED_PDF_MIMES.has(mime)) {
      const err = new Error('Invalid MIME type for a PDF document.') as Error & { status?: number };
      err.status = 400;
      throw err;
    }
    const headerSlice = buffer.subarray(0, Math.min(buffer.length, 1024));
    if (headerSlice.indexOf(PDF_MAGIC) === -1) {
      const err = new Error('This file does not have a valid PDF signature.') as Error & {
        status?: number;
      };
      err.status = 400;
      throw err;
    }

    ensurePdfGlobals();
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return normalizeAndFinalize((result?.text || '').trim(), safeName, 'pdf', 'pdf-parse');
    } catch (parseErr) {
      if ((parseErr as { status?: number })?.status === 422) throw parseErr;
      console.error('PDF extraction failed:', parseErr instanceof Error ? parseErr.message : parseErr);
      const err = new Error(
        'Could not read text from this PDF. It may be password-protected or corrupted.'
      ) as Error & { status?: number };
      err.status = 422;
      throw err;
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  if (ext === '.docx') {
    if (!ALLOWED_DOCX_MIMES.has(mime)) {
      const err = new Error('Invalid MIME type for a DOCX document.') as Error & { status?: number };
      err.status = 400;
      throw err;
    }
    if (buffer.length < ZIP_MAGIC.length || !buffer.subarray(0, ZIP_MAGIC.length).equals(ZIP_MAGIC)) {
      const err = new Error('This file does not have a valid DOCX archive signature.') as Error & {
        status?: number;
      };
      err.status = 400;
      throw err;
    }

    try {
      const result = await mammoth.extractRawText({ buffer });
      return normalizeAndFinalize((result?.value || '').trim(), safeName, 'docx', 'mammoth');
    } catch (parseErr) {
      if ((parseErr as { status?: number })?.status === 422) throw parseErr;
      const err = new Error(
        'Could not read text from this DOCX file. Make sure it is a standard Word (.docx) document.'
      ) as Error & { status?: number };
      err.status = 422;
      throw err;
    }
  }

  if (TEXT_EXTS.has(ext)) {
    const rawText = buffer.toString('utf8').replace(/^\uFEFF/, '');
    const processed = ext === '.eml' ? stripEmlHeaders(rawText) : rawText;
    return normalizeAndFinalize(processed, safeName, 'text', ext.slice(1).toUpperCase());
  }

  if (ALLOWED_IMAGE_EXTS.has(ext)) {
    return extractImageTextWithGemini(file);
  }

  const err = new Error(
    'Supported formats: .pdf, .docx, .txt, .md, .eml, .csv, and screenshots (.png, .jpg, .webp).'
  ) as Error & { status?: number };
  err.status = 400;
  throw err;
}

export async function extractImageTextWithGemini(file: Express.Multer.File): Promise<ExtractResult> {
  const safeName = path.basename(file.originalname || 'screenshot.png').slice(0, 180);
  const ext = path.extname(safeName).toLowerCase();
  const mime = (file.mimetype || '').split(';')[0].trim().toLowerCase();

  if (!ALLOWED_IMAGE_EXTS.has(ext) && !ALLOWED_IMAGE_MIMES.has(mime)) {
    const err = new Error('Only PNG, JPG, and WebP images are supported for OCR.') as Error & {
      status?: number;
    };
    err.status = 400;
    throw err;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'Image OCR needs Smart AI vision enabled on the server. Please paste the message text directly instead.'
    ) as Error & { status?: number; code?: string };
    err.status = 503;
    err.code = 'AI_OCR_UNAVAILABLE';
    throw err;
  }

  const resolvedMime =
    ALLOWED_IMAGE_MIMES.has(mime)
      ? mime
      : ext === '.jpg' || ext === '.jpeg'
      ? 'image/jpeg'
      : ext === '.webp'
      ? 'image/webp'
      : 'image/png';

  const ai = new GoogleGenAI({ apiKey });

  const interaction = await ai.interactions.create({
    model: getActiveGeminiModel(),
    input: [
      {
        type: 'image',
        mime_type: resolvedMime,
        data: file.buffer.toString('base64'),
      },
      {
        type: 'text',
        text: 'Transcribe all readable text verbatim from this screenshot, scanned document, or whiteboard note. Preserve line breaks and bullet points. Do not add commentary.',
      },
    ],
    store: false,
  });

  return normalizeAndFinalize(interaction.output_text || '', safeName, 'image', 'Smart AI OCR');
}
