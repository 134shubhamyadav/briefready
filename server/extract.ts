import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import path from 'node:path';

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // "%PDF-"
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // "PK\x03\x04"

const ALLOWED_PDF_MIMES = new Set(['application/pdf', 'application/x-pdf', 'application/octet-stream']);
const ALLOWED_DOCX_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/octet-stream',
]);

export interface ExtractResult {
  text: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  parser: string;
  characterCount: number;
  wordCount: number;
  isSimulated: false;
  note: string;
}

export async function extractDocumentText(file: Express.Multer.File): Promise<ExtractResult> {
  const safeName = path.basename(file.originalname || 'document').slice(0, 180);
  const ext = path.extname(safeName).toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  const buffer = file.buffer;

  if (!buffer || buffer.length === 0) {
    const err = new Error('The uploaded file is empty.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  let extracted = '';
  let fileType: 'pdf' | 'docx';
  let parserLabel = '';

  if (ext === '.pdf') {
    if (!ALLOWED_PDF_MIMES.has(mime)) {
      const err = new Error('Invalid MIME type for a PDF document.') as Error & { status?: number };
      err.status = 400;
      throw err;
    }
    if (buffer.length < PDF_MAGIC.length || !buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
      const err = new Error('This file does not have a valid PDF signature.') as Error & {
        status?: number;
      };
      err.status = 400;
      throw err;
    }

    fileType = 'pdf';
    parserLabel = 'pdf-parse (Server)';
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      extracted = (result?.text || '').trim();
    } catch {
      const err = new Error(
        'Could not read text from this PDF. It may be password-protected or corrupted.'
      ) as Error & { status?: number };
      err.status = 422;
      throw err;
    } finally {
      await parser.destroy().catch(() => {});
    }
  } else if (ext === '.docx') {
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

    fileType = 'docx';
    parserLabel = 'mammoth (Server)';
    try {
      const result = await mammoth.extractRawText({ buffer });
      extracted = (result?.value || '').trim();
    } catch {
      const err = new Error(
        'Could not read text from this DOCX file. Make sure it is a standard Word (.docx) document.'
      ) as Error & { status?: number };
      err.status = 422;
      throw err;
    }
  } else {
    const err = new Error('Only .pdf and .docx files are supported.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  // Collapse excessive blank lines while preserving paragraphs
  const normalized = extracted
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (normalized.length < 10) {
    const err = new Error(
      fileType === 'pdf'
        ? 'No selectable text was found in this PDF (it may be a scanned image). Please paste the request text instead.'
        : 'No readable text was found inside this DOCX file.'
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
    note: `Extracted ${wordCount} words from ${safeName} on the server. Review or edit the text below before running analysis.`,
  };
}
