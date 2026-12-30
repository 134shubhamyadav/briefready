import PDFDocument from 'pdfkit';

const BRIEF_SECTIONS = [
  { key: 'overview', label: 'Project Overview' },
  { key: 'objectives', label: 'Primary Objectives' },
  { key: 'audience', label: 'Target Audience' },
  { key: 'scope', label: 'Confirmed Scope & Pages' },
  { key: 'features', label: 'Confirmed Features' },
  { key: 'contentOwner', label: 'Content & Asset Ownership' },
  { key: 'timeline', label: 'Timeline & Deadlines' },
  { key: 'constraints', label: 'Budget & Technical Constraints' },
  { key: 'definitionOfDone', label: 'Definition of Done' },
];

const PRIORITY_RANK: Record<string, number> = { high: 1, medium: 2, low: 3 };
const PRIORITY_LABEL: Record<string, string> = { high: 'HIGH', medium: 'MEDIUM', low: 'LOW' };

function safeText(value: unknown, maxLen = 4000): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u20B9/g, 'INR ')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '')
    .trim()
    .slice(0, maxLen);
}

function formatDate(iso: unknown): string {
  if (typeof iso !== 'string') return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function slugifyFilename(title = 'project-brief'): string {
  return (
    safeText(title, 80)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'project-brief'
  );
}

function safeHex(val: unknown, fallback = '#0f5c4d'): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.trim();
  return /^#[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned : fallback;
}

export interface PdfBrandingOptions {
  brandName?: string;
  authorName?: string;
  accentColor?: string;
  footerNote?: string;
  includeSignOff?: boolean;
  reviewerName?: string;
  signOffDate?: string;
}

