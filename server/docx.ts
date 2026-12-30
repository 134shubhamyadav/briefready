import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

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

function safeStr(val: unknown, maxLen = 4000): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim().slice(0, maxLen);
}

function safeHex(val: unknown, fallback = '0F5C4D'): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned.toUpperCase() : fallback;
}

function formatDate(iso: unknown): string {
  if (typeof iso !== 'string') {
    return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export interface BrandingOptions {
  brandName?: string;
  authorName?: string;
  accentColor?: string;
  footerNote?: string;
  includeSignOff?: boolean;
  reviewerName?: string;
  signOffDate?: string;
}

export async function buildBriefDocxBuffer(
  rawProject: Record<string, unknown>,
  branding: BrandingOptions = {}
): Promise<Buffer> {
  const title = safeStr(rawProject.title, 160) || 'Project Brief';
  const clientName = safeStr(rawProject.clientName, 120) || 'To be confirmed';
  const updatedAt = formatDate(rawProject.updatedAt);
  const sourceText = safeStr(rawProject.sourceText, 25000) || '—';

  const brandName = safeStr(branding.brandName, 80) || 'BriefReady';
  const authorName = safeStr(branding.authorName, 80);
  const accentHex = safeHex(branding.accentColor, '0F5C4D');
  const footerNote =
    safeStr(branding.footerNote, 200) ||
    `${brandName} · Unresolved items remain marked "To be confirmed" until approved.`;
  const includeSignOff = branding.includeSignOff !== false;
  const reviewerName = safeStr(branding.reviewerName, 100);
  const signOffDate = safeStr(branding.signOffDate, 60) || updatedAt;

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
    .filter((q) => !safeStr(q.answer, 1000))
    .sort((a, b) => (PRIORITY_RANK[String(a.priority)] || 9) - (PRIORITY_RANK[String(b.priority)] || 9));

  const sectionHeading = (text: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 320, after: 120 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex },
      },
      children: [
        new TextRun({
          text: text.toUpperCase(),
          bold: true,
          size: 20,
          color: accentHex,
        }),
      ],
    });

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `${brandName.toUpperCase()}  ·  STRUCTURED PROJECT BRIEF`,
          bold: true,
          size: 16,
          color: accentHex,
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 80 },
      children: [new TextRun({ text: title, bold: true, size: 40, color: '121816' })],
    }),
    new Paragraph({
      spacing: { after: 220 },
      children: [
        new TextRun({
          text: `Client: ${clientName}   |   Updated: ${updatedAt}${
            authorName ? `   |   Prepared by: ${authorName}` : ''
          }`,
          size: 19,
          color: '35403C',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 200 },
      shading: { type: ShadingType.CLEAR, fill: 'F5F6F4' },
      children: [
        new TextRun({
          text: `  ${confirmed.length} Confirmed   ·   ${unclear.length} Unclear   ·   ${conflicting.length} Conflicting   ·   ${missing.length} Missing  `,
          bold: true,
          size: 18,
          color: '121816',
        }),
      ],
    }),
    sectionHeading('1. Structured Draft Brief'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: BRIEF_SECTIONS.map((sec) => {
        const val = safeStr(brief[sec.key], 2000) || 'To be confirmed';
        const isTbc = val.toLowerCase() === 'to be confirmed';
        return new TableRow({
          children: [
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: 'F5F6F4' },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: sec.label, bold: true, size: 18, color: '35403C' })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 70, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: isTbc ? 'FDF6E7' : 'FFFFFF' },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: val,
                      italics: isTbc,
                      size: 19,
                      color: isTbc ? '8F5209' : '121816',
                    }),
                  ],
                }),
              ],
            }),
          ],
        });
      }),
    }),
    sectionHeading('2. Deliverables Checklist'),
  ];

  if (checklist.length === 0) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: 'To be confirmed', italics: true, color: '5F6D68', size: 19 })],
      })
    );
  } else {
    for (const item of checklist.slice(0, 40)) {
      const box = item.completed ? '[x]' : '[ ]';
      const tag = item.confirmed ? ' (Confirmed)' : ' (To be confirmed)';
      children.push(
        new Paragraph({
          spacing: { after: 70 },
          children: [
            new TextRun({ text: `${box}  `, bold: true, size: 19, color: '35403C' }),
            new TextRun({ text: safeStr(item.text, 240), size: 19, color: '121816' }),
            new TextRun({
              text: tag,
              size: 17,
              italics: !item.confirmed,
              color: item.confirmed ? '0D6B4F' : '8F5209',
            }),
          ],
        })
      );
    }
  }

  if (conflicting.length > 0) {
    children.push(sectionHeading('3. Conflicting Requirements to Resolve'));
    for (const item of conflicting.slice(0, 20)) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: safeStr(item.title, 180), bold: true, size: 19, color: '8A2942' }),
          ],
        })
      );
      if (item.quote) {
        children.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({ text: `Quote A: "${safeStr(item.quote, 400)}"`, size: 17, color: '35403C' }),
            ],
          })
        );
      }
      if (item.conflictQuote) {
        children.push(
          new Paragraph({
            spacing: { after: 90 },
            children: [
              new TextRun({
                text: `vs. Quote B: "${safeStr(item.conflictQuote, 400)}"`,
                size: 17,
                color: '8A2942',
              }),
            ],
          })
        );
      }
    }
  }

  children.push(sectionHeading(conflicting.length > 0 ? '4. Open Clarification Questions' : '3. Open Clarification Questions'));
  if (openQuestions.length === 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: 'All clarification questions have been answered.',
            color: '0D6B4F',
            size: 19,
          }),
        ],
      })
    );
  } else {
    openQuestions.slice(0, 20).forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `${idx + 1}. [${String(q.priority || 'medium').toUpperCase()}] `,
              bold: true,
              size: 18,
              color: q.priority === 'high' ? '9F3123' : q.priority === 'medium' ? '8F5209' : '35403C',
            }),
            new TextRun({ text: safeStr(q.question, 400), size: 19, color: '121816' }),
          ],
        })
      );
    });
  }

  children.push(sectionHeading(conflicting.length > 0 ? '5. Original Client Request' : '4. Original Client Request'));
  children.push(
    new Paragraph({
      spacing: { after: 160 },
      shading: { type: ShadingType.CLEAR, fill: 'F5F6F4' },
      children: [new TextRun({ text: sourceText.slice(0, 12000), size: 17, color: '35403C' })],
    })
  );

  if (includeSignOff) {
    children.push(sectionHeading(conflicting.length > 0 ? '6. Scope Approval & Sign-Off' : '5. Scope Approval & Sign-Off'));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 120, bottom: 120, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: 'CLIENT APPROVAL', bold: true, size: 15, color: '5F6D68' })],
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [new TextRun({ text: `Name: ${clientName}`, size: 18, color: '121816' })],
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [new TextRun({ text: 'Signature: ___________________________', size: 18, color: '35403C' })],
                  }),
                  new Paragraph({
                    spacing: { before: 100 },
                    children: [new TextRun({ text: 'Date: ___________________________', size: 18, color: '35403C' })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 120, bottom: 120, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: 'PROJECT LEAD / REVIEWER', bold: true, size: 15, color: '5F6D68' })],
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [
                      new TextRun({
                        text: `Name: ${reviewerName || authorName || '___________________________'}`,
                        size: 18,
                        color: '121816',
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [new TextRun({ text: 'Signature: ___________________________', size: 18, color: '35403C' })],
                  }),
                  new Paragraph({
                    spacing: { before: 100 },
                    children: [new TextRun({ text: `Date: ${signOffDate}`, size: 18, color: '35403C' })],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  }

  const doc = new Document({
    creator: authorName || brandName,
    title: `${title} — ${brandName}`,
    description: 'Structured Project Brief',
    sections: [
      {
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `${footerNote}   ·   Page `, size: 15, color: '5F6D68' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 15, color: '5F6D68' }),
                  new TextRun({ text: ' of ', size: 15, color: '5F6D68' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 15, color: '5F6D68' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}