export function buildBriefPdfBuffer(
  rawProject: Record<string, unknown>,
  branding: PdfBrandingOptions = {}
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const title = safeText(rawProject.title, 160) || 'Project Brief';
    const clientName = safeText(rawProject.clientName, 120) || 'To be confirmed';
    const updatedAt = formatDate(rawProject.updatedAt);
    const sourceText = safeText(rawProject.sourceText, 30000) || '—';
    const analysisSource = safeText(rawProject.analysisSource, 80);

    const brandName = safeText(branding.brandName, 80) || 'BriefReady';
    const authorName = safeText(branding.authorName, 80);
    const accentColor = safeHex(branding.accentColor, '#0f5c4d');
    const footerNote =
      safeText(branding.footerNote, 180) ||
      `${brandName}  ·  Unresolved items remain marked "To be confirmed" until approved.`;
    const includeSignOff = branding.includeSignOff !== false;
    const reviewerName = safeText(branding.reviewerName, 100);
    const signOffDate = safeText(branding.signOffDate, 60) || updatedAt;

    const brief = (rawProject.brief && typeof rawProject.brief === 'object' ? rawProject.brief : {}) as Record<
      string,
      unknown
    >;
    const requirements = Array.isArray(rawProject.requirements)
      ? rawProject.requirements.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      : [];
    const checklist = Array.isArray(rawProject.checklist)
      ? rawProject.checklist.filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
      : [];
    const questions = Array.isArray(rawProject.questions)
      ? rawProject.questions.filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
      : [];

    const confirmed = requirements.filter((r) => r.status === 'confirmed');
    const unclear = requirements.filter((r) => r.status === 'unclear');
    const conflicting = requirements.filter((r) => r.status === 'conflicting');
    const missing = requirements.filter((r) => r.status === 'missing');
    const openQuestions = questions
      .filter((q) => !safeText(q.answer, 1000))
      .sort((a, b) => (PRIORITY_RANK[String(a.priority)] || 9) - (PRIORITY_RANK[String(b.priority)] || 9));

    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      bufferPages: true,
      info: {
        Title: `${title} — BriefReady Draft Brief`,
        Author: 'BriefReady',
        Subject: 'Structured Project Brief',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const leftX = doc.page.margins.left;

    const ensureSpace = (needed: number) => {
      if (doc.y + needed > doc.page.height - doc.page.margins.bottom - 24) {
        doc.addPage();
      }
    };

    const drawSectionHeading = (num: string, heading: string) => {
      ensureSpace(40);
      doc.moveDown(0.9);
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(accentColor)
        .text(`${num}. ${heading.toUpperCase()}`, leftX, doc.y, { characterSpacing: 0.8 });
      const lineY = doc.y + 3;
      doc.moveTo(leftX, lineY).lineTo(leftX + pageWidth, lineY).strokeColor('#d7ddd8').lineWidth(0.75).stroke();
      doc.y = lineY + 10;
    };

    // Accent top bar
    doc.rect(0, 0, doc.page.width, 6).fill(accentColor);

    // Header
    doc.y = 42;
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(accentColor)
      .text(`${brandName.toUpperCase()}  ·  CLARIFY FIRST. EXECUTE BETTER.`, leftX, doc.y, {
        characterSpacing: 0.9,
      });

    doc.moveDown(0.35);
    doc.font('Helvetica-Bold').fontSize(21).fillColor('#121816').text(title, leftX, doc.y, { width: pageWidth });

    doc.moveDown(0.25);
    const sourceLabel =
      analysisSource === 'smart-ai' ||
      analysisSource.startsWith('groq') ||
      analysisSource.startsWith('gemini')
        ? 'Smart AI'
        : analysisSource === 'rule-engine'
        ? 'Built-in Engine'
        : 'Manual / Local';
    const metaLine = `Client: ${clientName}   |   Updated: ${updatedAt}${
      authorName ? `   |   Prepared by: ${authorName}` : ''
    }${analysisSource ? `   |   Source: ${sourceLabel}` : ''}`;
    doc.font('Helvetica').fontSize(9.5).fillColor('#35403c').text(metaLine, leftX, doc.y, { width: pageWidth });

    // Summary pills row
    doc.moveDown(0.8);
    const pills = [
      { label: `${confirmed.length} Confirmed`, bg: '#ebf6f1', fg: '#0d6b4f', border: '#b5decc' },
      { label: `${unclear.length} Unclear`, bg: '#fdf6e7', fg: '#8f5209', border: '#ecd3a1' },
      { label: `${conflicting.length} Conflicting`, bg: '#fbf0f3', fg: '#8a2942', border: '#e5bdc8' },
      { label: `${missing.length} Missing`, bg: '#fcf1ef', fg: '#9f3123', border: '#e8c1bb' },
    ];
    let pillX = leftX;
    const pillY = doc.y;
    const pillH = 22;
    const pillGap = 8;
    doc.font('Helvetica-Bold').fontSize(8.5);
    for (const pill of pills) {
      const w = doc.widthOfString(pill.label) + 18;
      doc.roundedRect(pillX, pillY, w, pillH, 5).fillAndStroke(pill.bg, pill.border);
      doc.fillColor(pill.fg).text(pill.label, pillX + 9, pillY + 6.5, { lineBreak: false });
      pillX += w + pillGap;
    }
    doc.y = pillY + pillH + 10;

    // 1. Structured Draft Brief
    drawSectionHeading('1', 'Structured Draft Brief');
    for (const sec of BRIEF_SECTIONS) {
      const val = safeText(brief[sec.key], 2000) || 'To be confirmed';
      const isTbc = val.toLowerCase() === 'to be confirmed';
      doc.font('Helvetica').fontSize(9.5);
      const textH = doc.heightOfString(val, { width: pageWidth - 20 });
      const boxH = Math.max(40, textH + 28);
      ensureSpace(boxH + 8);

      const boxY = doc.y;
      doc.roundedRect(leftX, boxY, pageWidth, boxH, 5).fillAndStroke(isTbc ? '#fdf6e7' : '#ffffff', isTbc ? '#ecd3a1' : '#d7ddd8');
      doc
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .fillColor('#5f6d68')
        .text(sec.label.toUpperCase(), leftX + 10, boxY + 8, { characterSpacing: 0.4 });
      doc
        .font(isTbc ? 'Helvetica-Oblique' : 'Helvetica')
        .fontSize(9.5)
        .fillColor(isTbc ? '#8f5209' : '#121816')
        .text(val, leftX + 10, boxY + 20, { width: pageWidth - 20 });
      doc.y = boxY + boxH + 7;
    }

    // 2. Findings Breakdown (Conflicting / Unclear / Confirmed / Missing)
    if (requirements.length > 0) {
      drawSectionHeading('2', 'Requirement Findings & Verbatim Quotes');
      const statusGroups = [
        { list: conflicting, label: 'CONFLICTING', fg: '#8a2942', bg: '#fbf0f3', border: '#e5bdc8' },
        { list: unclear, label: 'UNCLEAR', fg: '#8f5209', bg: '#fdf6e7', border: '#ecd3a1' },
        { list: missing, label: 'MISSING', fg: '#9f3123', bg: '#fcf1ef', border: '#e8c1bb' },
        { list: confirmed, label: 'CONFIRMED', fg: '#0d6b4f', bg: '#ebf6f1', border: '#b5decc' },
      ];

      for (const group of statusGroups) {
        for (const req of group.list.slice(0, 20)) {
          const rTitle = safeText(req.title, 180) || 'Item';
          const cat = safeText(req.category, 40) || 'General';
          const quote = safeText(req.quote, 500);
          const conflictQuote = safeText(req.conflictQuote, 500);
          const rationale = safeText(req.rationale, 500);

          const textW = pageWidth - 14;
          let estH = 14;
          doc.font('Helvetica-Bold').fontSize(9.5);
          estH += doc.heightOfString(rTitle, { width: textW }) + 3;
          if (quote) {
            doc.font('Courier').fontSize(8);
            estH += doc.heightOfString(`Quote A: "${quote}"`, { width: textW }) + 3;
          }
          if (conflictQuote) {
            doc.font('Courier').fontSize(8);
            estH += doc.heightOfString(`vs. Quote B: "${conflictQuote}"`, { width: textW }) + 2;
          }
          if (rationale) {
            doc.font('Helvetica').fontSize(8.5);
            estH += doc.heightOfString(rationale, { width: textW }) + 4;
          }
          const barH = Math.max(24, estH);
          ensureSpace(barH + 10);

          const cardY = doc.y;
          doc.rect(leftX, cardY, 3, barH).fill(group.fg);
          doc
            .font('Helvetica-Bold')
            .fontSize(7.5)
            .fillColor(group.fg)
            .text(`${group.label}  ·  ${cat}`, leftX + 10, cardY + 1);
          doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#121816').text(rTitle, leftX + 10, doc.y + 1, {
            width: textW,
          });
          if (quote) {
            doc
              .font('Courier')
              .fontSize(8)
              .fillColor('#35403c')
              .text(`Quote A: "${quote}"`, leftX + 10, doc.y + 2, { width: textW });
          }
          if (conflictQuote) {
            doc
              .font('Courier')
              .fontSize(8)
              .fillColor('#8a2942')
              .text(`vs. Quote B: "${conflictQuote}"`, leftX + 10, doc.y + 1, { width: textW });
          }
          if (rationale) {
            doc
              .font('Helvetica')
              .fontSize(8.5)
              .fillColor('#35403c')
              .text(rationale, leftX + 10, doc.y + 2, { width: textW });
          }
          doc.y = Math.max(doc.y, cardY + barH) + 8;
        }
      }
    }

    // 3. Deliverables Checklist
    drawSectionHeading('3', 'Deliverables Checklist');
    if (checklist.length === 0) {
      doc.font('Helvetica-Oblique').fontSize(9.5).fillColor('#5f6d68').text('To be confirmed', leftX);
    } else {
      for (const item of checklist.slice(0, 35)) {
        const text = safeText(item.text, 220);
        const mark = item.completed ? '[x]' : '[ ]';
        const tag = item.confirmed ? 'Confirmed' : 'To be confirmed';
        doc.font('Helvetica').fontSize(9.5);
        const rowH = Math.max(16, doc.heightOfString(text, { width: pageWidth - 122 }));
        ensureSpace(rowH + 6);
        const rowY = doc.y;
        doc.font('Courier').fontSize(9).fillColor('#35403c').text(mark, leftX, rowY, { lineBreak: false });
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor(item.completed ? '#5f6d68' : '#121816')
          .text(text, leftX + 24, rowY, { width: pageWidth - 122 });
        doc
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .fillColor(item.confirmed ? '#0d6b4f' : '#8f5209')
          .text(tag, leftX + pageWidth - 92, rowY + 1, { width: 92, align: 'right', lineBreak: false });
        doc.y = rowY + rowH + 6;
      }
    }

    // 4. Open Clarification Questions
    drawSectionHeading('4', 'Open Clarification Questions');
    if (openQuestions.length === 0) {
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#0d6b4f')
        .text('All clarification questions have been answered.', leftX);
    } else {
      openQuestions.slice(0, 15).forEach((q, idx) => {
        const qText = safeText(q.question, 400);
        const pKey = String(q.priority || 'medium');
        const pLabel = PRIORITY_LABEL[pKey] || 'MEDIUM';
        const pColor = pKey === 'high' ? '#9f3123' : pKey === 'medium' ? '#8f5209' : '#35403c';
        ensureSpace(26);
        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor(pColor)
          .text(`${idx + 1}. [${pLabel}] `, leftX, doc.y, { continued: true });
        doc.font('Helvetica').fontSize(9.5).fillColor('#121816').text(qText, { width: pageWidth - 10 });
        doc.moveDown(0.3);
      });
    }

    // 5. Original Client Request
    drawSectionHeading('5', 'Original Client Request (Verbatim Source)');
    ensureSpace(50);
    doc.font('Courier').fontSize(8.5).fillColor('#35403c');
    const srcText = sourceText.slice(0, 8000);
    doc.text(srcText, leftX + 8, doc.y, { width: pageWidth - 16, lineGap: 2 });

    // 6. Optional Formal Sign-Off Block
    if (includeSignOff) {
      drawSectionHeading('6', 'Scope Approval & Sign-Off');
      ensureSpace(105);
      const colGap = 18;
      const colW = (pageWidth - colGap) / 2;
      const boxY = doc.y;
      const boxH = 88;
      doc.roundedRect(leftX, boxY, colW, boxH, 5).fillAndStroke('#f5f6f4', '#d7ddd8');
      doc.roundedRect(leftX + colW + colGap, boxY, colW, boxH, 5).fillAndStroke('#f5f6f4', '#d7ddd8');

      doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#5f6d68').text('CLIENT APPROVAL', leftX + 12, boxY + 10);
      doc.font('Helvetica').fontSize(8.5).fillColor('#121816').text(`Name: ${clientName}`, leftX + 12, boxY + 26, { width: colW - 24 });
      doc.font('Helvetica').fontSize(8.5).fillColor('#35403c').text('Signature: ______________________', leftX + 12, boxY + 48);
      doc.font('Helvetica').fontSize(8.5).fillColor('#35403c').text('Date: ___________________________', leftX + 12, boxY + 66);

      const rx = leftX + colW + colGap + 12;
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#5f6d68').text('PROJECT LEAD / REVIEWER', rx, boxY + 10);
      doc.font('Helvetica').fontSize(8.5).fillColor('#121816').text(`Name: ${reviewerName || authorName || '______________________'}`, rx, boxY + 26, { width: colW - 24 });
      doc.font('Helvetica').fontSize(8.5).fillColor('#35403c').text('Signature: ______________________', rx, boxY + 48);
      doc.font('Helvetica').fontSize(8.5).fillColor('#35403c').text(`Date: ${signOffDate}`, rx, boxY + 66);
      doc.y = boxY + boxH + 8;
    }

    // Page footers
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const footerY = doc.page.height - 32;
      doc
        .moveTo(leftX, footerY - 6)
        .lineTo(leftX + pageWidth, footerY - 6)
        .strokeColor('#d7ddd8')
        .lineWidth(0.5)
        .stroke();
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor('#5f6d68')
        .text(footerNote, leftX, footerY, { width: pageWidth - 80, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor('#5f6d68')
        .text(`Page ${i + 1} of ${range.count}`, leftX + pageWidth - 70, footerY, {
          width: 70,
          align: 'right',
          lineBreak: false,
        });
    }

    doc.end();
  });
}
