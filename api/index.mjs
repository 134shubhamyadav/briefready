// server.ts
import express from "express";
import multer from "multer";
import fs2 from "node:fs";
import path3 from "node:path";
import { fileURLToPath as fileURLToPath2, pathToFileURL } from "node:url";

// server/extract.ts
import mammoth from "mammoth";
import { GoogleGenAI as GoogleGenAI2 } from "@google/genai";
import path from "node:path";

// server/gemini.ts
import { GoogleGenAI } from "@google/genai";

// server/analysisShared.ts
import crypto from "node:crypto";

// server/templates.ts
var PROJECT_TEMPLATE_META = {
  general: {
    id: "general",
    label: "General Project",
    promptHint: "General client deliverable request.",
    extraChecks: []
  },
  web_app: {
    id: "web_app",
    label: "Web App / SaaS",
    promptHint: "Web application or SaaS platform with user flows, authentication, APIs, and hosting.",
    extraChecks: [
      {
        title: "User roles & permissions matrix",
        category: "Feature",
        rationale: "Web apps typically require clarifying who can view, edit, or administer data.",
        priority: "high",
        question: "Which user roles (e.g., admin, editor, viewer, customer) do you need, and what can each role do?",
        briefField: "features",
        alreadySatisfied: (l) => /\b(admin|role|permission|rbac|super\s?admin|viewer|editor)\b/.test(l)
      },
      {
        title: "Authentication & security requirements",
        category: "Technical",
        rationale: "Login method (email/password, SSO, OAuth) and privacy expectations should be defined before build.",
        priority: "medium",
        question: "How should users sign in (email/password, Google SSO, magic link), and are there any compliance or privacy rules?",
        briefField: "constraints",
        alreadySatisfied: (l) => /\b(sso|oauth|google\s+login|magic\s+link|2fa|mfa|gdpr|hipaa)\b/.test(l)
      }
    ]
  },
  ecommerce: {
    id: "ecommerce",
    label: "E-Commerce Store",
    promptHint: "Online store covering catalog, variants, payments, shipping, tax, and returns.",
    extraChecks: [
      {
        title: "Product catalog size & variants",
        category: "Content",
        rationale: "Variant structure (size, color, SKU) and total catalog size heavily affect store setup.",
        priority: "medium",
        question: "Roughly how many products will launch on day one, and do they have variants like size, color, or bundles?",
        briefField: "scope",
        alreadySatisfied: (l) => /\b(sku|variant|catalog|\d+\s+products?)\b/.test(l)
      },
      {
        title: "Tax, invoice & return policy",
        category: "Constraint",
        rationale: "E-commerce launches require clear GST/tax calculation and cancellation/refund rules.",
        priority: "medium",
        question: "Should checkout calculate taxes/GST automatically, and what refund or exchange policy should be shown?",
        briefField: "constraints",
        alreadySatisfied: (l) => /\b(gst|tax|vat|invoice|refund|return\s+policy|exchange)\b/.test(l)
      }
    ]
  },
  mobile_app: {
    id: "mobile_app",
    label: "Mobile App",
    promptHint: "Mobile application (iOS/Android) covering store submission, offline use, and push notifications.",
    extraChecks: [
      {
        title: "Target platforms (iOS / Android / both)",
        category: "Technical",
        rationale: "Platform selection directly impacts budget, timeline, and native device capabilities.",
        priority: "high",
        question: "Should version 1 ship on iOS only, Android only, or both platforms together?",
        briefField: "scope",
        alreadySatisfied: (l) => /\b(ios\s+only|android\s+only|both\s+ios|ios\s+and\s+android|flutter|react\s+native)\b/.test(l)
      },
      {
        title: "App store accounts & release ownership",
        category: "Responsibility",
        rationale: "Publishing requires Apple Developer and Google Play accounts owned by the client.",
        priority: "medium",
        question: "Do you already have Apple Developer and Google Play accounts set up for store submission?",
        briefField: "definitionOfDone",
        alreadySatisfied: (l) => /\b(app\s+store|play\s+store|testflight|store\s+account)\b/.test(l)
      }
    ]
  },
  capstone: {
    id: "capstone",
    label: "University Capstone",
    promptHint: "Academic or faculty project with reporting requirements, evaluation rubric, and submission milestones.",
    extraChecks: [
      {
        title: "Submission rubric & faculty sign-off",
        category: "Definition of Done",
        rationale: "Academic projects must meet specific faculty reporting, formatting, or viva deliverables.",
        priority: "high",
        question: "What exact deliverables are graded by faculty (working demo, report PDF, slides, source repo, or viva)?",
        briefField: "definitionOfDone",
        alreadySatisfied: (l) => /\b(rubric|viva|grading|faculty\s+approval|report\s+submission|thesis)\b/.test(l)
      },
      {
        title: "Team roles & milestone review dates",
        category: "Responsibility",
        rationale: "Capstone projects benefit from explicit member ownership and advisor check-in dates.",
        priority: "medium",
        question: "Who owns each module on the team, and when are your mid-review and final presentation dates?",
        briefField: "timeline",
        alreadySatisfied: (l) => /\b(mid[- ]?review|advisor|mentor|sprint|presentation\s+date)\b/.test(l)
      }
    ]
  },
  branding: {
    id: "branding",
    label: "Branding & Design",
    promptHint: "Visual identity, logo, style guide, and collateral design request.",
    extraChecks: [
      {
        title: "Required brand deliverables & file formats",
        category: "Deliverable",
        rationale: "Branding projects require specifying logo lockups, color/type guides, and source file formats.",
        priority: "high",
        question: "Which final assets do you need (logo variations, typography, color palette, social templates, SVG/Figma/PDF)?",
        briefField: "scope",
        alreadySatisfied: (l) => /\b(svg|figma|style\s+guide|brand\s+guidelines|brand\s+book|logo\s+pack)\b/.test(l)
      },
      {
        title: "Concept count & revision rounds",
        category: "Definition of Done",
        rationale: "Design engagements should agree on initial directions and included revision cycles upfront.",
        priority: "medium",
        question: "How many initial design concepts and revision rounds would you like included in this phase?",
        briefField: "definitionOfDone",
        alreadySatisfied: (l) => /\b(revisions?|concepts?|rounds?|iterations?)\b/.test(l)
      }
    ]
  }
};
function normalizeTemplateId(raw) {
  if (typeof raw !== "string") return "general";
  return raw in PROJECT_TEMPLATE_META ? raw : "general";
}

// server/analysisShared.ts
var BRIEF_FIELDS = [
  "overview",
  "objectives",
  "audience",
  "scope",
  "features",
  "contentOwner",
  "timeline",
  "constraints",
  "definitionOfDone"
];
var VALID_STATUSES = /* @__PURE__ */ new Set(["confirmed", "unclear", "conflicting", "missing"]);
var VALID_CATEGORIES = /* @__PURE__ */ new Set([
  "Deliverable",
  "Feature",
  "Constraint",
  "Date",
  "Responsibility",
  "Content",
  "Technical",
  "Definition of Done"
]);
var VALID_PRIORITIES = /* @__PURE__ */ new Set(["high", "medium", "low"]);
var VALID_BRIEF_FIELDS = new Set(BRIEF_FIELDS);
var PRIORITY_RANK = { high: 1, medium: 2, low: 3 };
function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
}
function verifyVerbatimQuote(sourceText, candidate) {
  if (typeof candidate !== "string") return null;
  const trimmed = candidate.trim().replace(/^["“]|["”]$/g, "").trim();
  if (trimmed.length < 2) return null;
  const idx = sourceText.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return null;
  return sourceText.slice(idx, idx + trimmed.length);
}
function normalizeBriefField(val) {
  if (typeof val !== "string") return "To be confirmed";
  const trimmed = val.trim();
  return trimmed || "To be confirmed";
}
function buildAnalysisPrompt(input) {
  const sourceText = input.sourceText.trim();
  const templateId = normalizeTemplateId(input.templateId);
  const templateMeta = PROJECT_TEMPLATE_META[templateId];
  const userPrompt = [
    input.title?.trim() ? `Project title hint: ${input.title.trim()}` : null,
    input.clientName?.trim() ? `Client name: ${input.clientName.trim()}` : null,
    `Project template focus: ${templateMeta.label} (${templateMeta.promptHint})`,
    "Analyze the following raw client project request and return strict JSON.",
    "",
    "--- CLIENT REQUEST START ---",
    sourceText,
    "--- CLIENT REQUEST END ---"
  ].filter((line) => line !== null).join("\n");
  return { sourceText, templateId, userPrompt };
}
function parseJsonPayload(rawText, errorLabel) {
  try {
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    return JSON.parse(cleaned);
  } catch {
    const err = new Error(`${errorLabel} returned an unreadable response. Please retry the analysis.`);
    err.status = 502;
    throw err;
  }
}
function buildProjectFromAiPayload(parsed, input, sourceText, templateId, analysisSource) {
  const rawReqs = Array.isArray(parsed.requirements) ? parsed.requirements : [];
  const requirements = [];
  const questions = [];
  for (const item of rawReqs.slice(0, 40)) {
    if (!item || typeof item !== "object") continue;
    const r = item;
    const status = VALID_STATUSES.has(String(r.status)) ? String(r.status) : "missing";
    const category = VALID_CATEGORIES.has(String(r.category)) ? String(r.category) : "Feature";
    const title = typeof r.title === "string" && r.title.trim() ? r.title.trim().slice(0, 140) : "Untitled requirement";
    const rationale = typeof r.rationale === "string" ? r.rationale.trim().slice(0, 500) : "";
    const briefField = typeof r.briefField === "string" && VALID_BRIEF_FIELDS.has(r.briefField) ? r.briefField : null;
    const quote = status === "missing" ? null : verifyVerbatimQuote(sourceText, r.quote);
    const conflictQuote = status === "conflicting" ? verifyVerbatimQuote(sourceText, r.conflictQuote) : null;
    const reqId = makeId("req");
    requirements.push({
      id: reqId,
      status,
      title,
      category,
      quote,
      conflictQuote,
      rationale,
      briefField
    });
    const suggestedQ = typeof r.suggestedQuestion === "string" ? r.suggestedQuestion.trim() : "";
    if (status !== "confirmed" && suggestedQ.length > 5) {
      const priority = VALID_PRIORITIES.has(String(r.priority)) ? String(r.priority) : status === "conflicting" ? "high" : "medium";
      const reasonPrefix = status === "conflicting" ? "Conflicting requirement: " : status === "unclear" ? "Vague wording: " : "Missing decision: ";
      questions.push({
        id: makeId("q"),
        linkedRequirementId: reqId,
        priority,
        question: suggestedQ.slice(0, 320),
        reason: `${reasonPrefix}${title}.`,
        answer: "",
        includeInMessage: priority !== "low" || status === "conflicting"
      });
    }
  }
  questions.sort((a, b) => (PRIORITY_RANK[a.priority] || 9) - (PRIORITY_RANK[b.priority] || 9));
  const finalQuestions = questions.slice(0, 10);
  const rawBrief = parsed.brief && typeof parsed.brief === "object" ? parsed.brief : {};
  const brief = {
    overview: normalizeBriefField(rawBrief.overview),
    objectives: normalizeBriefField(rawBrief.objectives),
    audience: normalizeBriefField(rawBrief.audience),
    scope: normalizeBriefField(rawBrief.scope),
    features: normalizeBriefField(rawBrief.features),
    contentOwner: normalizeBriefField(rawBrief.contentOwner),
    timeline: normalizeBriefField(rawBrief.timeline),
    constraints: normalizeBriefField(rawBrief.constraints),
    definitionOfDone: normalizeBriefField(rawBrief.definitionOfDone)
  };
  const rawChecklist = Array.isArray(parsed.checklist) ? parsed.checklist : [];
  const checklist = rawChecklist.slice(0, 30).map((entry) => {
    if (!entry || typeof entry !== "object") return null;
    const c = entry;
    const text = typeof c.text === "string" ? c.text.trim().slice(0, 200) : "";
    if (!text) return null;
    return {
      id: makeId("chk"),
      text,
      confirmed: Boolean(c.confirmed),
      completed: false,
      linkedRequirementId: null
    };
  }).filter((item) => item !== null);
  const inferredTitle = typeof parsed.inferredTitle === "string" && parsed.inferredTitle.trim() ? parsed.inferredTitle.trim().slice(0, 80) : "Project Brief Review";
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const hasUnresolved = finalQuestions.length > 0 || requirements.some((r) => r.status === "conflicting");
  return {
    id: makeId("proj"),
    title: input.title?.trim() || inferredTitle,
    clientName: input.clientName?.trim() || "",
    inputType: input.inputType || "text",
    fileName: input.fileName ? String(input.fileName).slice(0, 180) : null,
    templateId,
    sourceText,
    status: hasUnresolved ? "awaiting_client" : "ready",
    archived: false,
    createdAt: now,
    updatedAt: now,
    requirements,
    questions: finalQuestions,
    brief,
    checklist,
    revisions: [],
    analysisSource
  };
}

// server/gemini.ts
var DEFAULT_MODEL_ID = "gemini-3.5-flash-lite";
function getActiveGeminiModel() {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_MODEL_ID;
}
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets and try again."
    );
    err.status = 503;
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}
var ANALYSIS_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    inferredTitle: {
      type: "string",
      description: "Concise 3-6 word project title derived strictly from the request."
    },
    requirements: {
      type: "array",
      description: "All extracted requirements grouped by confirmed, unclear, conflicting, and missing.",
      items: {
        type: "object",
        properties: {
          status: {
            type: "string",
            enum: ["confirmed", "unclear", "conflicting", "missing"]
          },
          title: {
            type: "string",
            description: "Short, plain-English label for this point."
          },
          category: {
            type: "string",
            enum: [
              "Deliverable",
              "Feature",
              "Constraint",
              "Date",
              "Responsibility",
              "Content",
              "Technical",
              "Definition of Done"
            ]
          },
          quote: {
            type: "string",
            description: "EXACT verbatim substring copied character-for-character from the client request. Empty string for missing items."
          },
          conflictQuote: {
            type: "string",
            description: "For conflicting items ONLY: the second EXACT verbatim substring from the client request that contradicts quote. Empty string otherwise."
          },
          rationale: {
            type: "string",
            description: "Concise explanation of why this is confirmed, why the wording is vague, why the two quotes contradict, or why the missing decision matters."
          },
          briefField: {
            type: "string",
            enum: [
              "overview",
              "objectives",
              "audience",
              "scope",
              "features",
              "contentOwner",
              "timeline",
              "constraints",
              "definitionOfDone",
              "none"
            ]
          },
          suggestedQuestion: {
            type: "string",
            description: "For unclear, conflicting, or missing items: a short, polite, concrete question to ask the client. Empty string for confirmed items."
          },
          priority: {
            type: "string",
            enum: ["high", "medium", "low"]
          }
        },
        required: [
          "status",
          "title",
          "category",
          "quote",
          "conflictQuote",
          "rationale",
          "briefField",
          "suggestedQuestion",
          "priority"
        ]
      }
    },
    brief: {
      type: "object",
      description: 'Draft brief built STRICTLY from confirmed details. Unresolved or missing fields MUST be exactly "To be confirmed".',
      properties: {
        overview: { type: "string" },
        objectives: { type: "string" },
        audience: { type: "string" },
        scope: { type: "string" },
        features: { type: "string" },
        contentOwner: { type: "string" },
        timeline: { type: "string" },
        constraints: { type: "string" },
        definitionOfDone: { type: "string" }
      },
      required: [...BRIEF_FIELDS]
    },
    checklist: {
      type: "array",
      description: "Actionable deliverables checklist items separating confirmed deliverables from items requiring confirmation.",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          confirmed: { type: "boolean" }
        },
        required: ["text", "confirmed"]
      }
    }
  },
  required: ["inferredTitle", "requirements", "brief", "checklist"]
};
var SYSTEM_INSTRUCTION = `You are BriefReady, a disciplined project-requirements analyst that helps freelancers and small teams clarify raw client requests BEFORE work begins.

Core rule (never violate): NEVER silently turn an assumption into a confirmed requirement.

Your job:
1. Extract explicit deliverables, pages, features, constraints, budget, dates/deadlines, target audience, tech stack, content/asset responsibilities, and definition of done. Label these "confirmed".
2. Flag vague, subjective, or unmeasurable wording (for example: "modern", "attractive", "simple", "clean", "quickly", "ASAP", "affordable", "fast", "user-friendly", "scalable", "like X"). Label these "unclear".
3. Carefully detect contradictions / conflicting statements INSIDE the request (for example: "minimal 1-page site" AND "full e-commerce store with blog and member portal", or "launch in 2 days" AND "custom checkout from scratch", or "no backend needed" AND "user accounts and payment webhooks", or conflicting dates/budgets). Label these "conflicting" and populate BOTH "quote" and "conflictQuote" with the two exact contradicting verbatim phrases from the request.
4. Identify important missing project decisions not settled by the request (such as page count/sitemap, concrete deadline, budget range, payment gateway/shipping if e-commerce, content/copy ownership, hosting/domain ownership, and definition of done/acceptance criteria). Label these "missing" with empty quote "".
5. Verbatim quote rule: Every non-empty "quote" and "conflictQuote" MUST be an exact substring that appears verbatim in the user's client request (same words, same punctuation). Do not paraphrase inside quote fields.
6. Draft brief rule: For each field in "brief", include ONLY explicitly confirmed facts from the request. If a field is missing, vague, or conflicting without resolution, set that field to EXACTLY "To be confirmed". Never invent page counts, budgets, deadlines, gateways, or tech stacks.
7. Questions: Produce short, polite, concrete client questions for unclear, conflicting, and missing items (prioritize conflicting and scope-blocking decisions as "high"). Keep them practical and ready to send verbatim.
8. Checklist: Create concise deliverables items marked confirmed=true only for explicitly stated deliverables/features, and confirmed=false for key decisions that still need confirmation (prefix unconfirmed ones with "Confirm ...").`;
async function analyzeRequestWithGemini(input) {
  const ai = getAiClient();
  const { sourceText, templateId, userPrompt } = buildAnalysisPrompt(input);
  const modelId = getActiveGeminiModel();
  let interaction;
  try {
    interaction = await ai.interactions.create({
      model: modelId,
      input: userPrompt,
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: "low"
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: ANALYSIS_RESPONSE_SCHEMA
      },
      store: false
    });
  } catch (err) {
    const raw = err;
    const status = typeof raw?.status === "number" ? raw.status : 502;
    const message = raw?.message || "Upstream Gemini API request failed.";
    if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      const wrapped2 = new Error(
        "Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets."
      );
      wrapped2.status = status === 403 ? 403 : 400;
      throw wrapped2;
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
      const wrapped2 = new Error(
        "Gemini API quota limit reached. Please wait a moment or check your billing tier in Settings > Secrets."
      );
      wrapped2.status = 429;
      throw wrapped2;
    }
    const wrapped = new Error(`AI analysis failed: ${message}`);
    wrapped.status = status >= 400 && status < 600 ? status : 502;
    throw wrapped;
  }
  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    const err = new Error("Gemini returned an empty response. Please try analyzing again.");
    err.status = 502;
    throw err;
  }
  const parsed = parseJsonPayload(rawText, "Gemini");
  return buildProjectFromAiPayload(parsed, input, sourceText, templateId, modelId);
}

// server/extract.ts
function ensurePdfGlobals() {
  const g = globalThis;
  if (typeof g.DOMMatrix === "undefined") {
    g.DOMMatrix = class DOMMatrix {
      a = 1;
      b = 0;
      c = 0;
      d = 1;
      e = 0;
      f = 0;
      constructor() {
      }
      multiply() {
        return new g.DOMMatrix();
      }
      translate() {
        return new g.DOMMatrix();
      }
      scale() {
        return new g.DOMMatrix();
      }
      inverse() {
        return new g.DOMMatrix();
      }
    };
  }
  if (typeof g.ImageData === "undefined") {
    g.ImageData = class ImageData {
      constructor() {
      }
    };
  }
  if (typeof g.Path2D === "undefined") {
    g.Path2D = class Path2D {
      constructor() {
      }
    };
  }
}
var PDF_MAGIC = Buffer.from([37, 80, 68, 70, 45]);
var ZIP_MAGIC = Buffer.from([80, 75, 3, 4]);
var ALLOWED_PDF_MIMES = /* @__PURE__ */ new Set(["application/pdf", "application/x-pdf", "application/octet-stream"]);
var ALLOWED_DOCX_MIMES = /* @__PURE__ */ new Set([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/octet-stream"
]);
var ALLOWED_IMAGE_EXTS = /* @__PURE__ */ new Set([".png", ".jpg", ".jpeg", ".webp"]);
var ALLOWED_IMAGE_MIMES = /* @__PURE__ */ new Set(["image/png", "image/jpeg", "image/webp"]);
var TEXT_EXTS = /* @__PURE__ */ new Set([".txt", ".md", ".eml", ".csv"]);
function stripEmlHeaders(raw) {
  const parts = raw.split(/\r?\n\r?\n/);
  if (parts.length < 2) return raw;
  const headerLines = parts[0].split(/\r?\n/);
  const subjectLine = headerLines.find((l) => /^subject:/i.test(l));
  const fromLine = headerLines.find((l) => /^from:/i.test(l));
  const body = parts.slice(1).join("\n\n").trim();
  const prefix = [subjectLine, fromLine].filter(Boolean).join("\n");
  return prefix ? `${prefix}

${body}` : body;
}
function normalizeAndFinalize(extracted, safeName, fileType, parserLabel) {
  const normalized = extracted.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (normalized.length < 5) {
    const err = new Error(
      fileType === "pdf" ? "No selectable text was found in this PDF (it may be a scanned image). Please paste the text or upload a screenshot image." : fileType === "image" ? "No readable text was detected in this image." : "No readable text was found inside this file."
    );
    err.status = 422;
    throw err;
  }
  const capped = normalized.slice(0, 3e4);
  const wordCount = capped.split(/\s+/).filter(Boolean).length;
  return {
    text: capped,
    fileName: safeName,
    fileType,
    parser: parserLabel,
    characterCount: capped.length,
    wordCount,
    isSimulated: false,
    note: `Extracted ${wordCount} words from ${safeName} (${parserLabel}). Review or edit before analyzing.`
  };
}
async function extractDocumentText(file) {
  const safeName = path.basename(file.originalname || "document").slice(0, 180);
  const ext = path.extname(safeName).toLowerCase();
  const mime = (file.mimetype || "").split(";")[0].trim().toLowerCase();
  const buffer = file.buffer;
  if (!buffer || buffer.length === 0) {
    const err2 = new Error("The uploaded file is empty.");
    err2.status = 400;
    throw err2;
  }
  if (ext === ".pdf") {
    if (!ALLOWED_PDF_MIMES.has(mime)) {
      const err2 = new Error("Invalid MIME type for a PDF document.");
      err2.status = 400;
      throw err2;
    }
    const headerSlice = buffer.subarray(0, Math.min(buffer.length, 1024));
    if (headerSlice.indexOf(PDF_MAGIC) === -1) {
      const err2 = new Error("This file does not have a valid PDF signature.");
      err2.status = 400;
      throw err2;
    }
    ensurePdfGlobals();
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return normalizeAndFinalize((result?.text || "").trim(), safeName, "pdf", "pdf-parse");
    } catch (parseErr) {
      if (parseErr?.status === 422) throw parseErr;
      console.error("PDF extraction failed:", parseErr instanceof Error ? parseErr.message : parseErr);
      const err2 = new Error(
        "Could not read text from this PDF. It may be password-protected or corrupted."
      );
      err2.status = 422;
      throw err2;
    } finally {
      await parser.destroy().catch(() => {
      });
    }
  }
  if (ext === ".docx") {
    if (!ALLOWED_DOCX_MIMES.has(mime)) {
      const err2 = new Error("Invalid MIME type for a DOCX document.");
      err2.status = 400;
      throw err2;
    }
    if (buffer.length < ZIP_MAGIC.length || !buffer.subarray(0, ZIP_MAGIC.length).equals(ZIP_MAGIC)) {
      const err2 = new Error("This file does not have a valid DOCX archive signature.");
      err2.status = 400;
      throw err2;
    }
    try {
      const result = await mammoth.extractRawText({ buffer });
      return normalizeAndFinalize((result?.value || "").trim(), safeName, "docx", "mammoth");
    } catch (parseErr) {
      if (parseErr?.status === 422) throw parseErr;
      const err2 = new Error(
        "Could not read text from this DOCX file. Make sure it is a standard Word (.docx) document."
      );
      err2.status = 422;
      throw err2;
    }
  }
  if (TEXT_EXTS.has(ext)) {
    const rawText = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const processed = ext === ".eml" ? stripEmlHeaders(rawText) : rawText;
    return normalizeAndFinalize(processed, safeName, "text", ext.slice(1).toUpperCase());
  }
  if (ALLOWED_IMAGE_EXTS.has(ext)) {
    return extractImageTextWithGemini(file);
  }
  const err = new Error(
    "Supported formats: .pdf, .docx, .txt, .md, .eml, .csv, and screenshots (.png, .jpg, .webp)."
  );
  err.status = 400;
  throw err;
}
async function extractImageTextWithGemini(file) {
  const safeName = path.basename(file.originalname || "screenshot.png").slice(0, 180);
  const ext = path.extname(safeName).toLowerCase();
  const mime = (file.mimetype || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_EXTS.has(ext) && !ALLOWED_IMAGE_MIMES.has(mime)) {
    const err = new Error("Only PNG, JPG, and WebP images are supported for OCR.");
    err.status = 400;
    throw err;
  }
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      "Image OCR needs Smart AI vision enabled on the server. Please paste the message text directly instead."
    );
    err.status = 503;
    err.code = "AI_OCR_UNAVAILABLE";
    throw err;
  }
  const resolvedMime = ALLOWED_IMAGE_MIMES.has(mime) ? mime : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : "image/png";
  const ai = new GoogleGenAI2({ apiKey });
  const interaction = await ai.interactions.create({
    model: getActiveGeminiModel(),
    input: [
      {
        type: "image",
        mime_type: resolvedMime,
        data: file.buffer.toString("base64")
      },
      {
        type: "text",
        text: "Transcribe all readable text verbatim from this screenshot, scanned document, or whiteboard note. Preserve line breaks and bullet points. Do not add commentary."
      }
    ],
    store: false
  });
  return normalizeAndFinalize(interaction.output_text || "", safeName, "image", "Smart AI OCR");
}

// server/groq.ts
var DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
var GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
function getActiveGroqModel() {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
}
function isGroqConfigured() {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}
var SYSTEM_PROMPT = `You are BriefReady, a disciplined project-requirements analyst that helps freelancers and small teams clarify raw client requests BEFORE work begins.

Core rule: NEVER silently turn an assumption into a confirmed requirement.

Return STRICT JSON matching this exact object shape:
{
  "inferredTitle": "Concise 3-6 word project title",
  "requirements": [
    {
      "status": "confirmed" | "unclear" | "conflicting" | "missing",
      "title": "Short plain-English label",
      "category": "Deliverable" | "Feature" | "Constraint" | "Date" | "Responsibility" | "Content" | "Technical" | "Definition of Done",
      "quote": "EXACT verbatim substring from request (empty string for missing)",
      "conflictQuote": "For conflicting ONLY: second EXACT verbatim substring contradicting quote (empty string otherwise)",
      "rationale": "Concise explanation",
      "briefField": "overview" | "objectives" | "audience" | "scope" | "features" | "contentOwner" | "timeline" | "constraints" | "definitionOfDone" | "none",
      "suggestedQuestion": "Short concrete client question (empty string for confirmed)",
      "priority": "high" | "medium" | "low"
    }
  ],
  "brief": {
    "overview": "Confirmed facts or exactly 'To be confirmed'",
    "objectives": "Confirmed facts or exactly 'To be confirmed'",
    "audience": "Confirmed facts or exactly 'To be confirmed'",
    "scope": "Confirmed facts or exactly 'To be confirmed'",
    "features": "Confirmed facts or exactly 'To be confirmed'",
    "contentOwner": "Confirmed facts or exactly 'To be confirmed'",
    "timeline": "Confirmed facts or exactly 'To be confirmed'",
    "constraints": "Confirmed facts or exactly 'To be confirmed'",
    "definitionOfDone": "Confirmed facts or exactly 'To be confirmed'"
  },
  "checklist": [
    { "text": "Concise deliverable item", "confirmed": true }
  ]
}

Rules:
- Every non-empty quote and conflictQuote MUST appear verbatim inside the client request.
- Detect internal contradictions carefully and mark them "conflicting" with both quote and conflictQuote.
- Flag vague adjectives ("modern", "fast", "simple", "ASAP", "affordable", etc.) as "unclear".
- Unresolved brief fields MUST be EXACTLY "To be confirmed".`;
async function callGroqJson({ systemPrompt, userPrompt }) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      "Free Groq API key is not configured yet. Add GROQ_API_KEY in .env or Settings > Secrets anytime, or run the Built-in Rule Engine right now with no key."
    );
    err.status = 503;
    err.code = "GROQ_KEY_MISSING";
    throw err;
  }
  const model = getActiveGroqModel();
  let response;
  try {
    response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.1
      }),
      signal: AbortSignal.timeout(4e4)
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    const wrapped = new Error(`Could not reach Groq API: ${msg}`);
    wrapped.status = 502;
    throw wrapped;
  }
  if (!response.ok) {
    let apiErrorMsg = `Groq API error (${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.error?.message) apiErrorMsg = errBody.error.message;
    } catch {
    }
    if (response.status === 401 || response.status === 403) {
      const wrapped2 = new Error(
        "Groq API key was rejected. Please verify GROQ_API_KEY in .env or Settings > Secrets."
      );
      wrapped2.status = response.status;
      throw wrapped2;
    }
    if (response.status === 429) {
      const wrapped2 = new Error(
        "Groq free-tier rate limit reached. Please wait a moment, or switch to the Built-in Rule Engine or Gemini AI."
      );
      wrapped2.status = 429;
      throw wrapped2;
    }
    const wrapped = new Error(`Groq analysis failed: ${apiErrorMsg}`);
    wrapped.status = response.status >= 400 && response.status < 600 ? response.status : 502;
    throw wrapped;
  }
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    const err = new Error("Groq returned an empty response. Please try again.");
    err.status = 502;
    throw err;
  }
  return parseJsonPayload(content, "Groq");
}
async function analyzeRequestWithGroq(input) {
  const { sourceText, templateId, userPrompt } = buildAnalysisPrompt(input);
  const model = getActiveGroqModel();
  const parsed = await callGroqJson({ systemPrompt: SYSTEM_PROMPT, userPrompt });
  return buildProjectFromAiPayload(parsed, input, sourceText, templateId, `groq:${model}`);
}

// server/ruleEngine.ts
import crypto2 from "node:crypto";

// server/ml/engine.ts
import fs from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";

// server/ml/classifier.ts
var STOP_WORDS = /* @__PURE__ */ new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "in",
  "on",
  "at",
  "of",
  "to",
  "for",
  "with",
  "by",
  "from",
  "as",
  "into",
  "that",
  "this",
  "these",
  "those",
  "it",
  "its",
  "and",
  "or",
  "if",
  "so",
  "we",
  "our",
  "us",
  "you",
  "your",
  "they",
  "their",
  "them",
  "me",
  "my",
  "do",
  "does",
  "did",
  "have",
  "has",
  "had",
  "am",
  "i",
  "he",
  "she"
]);
var NEGATION_RE = /\b(no|not|never|without|zero|none|nor|don't|dont|cannot|can't|won't|neither)\b/i;
var VAGUE_RE = /\b(modern|sleek|clean|minimal|simple|nice|cool|awesome|great|amazing|premium|eye-catching|user-friendly|intuitive|seamless|effortless|fast|quick|quickly|asap|affordable|cheap|reasonable|tight|maybe|perhaps|possibly|probably|roughly|around|some|stuff|things|etc|later|eventually|like|similar|scalable|future-proof|flexible|polished|fresh|bold)\b/i;
var CONTRAST_RE = /\b(but|however|yet|although|though|while|still|plus|also)\b/i;
var CURRENCY_RE = /([$€£₹]\s?\d[\d,.]*|\b\d[\d,.]*\s*(?:usd|eur|gbp|inr|dollars?|euros?|rupees?|k)\b|\b(?:usd|eur|gbp|inr)\s?\d[\d,.]*)/gi;
var DATE_RE = /\b(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s*\d{4})?|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*(?:\s+\d{4})?|tomorrow|today|friday|monday|tuesday|wednesday|thursday|saturday|sunday)\b/gi;
var DURATION_RE = /\b\d+\s*(?:hours?|days?|weeks?|months?|quarters?|years?)\b/gi;
var PAGE_COUNT_RE = /\b\d+\s*[- ]?pages?\b|\b\d+\s*(?:slides?|screens?|rounds?|skus?|posts?|concepts?)\b/gi;
var URL_RE = /https?:\/\/\S+/gi;
var EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
var MISSING_CUE_RE = /\b(missing|unspecified|undecided|not\s+(?:provided|stated|defined|specified|mentioned|attached|supplied|agreed|settled|confirmed)|haven't|has\s+not|have\s+not|omitted|to\s+be\s+confirmed|tbc|tbd|unclear\s+who|still\s+to\s+be|no\s+mention\s+of|no\s+brand\s+assets|no\s+launch\s+deadline|remains?\s+undecided)\b/i;
var DOMAIN_SIGNALS = [
  ["__dom_date__", /\b(deadline|launch|due|schedule|scheduled|milestone|kickoff|week|weeks|month|months|day|days|tomorrow|friday|monday|quarter|timeline|release|submit|submitted|before|window|delivery\s+date|date)\b/i],
  ["__dom_constraint__", /\b(budget|cost|costs|price|pricing|cap|capped|fixed|total|usd|inr|eur|gbp|dollars?|euros?|rupees?|gdpr|wcag|compliance|compliant|license|licenses|revision|revisions|rounds?|browser|browsers|width|shipping|tax|fee|fees|limit|maximum|warranty|policy|courier|regions?|cheap|affordable|tight|free)\b/i],
  ["__dom_resp__", /\b(owner|ownership|responsible|responsibility|provide|provides|supply|supplies|handles?|manage|manages|sign[\s-]?off|approve|approves|review|reviews|advisor|faculty|agency|developer|founder|client\s+will|our\s+team|marketing\s+team|account\s+ownership|maintenance|sla|post[\s-]?launch)\b/i],
  ["__dom_content__", /\b(copy|text|wording|photos?|photography|images?|skus?|descriptions?|testimonials?|headshots?|videos?|blog\s+posts?|migrate|translate|language|colors?|palette|typography|assets?|logo\s+files?|brand\s+book|brand\s+colors|placeholder|illustrations?)\b/i],
  ["__dom_tech__", /\b(react|typescript|tailwind|node|python|django|aws|s3|postgresql|postgres|database|sql|mongodb|firebase|api|rest|webhook|webhooks|stripe|razorpay|paypal|sso|oauth|authentication|auth|ssl|dns|hosting|domain|stack|backend|frontend|server|offline|sync|third[\s-]?party|analytics|tracking|gateway|currencies|migration|wordpress|cms|ios|android|flutter|native)\b/i],
  ["__dom_done__", /\b(accepted|acceptance|criteria|done\s+means|complete\s+when|handover|lighthouse|bugs?|unit\s+tests?|rubric|evaluation|grading|success\s+metric|metrics?|sign[\s-]?off\s+owner|convert|boost\s+sales|impress|audit|pass|verified|training\s+call|documentation|repo\s+transfer|feels\s+right|p1)\b/i],
  ["__dom_deliverable__", /\b(website|site|landing\s+page|page|pages|sitemap|prototype|figma|logo|wordmark|mark|brand\s+guidelines|pitch\s+deck|slides?|portal|store|storefront|app|source\s+files?|svg|png|pdf|brochure|redesign|template|templates|kit|deliver|build\s+a|create\s+a|design\s+a)\b/i],
  ["__dom_feature__", /\b(users?\s+can|login|sign\s+in|password|cart|checkout|promo|filter|filters|search|searchable|faq|contact\s+form|reminders?|notifications?|dashboard|dashboards|roles?|permissions?|upload|uploads|export|csv|editing|profiles?|order\s+history|wishlist|recommendations?|chatbot|accordion|booking|appointments?|mode|caching)\b/i],
  ["__dom_conflict_scope__", /\b(static|one[\s-]?page|no\s+backend|no\s+database|read[\s-]?only|offline[\s-]?only|anonymous|no\s+login|no\s+redesign|zero\s+budget|free\s+tools|zero\s+content|no\s+changes|do\s+not\s+collect|do\s+not\s+use|without\s+login)\b/i],
  ["__dom_conflict_opp__", /\b(accounts?|checkout|e[\s-]?commerce|order\s+history|profiles?|real[\s-]?time|live\s+sync|inline\s+editing|admin\s+panels?|role[\s-]?based|stripe|salesforce|twilio|google\s+maps|custom\s+payment|member\s+portal|lms|transformed|flexible|approved\s+copy|phone\s+verification|shipping\s+addresses|next\s+month|next\s+quarter|full\s+automated)\b/i]
];
function tokenizeForMl(rawText, profile = "category") {
  const original = rawText || "";
  const normalized = original.toLowerCase().replace(URL_RE, " __url__ ").replace(EMAIL_RE, " __email__ ").replace(CURRENCY_RE, " __currency__ ").replace(DATE_RE, " __date__ ").replace(DURATION_RE, " __duration__ ").replace(PAGE_COUNT_RE, " __count_unit__ ").replace(/\b\d+(?:\.\d+)?%?\b/g, " __num__ ").replace(/[^a-z0-9_\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  const rawWords = normalized.split(" ").filter((w) => w.length >= 2);
  const unigrams = rawWords.filter((w) => !STOP_WORDS.has(w) || w === "no" || w === "not" || w === "but" || w === "yet");
  const features = [...unigrams];
  for (let i = 0; i < rawWords.length - 1; i++) {
    const a = rawWords[i];
    const b = rawWords[i + 1];
    if (STOP_WORDS.has(a) && STOP_WORDS.has(b)) continue;
    features.push(`${a}_${b}`);
  }
  if (profile === "status") {
    const hasNeg = NEGATION_RE.test(original);
    const hasContrast = CONTRAST_RE.test(original);
    if (hasNeg) features.push("__sig_negation__");
    if (VAGUE_RE.test(original)) features.push("__sig_vague__");
    if (hasContrast) features.push("__sig_contrast__");
    if (hasNeg && hasContrast) features.push("__sig_conflict_pair__");
    if (MISSING_CUE_RE.test(original)) features.push("__sig_missing_cue__");
    if (/\?$/.test(original.trim())) features.push("__sig_question__");
    const hasScopeLimit = DOMAIN_SIGNALS[8][1].test(original);
    const hasScopeHeavy = DOMAIN_SIGNALS[9][1].test(original);
    if (hasScopeLimit && hasScopeHeavy) {
      features.push("__sig_scope_clash__");
      features.push("__sig_scope_clash__");
    }
  } else if (profile === "category") {
    for (let i = 0; i < 8; i++) {
      const [token, re] = DOMAIN_SIGNALS[i];
      if (re.test(original)) features.push(token);
    }
  }
  return features;
}
function createSeededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = state * 1664525 + 1013904223 >>> 0;
    return state / 4294967296;
  };
}
function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function fitVectorizer(docs, profile = "category") {
  const df = /* @__PURE__ */ new Map();
  const docCount = docs.length;
  for (const text of docs) {
    const unique = new Set(tokenizeForMl(text, profile));
    for (const tok of unique) {
      df.set(tok, (df.get(tok) || 0) + 1);
    }
  }
  const vocab = {};
  const idf = [];
  let idx = 0;
  for (const [term, count] of df.entries()) {
    if (idx >= 5e3) break;
    vocab[term] = idx;
    idf.push(Math.log((1 + docCount) / (1 + count)) + 1);
    idx += 1;
  }
  return { vocab, idf, docCount, profile };
}
function vectorizeSparse(text, vec) {
  const tokens = tokenizeForMl(text, vec.profile || "category");
  if (tokens.length === 0) return [];
  const counts = /* @__PURE__ */ new Map();
  for (const tok of tokens) {
    const id = vec.vocab[tok];
    if (id === void 0) continue;
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  if (counts.size === 0) return [];
  const entries = [];
  let sqSum = 0;
  for (const [id, tf] of counts.entries()) {
    const val = (1 + Math.log(tf)) * vec.idf[id];
    entries.push([id, val]);
    sqSum += val * val;
  }
  const norm = Math.sqrt(sqSum) || 1;
  for (let i = 0; i < entries.length; i++) {
    entries[i][1] /= norm;
  }
  return entries;
}
function softmax(logits) {
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > maxVal) maxVal = logits[i];
  }
  const exps = new Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i] - maxVal);
    exps[i] = e;
    sum += e;
  }
  const inv = sum > 0 ? 1 / sum : 1 / logits.length;
  for (let i = 0; i < logits.length; i++) {
    exps[i] *= inv;
  }
  return exps;
}
function fitSoftmaxWeights(samples, numClasses, vocabSize, epochs, learningRate, l2, seed) {
  const weights = Array.from({ length: numClasses }, () => new Array(vocabSize).fill(0));
  const biases = new Array(numClasses).fill(0);
  const rng = createSeededRng(seed);
  const indices = samples.map((_, i) => i);
  const lossCurve = [];
  for (let epoch = 1; epoch <= epochs; epoch++) {
    shuffleInPlace(indices, rng);
    const lr = learningRate * (1 - 0.55 * ((epoch - 1) / Math.max(1, epochs)));
    let totalLoss = 0;
    for (const sampleIdx of indices) {
      const { sparse, labelIdx } = samples[sampleIdx];
      const logits = new Array(numClasses);
      for (let c = 0; c < numClasses; c++) {
        let dot = biases[c];
        const wRow = weights[c];
        for (let k = 0; k < sparse.length; k++) {
          dot += wRow[sparse[k][0]] * sparse[k][1];
        }
        logits[c] = dot;
      }
      const probs = softmax(logits);
      const pTrue = Math.max(1e-9, probs[labelIdx]);
      totalLoss += -Math.log(pTrue);
      for (let c = 0; c < numClasses; c++) {
        const grad = probs[c] - (c === labelIdx ? 1 : 0);
        biases[c] -= lr * grad * 0.5;
        const wRow = weights[c];
        for (let k = 0; k < sparse.length; k++) {
          const [featIdx, featVal] = sparse[k];
          wRow[featIdx] -= lr * (grad * featVal + l2 * wRow[featIdx]);
        }
      }
    }
    const avgLoss = samples.length > 0 ? totalLoss / samples.length : 0;
    if (epoch === 1 || epoch === epochs || epoch % Math.max(1, Math.floor(epochs / 12)) === 0) {
      lossCurve.push({ epoch, loss: Number(avgLoss.toFixed(4)) });
    }
  }
  return { weights, biases, lossCurve };
}
function predictFromWeights(sparse, weights, biases) {
  const numClasses = biases.length;
  const logits = new Array(numClasses);
  for (let c = 0; c < numClasses; c++) {
    let dot = biases[c];
    const wRow = weights[c];
    for (let k = 0; k < sparse.length; k++) {
      dot += wRow[sparse[k][0]] * sparse[k][1];
    }
    logits[c] = dot;
  }
  return softmax(logits);
}
function stratifiedSplit(items, testRatio, seed) {
  const rng = createSeededRng(seed);
  const byLabel = /* @__PURE__ */ new Map();
  for (const item of items) {
    const arr = byLabel.get(item.label) || [];
    arr.push(item);
    byLabel.set(item.label, arr);
  }
  const train = [];
  const test = [];
  for (const group of byLabel.values()) {
    shuffleInPlace(group, rng);
    const nTest = group.length >= 5 ? Math.max(1, Math.round(group.length * testRatio)) : Math.min(1, group.length - 1);
    for (let i = 0; i < group.length; i++) {
      if (i < nTest) test.push(group[i]);
      else train.push(group[i]);
    }
  }
  return { train, test };
}
function computeEvaluationMetrics(classes, yTrue, yPred, totalSamples, trainSplitSize) {
  const k = classes.length;
  const confusionMatrix = Array.from({ length: k }, () => new Array(k).fill(0));
  let correct = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const t = yTrue[i];
    const p = yPred[i];
    confusionMatrix[t][p] += 1;
    if (t === p) correct += 1;
  }
  const perClass = [];
  let f1Sum = 0;
  let activeClasses = 0;
  for (let c = 0; c < k; c++) {
    const tp = confusionMatrix[c][c];
    let fp = 0;
    let fn = 0;
    let support = 0;
    for (let r = 0; r < k; r++) {
      support += confusionMatrix[c][r];
      if (r !== c) {
        fp += confusionMatrix[r][c];
        fn += confusionMatrix[c][r];
      }
    }
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? 2 * precision * recall / (precision + recall) : 0;
    if (support > 0) {
      f1Sum += f1;
      activeClasses += 1;
    }
    perClass.push({
      label: classes[c],
      precision: Number(precision.toFixed(3)),
      recall: Number(recall.toFixed(3)),
      f1: Number(f1.toFixed(3)),
      support
    });
  }
  const accuracy = yTrue.length > 0 ? correct / yTrue.length : 0;
  const macroF1 = activeClasses > 0 ? f1Sum / activeClasses : 0;
  return {
    accuracy: Number(accuracy.toFixed(4)),
    macroF1: Number(macroF1.toFixed(4)),
    totalSamples,
    trainSplitSize,
    testSplitSize: yTrue.length,
    perClass,
    confusionMatrix,
    labels: classes
  };
}
var PRETTY_SIGNALS = {
  __currency__: "currency amount",
  __date__: "date reference",
  __duration__: "duration",
  __count_unit__: "numbered deliverable",
  __num__: "numeric target",
  __url__: "URL",
  __email__: "email",
  __sig_negation__: "negation cue",
  __sig_vague__: "vague wording",
  __sig_contrast__: "contrast clause",
  __sig_conflict_pair__: "negation + contrast",
  __sig_missing_cue__: "missing-decision cue",
  __sig_question__: "question mark"
};
function extractTopFeatures(classes, vocab, weights, topN = 6) {
  const indexToTerm = [];
  for (const [term, id] of Object.entries(vocab)) {
    indexToTerm[id] = term;
  }
  const out = {};
  for (let c = 0; c < classes.length; c++) {
    const scored = [];
    const row = weights[c];
    for (let i = 0; i < row.length; i++) {
      if (row[i] <= 0.05) continue;
      const raw = indexToTerm[i];
      if (!raw) continue;
      const display = PRETTY_SIGNALS[raw] || raw.replace(/_/g, " ");
      scored.push({ term: display, weight: Number(row[i].toFixed(3)) });
    }
    scored.sort((a, b) => b.weight - a.weight);
    out[classes[c]] = scored.slice(0, topN);
  }
  return out;
}
function trainSoftmaxModel(name, classes, examples, options = {}, seed = 42, featureProfile = "category") {
  const epochs = Math.min(120, Math.max(10, Math.round(options.epochs ?? 45)));
  const learningRate = Math.min(2.5, Math.max(0.05, Number(options.learningRate ?? 0.9)));
  const l2 = Math.min(0.05, Math.max(1e-5, Number(options.l2 ?? 8e-4)));
  const classToIdx = new Map(classes.map((c, i) => [c, i]));
  const filtered = examples.filter((e) => e.text.trim().length > 0 && classToIdx.has(e.label));
  const { train, test } = stratifiedSplit(filtered, 0.22, seed);
  const evalVec = fitVectorizer(train.map((s) => s.text), featureProfile);
  const evalTrainSamples = train.map((s) => ({
    sparse: vectorizeSparse(s.text, evalVec),
    labelIdx: classToIdx.get(s.label)
  }));
  const evalFit = fitSoftmaxWeights(
    evalTrainSamples,
    classes.length,
    evalVec.idf.length,
    epochs,
    learningRate,
    l2,
    seed
  );
  const yTrue = [];
  const yPred = [];
  for (const sample of test) {
    const sparse = vectorizeSparse(sample.text, evalVec);
    const probs = predictFromWeights(sparse, evalFit.weights, evalFit.biases);
    let bestIdx = 0;
    for (let c = 1; c < probs.length; c++) {
      if (probs[c] > probs[bestIdx]) bestIdx = c;
    }
    yTrue.push(classToIdx.get(sample.label));
    yPred.push(bestIdx);
  }
  const metrics = computeEvaluationMetrics(classes, yTrue, yPred, filtered.length, train.length);
  const fullVec = fitVectorizer(filtered.map((s) => s.text), featureProfile);
  const fullSamples = filtered.map((s) => ({
    sparse: vectorizeSparse(s.text, fullVec),
    labelIdx: classToIdx.get(s.label)
  }));
  const fullFit = fitSoftmaxWeights(
    fullSamples,
    classes.length,
    fullVec.idf.length,
    epochs,
    learningRate,
    l2,
    seed + 7
  );
  return {
    name,
    featureProfile,
    classes,
    vectorizer: fullVec,
    weights: fullFit.weights,
    biases: fullFit.biases,
    hyperparams: { epochs, learningRate, l2 },
    metrics,
    lossCurve: fullFit.lossCurve,
    topFeatures: extractTopFeatures(classes, fullVec.vocab, fullFit.weights)
  };
}
function predictSoftmaxModel(model, text) {
  const sparse = vectorizeSparse(text, model.vectorizer);
  const probs = predictFromWeights(sparse, model.weights, model.biases);
  let bestIdx = 0;
  const probabilities = {};
  for (let c = 0; c < model.classes.length; c++) {
    const p = Number(probs[c].toFixed(4));
    probabilities[model.classes[c]] = p;
    if (probs[c] > probs[bestIdx]) bestIdx = c;
  }
  const indexToTerm = [];
  for (const [term, id] of Object.entries(model.vectorizer.vocab)) {
    indexToTerm[id] = term;
  }
  const bestRow = model.weights[bestIdx];
  const contribs = [];
  for (let k = 0; k < sparse.length; k++) {
    const [featIdx, featVal] = sparse[k];
    const contrib = bestRow[featIdx] * featVal;
    if (contrib > 0.04) {
      const raw = indexToTerm[featIdx];
      if (raw) {
        contribs.push({
          term: PRETTY_SIGNALS[raw] || raw.replace(/_/g, " "),
          weight: Number(contrib.toFixed(3))
        });
      }
    }
  }
  contribs.sort((a, b) => b.weight - a.weight);
  return {
    label: model.classes[bestIdx],
    confidence: Number(probs[bestIdx].toFixed(4)),
    probabilities,
    topSignals: contribs.slice(0, 5)
  };
}
function buildTfIdfSimilarityMatrix(queries, documents) {
  const allDocs = [...queries, ...documents];
  if (allDocs.length === 0) return [];
  const vec = fitVectorizer(allDocs);
  const qVecs = queries.map((q) => new Map(vectorizeSparse(q, vec)));
  const dVecs = documents.map((d) => new Map(vectorizeSparse(d, vec)));
  return qVecs.map(
    (qv) => dVecs.map((dv) => {
      if (qv.size === 0 || dv.size === 0) return 0;
      let dot = 0;
      for (const [id, val] of qv.entries()) {
        const other = dv.get(id);
        if (other !== void 0) dot += val * other;
      }
      return Number(dot.toFixed(4));
    })
  );
}

// server/ml/trainingData.ts
var STATUS_LABELS = ["confirmed", "unclear", "conflicting", "missing"];
var CATEGORY_LABELS = [
  "Deliverable",
  "Feature",
  "Constraint",
  "Date",
  "Responsibility",
  "Content",
  "Technical",
  "Definition of Done"
];
var TEMPLATE_LABELS = [
  "general",
  "web_app",
  "ecommerce",
  "mobile_app",
  "capstone",
  "branding"
];
var SEED_REQUIREMENT_EXAMPLES = [
  // ---- CONFIRMED: Deliverable ----
  { text: "Build a 5-page marketing website including Home, About, Services, Pricing, and Contact.", status: "confirmed", category: "Deliverable" },
  { text: "Deliver a clickable Figma prototype covering onboarding and checkout screens.", status: "confirmed", category: "Deliverable" },
  { text: "Design a primary logo, monochrome mark, and brand guidelines PDF.", status: "confirmed", category: "Deliverable" },
  { text: "Create a responsive landing page for the upcoming webinar registration.", status: "confirmed", category: "Deliverable" },
  { text: "Provide source files in SVG, PNG, and Adobe Illustrator formats.", status: "confirmed", category: "Deliverable" },
  { text: "Deliver an iOS and Android mobile app ready for TestFlight and Play Console.", status: "confirmed", category: "Deliverable" },
  { text: "Build an online clothing store with product catalog and order confirmation emails.", status: "confirmed", category: "Deliverable" },
  { text: "Prepare a 12-slide investor pitch deck exported to PDF and PowerPoint.", status: "confirmed", category: "Deliverable" },
  { text: "Deliver a faculty reporting portal showing weekly capstone team status.", status: "confirmed", category: "Deliverable" },
  { text: "Set up a blog section with 3 initial article templates published in Markdown.", status: "confirmed", category: "Deliverable" },
  // ---- CONFIRMED: Feature ----
  { text: "Users can sign in with email and password and reset their password via email.", status: "confirmed", category: "Feature" },
  { text: "Include a shopping cart with promo code support and tax calculation.", status: "confirmed", category: "Feature" },
  { text: "Add a searchable FAQ accordion and contact form sending alerts to sales.", status: "confirmed", category: "Feature" },
  { text: "Support Stripe checkout with credit cards and Apple Pay.", status: "confirmed", category: "Feature" },
  { text: "Customers should filter products by size, color, and price range.", status: "confirmed", category: "Feature" },
  { text: "Send automated booking confirmation reminders 24 hours before appointments.", status: "confirmed", category: "Feature" },
  { text: "Provide role-based dashboards for admins, managers, and regular members.", status: "confirmed", category: "Feature" },
  { text: "Allow students to upload weekly progress PDFs with timestamped submission logs.", status: "confirmed", category: "Feature" },
  { text: "Enable offline caching so field technicians can edit tickets without internet.", status: "confirmed", category: "Feature" },
  { text: "Include CSV and PDF export buttons on the monthly analytics report page.", status: "confirmed", category: "Feature" },
  // ---- CONFIRMED: Constraint ----
  { text: "Total fixed budget for this phase is $4,500 USD.", status: "confirmed", category: "Constraint" },
  { text: "Budget is capped at INR 80,000 including tax.", status: "confirmed", category: "Constraint" },
  { text: "The app must comply with GDPR consent rules and WCAG 2.1 AA contrast.", status: "confirmed", category: "Constraint" },
  { text: "Maximum two rounds of visual revisions are included in this scope.", status: "confirmed", category: "Constraint" },
  { text: "Only use royalty-free assets and open-source packages with MIT licenses.", status: "confirmed", category: "Constraint" },
  { text: "Support desktop Chrome, Safari, and mobile browsers down to 360px width.", status: "confirmed", category: "Constraint" },
  { text: "Payment cap is \u20AC3,000 for design and frontend implementation combined.", status: "confirmed", category: "Constraint" },
  { text: "Keep hosting costs under $25 per month during the initial beta.", status: "confirmed", category: "Constraint" },
  // ---- CONFIRMED: Date ----
  { text: "Final launch date is March 15, 2027.", status: "confirmed", category: "Date" },
  { text: "First wireframe review is scheduled for 12 January 2027.", status: "confirmed", category: "Date" },
  { text: "Complete development and QA within 6 weeks from kickoff.", status: "confirmed", category: "Date" },
  { text: "The capstone report must be submitted before 30 April 2027.", status: "confirmed", category: "Date" },
  { text: "Beta deployment goes live on June 10, 2027 ahead of the trade show.", status: "confirmed", category: "Date" },
  { text: "Kickoff meeting is on Monday and milestone one is due in 14 days.", status: "confirmed", category: "Date" },
  { text: "Target delivery window is 4 weeks after final copy sign-off.", status: "confirmed", category: "Date" },
  { text: "Hard deadline is October 1, 2027 for public release.", status: "confirmed", category: "Date" },
  // ---- CONFIRMED: Responsibility ----
  { text: "Our marketing team will provide all final copy and product photography.", status: "confirmed", category: "Responsibility" },
  { text: "The client will purchase the domain name and manage DNS records.", status: "confirmed", category: "Responsibility" },
  { text: "Your agency is responsible for UI design, development, and deployment.", status: "confirmed", category: "Responsibility" },
  { text: "Our faculty advisor will review and approve each milestone report.", status: "confirmed", category: "Responsibility" },
  { text: "The founder will sign off on wireframes within two business days.", status: "confirmed", category: "Responsibility" },
  { text: "Client engineering team handles backend database backups and monitoring.", status: "confirmed", category: "Responsibility" },
  // ---- CONFIRMED: Content ----
  { text: "We already have 40 product SKUs, descriptions, and high-res photos ready.", status: "confirmed", category: "Content" },
  { text: "Existing brand colors are #0F5C4D and #F5F7F4 with Inter typography.", status: "confirmed", category: "Content" },
  { text: "Client will supply testimonial quotes and founder headshots before week two.", status: "confirmed", category: "Content" },
  { text: "Translate all visible interface copy into English and Spanish.", status: "confirmed", category: "Content" },
  { text: "Migrate the 25 existing blog posts from WordPress without losing slugs.", status: "confirmed", category: "Content" },
  { text: "Product videos are hosted on Vimeo and ready to embed.", status: "confirmed", category: "Content" },
  // ---- CONFIRMED: Technical ----
  { text: "Build the frontend in React with TypeScript and Tailwind CSS.", status: "confirmed", category: "Technical" },
  { text: "Deploy the backend API on AWS with PostgreSQL and daily snapshots.", status: "confirmed", category: "Technical" },
  { text: "Integrate Razorpay webhooks for payment verification and refunds.", status: "confirmed", category: "Technical" },
  { text: "Use Firebase Authentication with Google sign-in and email verification.", status: "confirmed", category: "Technical" },
  { text: "Store uploaded PDF documents in S3 with signed temporary URLs.", status: "confirmed", category: "Technical" },
  { text: "Connect the contact form to HubSpot CRM via REST API.", status: "confirmed", category: "Technical" },
  // ---- CONFIRMED: Definition of Done ----
  { text: "Project is accepted once Lighthouse performance exceeds 90 and zero P1 bugs remain.", status: "confirmed", category: "Definition of Done" },
  { text: "Done means deployed to production, SSL active, and test checkout verified.", status: "confirmed", category: "Definition of Done" },
  { text: "Acceptance requires passing unit tests and written approval from the director.", status: "confirmed", category: "Definition of Done" },
  { text: "Handover is complete after documentation, repo transfer, and a 1-hour training call.", status: "confirmed", category: "Definition of Done" },
  { text: "Sign-off happens after all 5 pages match Figma across mobile and desktop.", status: "confirmed", category: "Definition of Done" },
  { text: "Complete when faculty rubric checklist achieves full pass on staging.", status: "confirmed", category: "Definition of Done" },
  // ---- UNCLEAR: Vague, subjective, unmeasurable wording ----
  { text: "Make the design look really modern, sleek, and premium.", status: "unclear", category: "Deliverable" },
  { text: "We want something clean, minimal, and eye-catching like Apple.", status: "unclear", category: "Deliverable" },
  { text: "Keep the interface super simple and user-friendly for everyone.", status: "unclear", category: "Feature" },
  { text: "Add a few smart dashboard features if possible later on.", status: "unclear", category: "Feature" },
  { text: "Maybe include some AI recommendations or chatbot stuff.", status: "unclear", category: "Feature" },
  { text: "The checkout flow should feel effortless, seamless, and intuitive.", status: "unclear", category: "Feature" },
  { text: "We need this launched ASAP and as fast as possible.", status: "unclear", category: "Date" },
  { text: "Probably launch sometime next month if everything goes smoothly.", status: "unclear", category: "Date" },
  { text: "Let us try to wrap it up quickly when your schedule allows.", status: "unclear", category: "Date" },
  { text: "Budget is tight and needs to stay very affordable and reasonable.", status: "unclear", category: "Constraint" },
  { text: "Keep costs minimal\u2014ideally cheap or whatever makes sense.", status: "unclear", category: "Constraint" },
  { text: "It should be highly scalable, fast, and future-proof.", status: "unclear", category: "Technical" },
  { text: "Use whatever modern tech stack works best and performs really well.", status: "unclear", category: "Technical" },
  { text: "We will figure out the images and wording roughly next week.", status: "unclear", category: "Content" },
  { text: "Someone on our side might send a few photos when ready.", status: "unclear", category: "Responsibility" },
  { text: "Make the brand feel fresh, bold, trustworthy, and memorable.", status: "unclear", category: "Deliverable" },
  { text: "Just make it look awesome and ready to impress investors.", status: "unclear", category: "Definition of Done" },
  { text: "Performance should be lightning fast with smooth animations everywhere.", status: "unclear", category: "Technical" },
  { text: "We can review it casually and approve once it feels right.", status: "unclear", category: "Definition of Done" },
  { text: "A bunch of useful pages for our services and extra info.", status: "unclear", category: "Deliverable" },
  { text: "Handle notifications, analytics, etc. as needed.", status: "unclear", category: "Feature" },
  { text: "Roughly around a few thousand depending on how much work it is.", status: "unclear", category: "Constraint" },
  { text: "Maybe the team can handle updates or maybe you can manage it.", status: "unclear", category: "Responsibility" },
  { text: "Copy can be placeholder for now and we will polish it later.", status: "unclear", category: "Content" },
  { text: "Kind of similar to Airbnb but simpler and faster.", status: "unclear", category: "Deliverable" },
  { text: "Needs to convert really well and boost sales quickly.", status: "unclear", category: "Definition of Done" },
  { text: "Make sure the mobile experience is really nice and polished.", status: "unclear", category: "Feature" },
  { text: "Possibly add multi-language support if it is not too much trouble.", status: "unclear", category: "Feature" },
  // ---- CONFLICTING: Contradictions, opposing goals, impossible combos ----
  { text: "Build a simple one-page static site with no backend, plus user accounts and custom checkout.", status: "conflicting", category: "Deliverable" },
  { text: "Zero budget and free tools only, but integrate paid enterprise Salesforce and Stripe billing.", status: "conflicting", category: "Constraint" },
  { text: "Launch the full marketplace platform by tomorrow with custom payment webhooks from scratch.", status: "conflicting", category: "Date" },
  { text: "No database needed, yet users must save their order history and edit profiles.", status: "conflicting", category: "Technical" },
  { text: "We want a minimal brochure site with just two sections, plus a blog, LMS, and member portal.", status: "conflicting", category: "Deliverable" },
  { text: "Completely offline-only app that also syncs live real-time inventory every second.", status: "conflicting", category: "Technical" },
  { text: "Deadline is Friday this week, however stakeholder review will not happen until next month.", status: "conflicting", category: "Date" },
  { text: "We will supply zero content, yet all pages must be live with final approved copy at launch.", status: "conflicting", category: "Content" },
  { text: "Strict fixed scope with no changes, but leave features completely flexible during development.", status: "conflicting", category: "Constraint" },
  { text: "Do not collect any personal user data, but require phone verification and shipping addresses.", status: "conflicting", category: "Constraint" },
  { text: "Must be strictly read-only dashboard while also supporting inline editing and approvals.", status: "conflicting", category: "Feature" },
  { text: "Keep it entirely anonymous without login, yet show personalized role-based admin panels.", status: "conflicting", category: "Feature" },
  { text: "Budget is $500 total, but we need native iOS, Android, web dashboard, and AI recommendations.", status: "conflicting", category: "Constraint" },
  { text: "Do not use any third-party APIs, yet connect Google Maps, Stripe payments, and Twilio SMS.", status: "conflicting", category: "Technical" },
  { text: "Client owns all content decisions, however developer must write and approve legal terms alone.", status: "conflicting", category: "Responsibility" },
  { text: "Ship in 24 hours with zero bugs, full automated test coverage, and WCAG AAA audit.", status: "conflicting", category: "Definition of Done" },
  { text: "Start immediately today, but wait to sign off on the brand palette until next quarter.", status: "conflicting", category: "Date" },
  { text: "No redesign to existing layout allowed, yet make it look completely transformed and modern.", status: "conflicting", category: "Deliverable" },
  // ---- MISSING: Absent or explicitly unsettled project decisions ----
  { text: "No launch deadline or target delivery date has been agreed yet.", status: "missing", category: "Date" },
  { text: "Budget range is still to be confirmed internally by finance.", status: "missing", category: "Constraint" },
  { text: "Exact number of pages and final sitemap have not been provided.", status: "missing", category: "Deliverable" },
  { text: "Unclear who will write final website copy and supply photography.", status: "missing", category: "Content" },
  { text: "Hosting provider, domain ownership, and SSL renewal responsibility are unspecified.", status: "missing", category: "Responsibility" },
  { text: "Payment gateway and supported currencies are not defined yet.", status: "missing", category: "Technical" },
  { text: "Acceptance criteria and final sign-off owner are not stated in the request.", status: "missing", category: "Definition of Done" },
  { text: "Shipping regions, courier integrations, and return policy are missing.", status: "missing", category: "Constraint" },
  { text: "Missing decision on whether existing customer accounts need to be migrated.", status: "missing", category: "Technical" },
  { text: "Target user roles and permission matrix have not been specified.", status: "missing", category: "Feature" },
  { text: "No mention of post-launch maintenance, bug-fix warranty, or SLA.", status: "missing", category: "Responsibility" },
  { text: "Evaluation rubric and faculty formatting template are not attached.", status: "missing", category: "Definition of Done" },
  { text: "App Store and Google Play developer account ownership is not mentioned.", status: "missing", category: "Responsibility" },
  { text: "No brand assets, logo files, or color palette have been supplied.", status: "missing", category: "Content" },
  { text: "Required authentication method and SSO provider remain undecided.", status: "missing", category: "Technical" },
  { text: "Number of design revision rounds and feedback turnaround SLA are omitted.", status: "missing", category: "Constraint" },
  { text: "Analytics tracking events and privacy compliance requirements are unspecified.", status: "missing", category: "Technical" },
  { text: "Target audience demographics and primary success metric are missing.", status: "missing", category: "Definition of Done" },
  { text: "Who owns the cloud server account and pays monthly hosting bills is not settled.", status: "missing", category: "Responsibility" },
  { text: "Final video assets, icons, and product photography have not been supplied.", status: "missing", category: "Content" },
  { text: "Staging URL, CI/CD pipeline, and backup schedule are unspecified.", status: "missing", category: "Technical" },
  { text: "Browser support matrix and mobile screen-size targets are not listed.", status: "missing", category: "Constraint" },
  { text: "Interim milestone dates and review checkpoints are missing from the brief.", status: "missing", category: "Date" },
  { text: "Design approver before engineering starts is not specified.", status: "missing", category: "Responsibility" },
  { text: "Launch-ready sign-off criteria and final acceptance remain undefined.", status: "missing", category: "Definition of Done" },
  { text: "Final logo SVG, font files, and approved hex palette have not been shared.", status: "missing", category: "Content" },
  { text: "Exact pages and header navigation links are still undecided.", status: "missing", category: "Deliverable" },
  { text: "Guest checkout versus mandatory customer accounts is not decided yet.", status: "missing", category: "Feature" }
];
var SEED_TEMPLATE_EXAMPLES = [
  // general
  { text: "We need a clean business website for our local consulting firm with about, services, and contact form.", templateId: "general" },
  { text: "Build a simple marketing brochure site for our architecture studio.", templateId: "general" },
  { text: "Redesign our dental clinic website with appointment request form and doctor bios.", templateId: "general" },
  { text: "Need a portfolio website to showcase photography projects and client testimonials.", templateId: "general" },
  { text: "Create a restaurant website featuring our menu, opening hours, and location map.", templateId: "general" },
  { text: "Company landing page to explain our logistics service and collect quote inquiries.", templateId: "general" },
  { text: "Event registration landing page with speaker schedule and FAQ section.", templateId: "general" },
  { text: "Nonprofit website to share our mission, team directory, and contact information.", templateId: "general" },
  { text: "Small law firm site with practice areas and consultation booking form.", templateId: "general" },
  { text: "Agency website refresh focusing on case studies and lead generation.", templateId: "general" },
  // web_app
  { text: "Build a SaaS web application with user authentication, team workspaces, and role-based dashboards.", templateId: "web_app" },
  { text: "Internal admin portal for managing client tickets, SLA timers, and CSV reports.", templateId: "web_app" },
  { text: "CRM web app with pipeline board, customer notes, REST API integration, and webhooks.", templateId: "web_app" },
  { text: "Analytics dashboard with PostgreSQL backend, charts, filters, and scheduled PDF reports.", templateId: "web_app" },
  { text: "Multi-tenant B2B web platform with SSO login, billing subscriptions, and audit logs.", templateId: "web_app" },
  { text: "HR leave tracking web app with manager approvals and Slack notifications.", templateId: "web_app" },
  { text: "Real-time project management web app with Kanban tasks, comments, and permissions.", templateId: "web_app" },
  { text: "Learning management system web app for instructors, quizzes, and student progress.", templateId: "web_app" },
  { text: "Browser-based invoice generator SaaS with workspace accounts and API access.", templateId: "web_app" },
  { text: "Inventory operations dashboard built in React with Node backend and role permissions.", templateId: "web_app" },
  // ecommerce
  { text: "Online clothing store with product catalog, size variants, shopping cart, and Stripe checkout.", templateId: "ecommerce" },
  { text: "E-commerce storefront selling handmade ceramics with shipping rates and coupon codes.", templateId: "ecommerce" },
  { text: "Shopify store migration with 150 SKUs, collections, Razorpay payment gateway, and order tracking.", templateId: "ecommerce" },
  { text: "Direct-to-consumer supplement shop with subscription checkout, taxes, and return policy.", templateId: "ecommerce" },
  { text: "Online electronics store featuring wishlist, product reviews, inventory sync, and COD.", templateId: "ecommerce" },
  { text: "Jewelry e-commerce site with high-res product zoom, cart, invoices, and courier integration.", templateId: "ecommerce" },
  { text: "Digital goods marketplace where buyers purchase and download templates via PayPal.", templateId: "ecommerce" },
  { text: "Bakery online ordering storefront with flat-rate local delivery and checkout flow.", templateId: "ecommerce" },
  { text: "Furniture store website with filtering by category, cart, promo codes, and shipping quotes.", templateId: "ecommerce" },
  { text: "Sell sneakers online with stock alerts, size chart, payment gateway, and refund handling.", templateId: "ecommerce" },
  // mobile_app
  { text: "Cross-platform iOS and Android mobile app MVP with push notifications and offline mode.", templateId: "mobile_app" },
  { text: "Fitness tracking app for React Native / Flutter published to App Store and Google Play.", templateId: "mobile_app" },
  { text: "Delivery driver mobile app with GPS tracking, camera proof of delivery, and TestFlight build.", templateId: "mobile_app" },
  { text: "Habit tracker iPhone and Android app with daily reminders and biometric login.", templateId: "mobile_app" },
  { text: "Restaurant ordering mobile app with push alerts, mobile wallet checkout, and QR scan.", templateId: "mobile_app" },
  { text: "Field inspection tablet and phone app working offline with automatic background sync.", templateId: "mobile_app" },
  { text: "Social community mobile app with feed, DMs, photo uploads, and Play Console release.", templateId: "mobile_app" },
  { text: "Meditation audio app for iOS and Android with offline downloads and subscriptions.", templateId: "mobile_app" },
  { text: "Event companion mobile app with schedule bookmarks, push notifications, and venue map.", templateId: "mobile_app" },
  { text: "Personal expense tracker phone app with receipt OCR scanning and monthly charts.", templateId: "mobile_app" },
  // capstone
  { text: "University capstone faculty reporting portal showing weekly team progress and grading rubric.", templateId: "capstone" },
  { text: "Final year computer science thesis project with advisor review milestones and viva defense.", templateId: "capstone" },
  { text: "Semester academic project proposal documenting problem statement, evaluation metrics, and citations.", templateId: "capstone" },
  { text: "Student team hackathon submission with faculty approval, dataset report, and demo deliverables.", templateId: "capstone" },
  { text: "College research portal tracking lab experiments, course rubric compliance, and peer review.", templateId: "capstone" },
  { text: "Graduate capstone report with methodology, benchmark results, and presentation slides.", templateId: "capstone" },
  { text: "Departmental reporting status dashboard for university faculty and course coordinators.", templateId: "capstone" },
  { text: "Undergraduate engineering senior design project with faculty sign-off and final poster.", templateId: "capstone" },
  { text: "Academic literature review and prototype deliverable graded against course outcomes.", templateId: "capstone" },
  { text: "Campus innovation lab project requiring weekly logs, rubric mapping, and supervisor feedback.", templateId: "capstone" },
  // branding
  { text: "Design a logo, color palette, typography pairing, and brand guidelines PDF for our coffee shop.", templateId: "branding" },
  { text: "Complete visual identity redesign including primary mark, submarks, and social media kit.", templateId: "branding" },
  { text: "Brand refresh for our fintech startup with style guide, iconography, and pitch deck templates.", templateId: "branding" },
  { text: "Minimalist wordmark logo and stationery package including business cards and letterhead.", templateId: "branding" },
  { text: "Packaging design and brand identity system for an organic skincare product line.", templateId: "branding" },
  { text: "Create vector SVG logo suite, dark/light variations, and tone-of-voice brand book.", templateId: "branding" },
  { text: "Rebrand our consultancy with fresh visual identity, color tokens, and LinkedIn banners.", templateId: "branding" },
  { text: "Event branding kit with festival logo, poster layouts, badge designs, and print-ready files.", templateId: "branding" },
  { text: "Logo exploration with 3 concepts, 2 revision rounds, and final Adobe Illustrator source files.", templateId: "branding" },
  { text: "Visual style guide covering typography scale, brand voice, photography moodboard, and marks.", templateId: "branding" }
];

// server/ml/engine.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path2.dirname(__filename);
var CANDIDATE_DATA_DIRS = [
  path2.resolve(__dirname, "..", "data"),
  path2.resolve(__dirname, "..", "server", "data"),
  path2.resolve(process.cwd(), "server", "data")
];
var DATA_DIR = CANDIDATE_DATA_DIRS.find((d) => fs.existsSync(d)) || CANDIDATE_DATA_DIRS[0];
var MODEL_FILE = path2.resolve(DATA_DIR, "ml-model.json");
var FEEDBACK_FILE = path2.resolve(DATA_DIR, "ml-feedback.json");
var MAX_FEEDBACK_ITEMS = 500;
var SCHEMA_VERSION = 1;
function assertInsideDataDir(targetPath) {
  const resolved = path2.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path2.sep)) {
    throw new Error("Invalid ML data file path.");
  }
}
var cachedBundle = null;
var cachedFeedback = null;
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}
function writeJsonAtomic(filePath, data) {
  assertInsideDataDir(filePath);
  ensureDataDir();
  const tmpPath = path2.resolve(DATA_DIR, `${path2.basename(filePath)}.${process.pid}.tmp`);
  assertInsideDataDir(tmpPath);
  fs.writeFileSync(tmpPath, JSON.stringify(data), "utf8");
  fs.renameSync(tmpPath, filePath);
}
function loadFeedback() {
  if (cachedFeedback) return cachedFeedback;
  try {
    assertInsideDataDir(FEEDBACK_FILE);
    if (!fs.existsSync(FEEDBACK_FILE)) {
      cachedFeedback = [];
      return cachedFeedback;
    }
    const raw = JSON.parse(fs.readFileSync(FEEDBACK_FILE, "utf8"));
    if (!Array.isArray(raw)) {
      cachedFeedback = [];
      return cachedFeedback;
    }
    const statusSet = new Set(STATUS_LABELS);
    const catSet = new Set(CATEGORY_LABELS);
    cachedFeedback = raw.filter(
      (item) => Boolean(item) && typeof item.text === "string" && item.text.trim().length >= 4 && statusSet.has(item.status) && catSet.has(item.category)
    ).slice(-MAX_FEEDBACK_ITEMS);
    return cachedFeedback;
  } catch {
    cachedFeedback = [];
    return cachedFeedback;
  }
}
function saveFeedback(items) {
  const bounded = items.slice(-MAX_FEEDBACK_ITEMS);
  cachedFeedback = bounded;
  writeJsonAtomic(FEEDBACK_FILE, bounded);
}
function summarizeModel(model) {
  return {
    name: model.name,
    classes: model.classes,
    vocabSize: model.vectorizer.idf.length,
    hyperparams: model.hyperparams,
    metrics: model.metrics,
    lossCurve: model.lossCurve,
    topFeatures: model.topFeatures
  };
}
function trainAndPersistModels(options = {}, persist = true) {
  const feedback = loadFeedback();
  const prevVersion = cachedBundle?.modelVersion || 0;
  const combinedRequirements = [
    ...SEED_REQUIREMENT_EXAMPLES,
    ...feedback,
    ...feedback
  ];
  const statusModel = trainSoftmaxModel(
    "Requirement Status Classifier",
    STATUS_LABELS,
    combinedRequirements.map((ex) => ({ text: ex.text, label: ex.status })),
    options,
    42,
    "status"
  );
  const categoryModel = trainSoftmaxModel(
    "Requirement Category Classifier",
    CATEGORY_LABELS,
    combinedRequirements.map((ex) => ({ text: ex.text, label: ex.category })),
    options,
    108,
    "category"
  );
  const templateModel = trainSoftmaxModel(
    "Project Template Classifier",
    TEMPLATE_LABELS,
    SEED_TEMPLATE_EXAMPLES.map((ex) => ({ text: ex.text, label: ex.templateId })),
    {
      epochs: options.epochs ?? 45,
      learningRate: options.learningRate ?? 0.9,
      l2: options.l2 ?? 6e-4
    },
    256,
    "template"
  );
  const bundle = {
    schemaVersion: SCHEMA_VERSION,
    modelVersion: prevVersion + 1,
    trainedAt: (/* @__PURE__ */ new Date()).toISOString(),
    baseRequirementCount: SEED_REQUIREMENT_EXAMPLES.length,
    feedbackCount: feedback.length,
    templateDatasetCount: SEED_TEMPLATE_EXAMPLES.length,
    statusModel,
    categoryModel,
    templateModel
  };
  cachedBundle = bundle;
  if (persist) {
    try {
      writeJsonAtomic(MODEL_FILE, bundle);
    } catch {
    }
  }
  return bundle;
}
function getMlBundle() {
  if (cachedBundle) return cachedBundle;
  try {
    assertInsideDataDir(MODEL_FILE);
    if (fs.existsSync(MODEL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MODEL_FILE, "utf8"));
      if (parsed && parsed.schemaVersion === SCHEMA_VERSION && parsed.statusModel?.weights?.length && parsed.categoryModel?.weights?.length && parsed.templateModel?.weights?.length) {
        cachedBundle = parsed;
        return cachedBundle;
      }
    }
  } catch {
  }
  return trainAndPersistModels();
}
function getMlStatus() {
  const bundle = getMlBundle();
  const feedback = loadFeedback();
  return {
    ready: true,
    schemaVersion: bundle.schemaVersion,
    modelVersion: bundle.modelVersion,
    trainedAt: bundle.trainedAt,
    baseRequirementCount: bundle.baseRequirementCount,
    feedbackCount: feedback.length,
    templateDatasetCount: bundle.templateDatasetCount,
    recentFeedback: feedback.slice(-10).reverse().map((item) => ({
      text: item.text,
      status: item.status,
      category: item.category,
      createdAt: item.createdAt || bundle.trainedAt
    })),
    models: {
      status: summarizeModel(bundle.statusModel),
      category: summarizeModel(bundle.categoryModel),
      template: summarizeModel(bundle.templateModel)
    }
  };
}
function predictSentence(text) {
  const bundle = getMlBundle();
  const statusPred = predictSoftmaxModel(bundle.statusModel, text);
  const catPred = predictSoftmaxModel(bundle.categoryModel, text);
  return {
    status: statusPred.label,
    statusConfidence: statusPred.confidence,
    statusProbs: statusPred.probabilities,
    category: catPred.label,
    categoryConfidence: catPred.confidence,
    categoryProbs: catPred.probabilities,
    topSignals: statusPred.topSignals,
    modelVersion: bundle.modelVersion
  };
}
function predictTemplate(text) {
  const bundle = getMlBundle();
  const pred = predictSoftmaxModel(bundle.templateModel, text);
  return {
    templateId: pred.label,
    confidence: pred.confidence,
    scores: pred.probabilities,
    topSignals: pred.topSignals,
    modelVersion: bundle.modelVersion
  };
}
function recordMlFeedback(input) {
  const text = String(input.text || "").trim().slice(0, 500);
  if (text.length < 4) {
    const err = new Error("Feedback text must be at least 4 characters.");
    err.status = 400;
    throw err;
  }
  const statusSet = new Set(STATUS_LABELS);
  const catSet = new Set(CATEGORY_LABELS);
  if (!statusSet.has(input.status)) {
    const err = new Error("Invalid status label for feedback.");
    err.status = 400;
    throw err;
  }
  if (!catSet.has(input.category)) {
    const err = new Error("Invalid category label for feedback.");
    err.status = 400;
    throw err;
  }
  const current = loadFeedback();
  const normalized = text.toLowerCase();
  const existingIdx = current.findIndex((item) => item.text.toLowerCase() === normalized);
  const entry = {
    text,
    status: input.status,
    category: input.category,
    source: "feedback",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  const next = existingIdx >= 0 ? current.map((item, i) => i === existingIdx ? entry : item) : [...current, entry];
  saveFeedback(next);
  trainAndPersistModels();
  return getMlStatus();
}
function resetMlFeedback() {
  saveFeedback([]);
  trainAndPersistModels();
  return getMlStatus();
}

// server/ruleEngine.ts
function makeId2(prefix) {
  return `${prefix}_${crypto2.randomBytes(4).toString("hex")}`;
}
function findQuote(sourceText, pattern) {
  const match = sourceText.match(pattern);
  if (!match) return null;
  const candidate = match[0].trim().replace(/^[,;:\s]+|[,;:\s]+$/g, "");
  if (candidate.length < 2) return null;
  const idx = sourceText.toLowerCase().indexOf(candidate.toLowerCase());
  if (idx === -1) return null;
  return sourceText.slice(idx, idx + candidate.length);
}
function findTermQuote(sourceText, term) {
  const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escaped}\\b`, "i");
  return findQuote(sourceText, pattern);
}
function inferProjectTitle(sourceText) {
  const lower = sourceText.toLowerCase();
  if (lower.includes("clothing") && (lower.includes("website") || lower.includes("store") || lower.includes("buy"))) {
    return "Clothing Store Website";
  }
  if (lower.includes("capstone") || lower.includes("thesis") || lower.includes("faculty reporting")) {
    return "University Capstone Brief";
  }
  if (lower.includes("brand") && (lower.includes("logo") || lower.includes("identity") || lower.includes("style guide"))) {
    return "Brand Identity & Guidelines";
  }
  if (lower.includes("logo")) {
    return "Logo & Visual Identity";
  }
  if (lower.includes("e-commerce") || lower.includes("online store") || lower.includes("buy products") || lower.includes("sell online")) {
    return "E-Commerce Storefront Build";
  }
  if (lower.includes("booking") || lower.includes("appointment")) {
    return "Online Booking Website";
  }
  if (lower.includes("restaurant") || lower.includes("cafe") || lower.includes("menu")) {
    return "Restaurant Website Build";
  }
  if (lower.includes("clinic") || lower.includes("dental") || lower.includes("hospital")) {
    return "Healthcare Practice Website";
  }
  if (lower.includes("portfolio")) {
    return "Portfolio Website Redesign";
  }
  if (lower.includes("crm")) {
    return "CRM Platform Build";
  }
  if (lower.includes("lms") || lower.includes("online course") || lower.includes("learning platform")) {
    return "Learning Platform MVP";
  }
  if (lower.includes("saas")) {
    return "SaaS Web Application";
  }
  if (lower.includes("dashboard") || lower.includes("admin portal")) {
    return "Analytics Dashboard App";
  }
  if (lower.includes("mobile app") || lower.includes("ios") || lower.includes("android")) {
    return "Mobile App MVP";
  }
  if (lower.includes("newsletter")) {
    return "Newsletter & Email Funnel";
  }
  if (lower.includes("landing page")) {
    return "Marketing Landing Page";
  }
  if (lower.includes("redesign")) {
    return "Digital Product Redesign";
  }
  if (lower.includes("website") || lower.includes("web site")) {
    return "Business Website Build";
  }
  const firstSentence = sourceText.trim().split(/[.!?\n]/)[0].slice(0, 48).trim();
  return firstSentence ? `${firstSentence}${firstSentence.length === 48 ? "\u2026" : ""}` : "Untitled Project Request";
}
var VAGUE_TERMS = [
  {
    term: "modern",
    reason: "Subjective visual style with no reference sites, brand guide, or layout direction.",
    question: 'Could you share 2\u20133 reference websites or a brand guideline that capture the "modern" look you have in mind?',
    priority: "medium",
    category: "Constraint"
  },
  {
    term: "attractive",
    reason: "Subjective visual expectation with no reference sites, moodboard, or brand guidelines.",
    question: 'What visual style, color palette, or reference stores capture the "attractive" design you expect?',
    priority: "medium",
    category: "Constraint"
  },
  {
    term: "stunning",
    reason: "Subjective aesthetic goal without concrete design or brand references.",
    question: "Could you share 2\u20133 examples of designs you consider stunning so we align on direction?",
    priority: "medium",
    category: "Constraint"
  },
  {
    term: "premium",
    reason: "Broad positioning word that does not define typography, photography, animations, or budget.",
    question: "Which specific details (custom photography, motion, typography, or layout) define a premium feel for your brand?",
    priority: "medium",
    category: "Constraint"
  },
  {
    term: "simple",
    reason: "Does not specify exact page count, feature depth, or user flows.",
    question: "What exact pages and core actions must be included for the site or product to feel complete?",
    priority: "high",
    category: "Deliverable"
  },
  {
    term: "clean",
    reason: "Aesthetic preference without concrete typography, color, or layout requirements.",
    question: "Do you have existing brand colors, fonts, or design files we should follow for a clean visual direction?",
    priority: "low",
    category: "Constraint"
  },
  {
    term: "quickly",
    reason: "No target launch date, milestone schedule, or turnaround window is defined.",
    question: "What exact launch date or weekly milestone deadline are you targeting for delivery?",
    priority: "high",
    category: "Date"
  },
  {
    term: "asap",
    reason: "Urgent wording without a calendar date or acceptance criteria for phase 1.",
    question: "What is the hard calendar deadline for launch, and can we agree on a phased MVP if time is tight?",
    priority: "high",
    category: "Date"
  },
  {
    term: "soon",
    reason: "Open-ended timeframe that cannot be scheduled or estimated reliably.",
    question: "When specifically do you need the first draft and final launch ready?",
    priority: "high",
    category: "Date"
  },
  {
    term: "professional",
    reason: "Broad quality descriptor without industry references or tone-of-voice guidance.",
    question: "Who is your primary audience, and are there competitor sites whose tone you want to match or avoid?",
    priority: "medium",
    category: "Constraint"
  },
  {
    term: "user-friendly",
    reason: "Does not define target devices, accessibility level, or key usability tasks.",
    question: "Which devices (mobile, tablet, desktop) and accessibility requirements are highest priority for your users?",
    priority: "medium",
    category: "Technical"
  },
  {
    term: "basic",
    reason: "Often means very different things to client vs. builder (e.g., static form vs. CMS vs. auth).",
    question: "Could you list the must-have features for version 1 versus nice-to-have items for later?",
    priority: "high",
    category: "Feature"
  },
  {
    term: "affordable",
    reason: "Cost expectation is implied without a defined budget range or billing structure.",
    question: "What budget range have you allocated for this project so we can align scope accordingly?",
    priority: "high",
    category: "Constraint"
  },
  {
    term: "fast",
    reason: "Could refer to delivery timeline or runtime page-load performance.",
    question: 'By "fast," do you mean delivery turnaround, page load performance targets, or both?',
    priority: "medium",
    category: "Technical"
  },
  {
    term: "scalable",
    reason: "Unbounded technical goal without expected user volume or growth horizon.",
    question: "What expected traffic, user count, or content volume should the first version support?",
    priority: "low",
    category: "Technical"
  },
  {
    term: "nice",
    reason: "Subjective descriptor that cannot serve as a concrete acceptance criterion.",
    question: "How will we objectively review and approve the design before development moves forward?",
    priority: "low",
    category: "Definition of Done"
  },
  {
    term: "intuitive",
    reason: "Usability adjective without concrete user journeys or testing criteria.",
    question: "Which top 2\u20133 tasks must a first-time visitor complete without friction?",
    priority: "medium",
    category: "Technical"
  },
  {
    term: "minimalist",
    reason: "Visual style preference without reference layouts or content density limits.",
    question: "Can you share 1\u20132 minimalist examples that match how dense or sparse the layout should be?",
    priority: "low",
    category: "Constraint"
  },
  {
    term: "trendy",
    reason: "Fast-changing aesthetic term that means different things to different audiences.",
    question: 'Which current brands or sites capture the "trendy" direction you want without aging too quickly?',
    priority: "medium",
    category: "Constraint"
  },
  {
    term: "seamless",
    reason: "Broad experience claim without naming specific integrations or error-handling needs.",
    question: "Which exact steps or third-party tools need to connect smoothly for the workflow to feel seamless?",
    priority: "medium",
    category: "Technical"
  },
  {
    term: "robust",
    reason: "General reliability word with no uptime, security, or load targets specified.",
    question: "Are there specific uptime, backup, or security benchmarks this product needs to meet at launch?",
    priority: "low",
    category: "Technical"
  },
  {
    term: "flexible",
    reason: "Open-ended requirement that can silently double engineering complexity.",
    question: "Which specific items (layouts, pricing tiers, workflows, or content) need to be editable or configurable later?",
    priority: "medium",
    category: "Feature"
  },
  {
    term: "cheap",
    reason: "Signals cost sensitivity without stating an actual budget ceiling or trade-off priority.",
    question: "What is your maximum budget for version 1, and which features can wait until a later phase?",
    priority: "high",
    category: "Constraint"
  },
  {
    term: "soonest",
    reason: "Urgent wording without a calendar target or milestone plan.",
    question: "What specific calendar date do you need the first review and final launch ready?",
    priority: "high",
    category: "Date"
  },
  {
    term: "etc",
    reason: "Open-ended list placeholder leaves additional pages or features undefined.",
    question: 'Could you list every item implied by "etc." so nothing important is left out of scope?',
    priority: "medium",
    category: "Deliverable"
  },
  {
    term: "everything",
    reason: "Unbounded scope phrase with no clear inclusion or exclusion boundaries.",
    question: "Which exact deliverables are included in Phase 1, and what is explicitly out of scope?",
    priority: "high",
    category: "Deliverable"
  }
];
var DELIVERABLE_RULES = [
  {
    pattern: /[^.!?\n]*\b(e-commerce\s+(?:site|store|website)|online\s+store|web\s+store|clothing\s+store)\b[^.!?\n]*/i,
    title: "E-commerce storefront",
    category: "Deliverable",
    rationale: "Core deliverable stated as an online store / e-commerce site.",
    briefField: "overview"
  },
  {
    pattern: /[^.!?\n]*\b(landing\s+page)\b[^.!?\n]*/i,
    title: "Marketing landing page",
    category: "Deliverable",
    rationale: "Core deliverable explicitly requested as a landing page.",
    briefField: "overview"
  },
  {
    pattern: /[^.!?\n]*\b(redesign(?:\s+(?:our|the|my))?\s+(?:website|site|app))\b[^.!?\n]*/i,
    title: "Website/product redesign",
    category: "Deliverable",
    rationale: "Request clearly identifies a redesign rather than a greenfield build.",
    briefField: "overview"
  },
  {
    pattern: /[^.!?\n]*\b(mobile\s+app|ios\s+and\s+android|android\s+app|ios\s+app)\b[^.!?\n]*/i,
    title: "Mobile application deliverable",
    category: "Deliverable",
    rationale: "Client explicitly requested a mobile app experience.",
    briefField: "overview"
  },
  {
    pattern: /[^.!?\n]*\b(booking\s+(?:system|flow|workflow|website|page|feature)|appointment\s+booking|calendar\s+booking)\b[^.!?\n]*/i,
    title: "Online booking workflow",
    category: "Feature",
    rationale: "Explicit booking/appointment capability mentioned in the request.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(contact\s+form|inquiry\s+form|lead\s+form)\b[^.!?\n]*/i,
    title: "Contact / inquiry form",
    category: "Feature",
    rationale: "Explicit form requirement stated by the client.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(stripe|paypal|razorpay|square|shopify\s+payments|payment\s+(?:gateway|integration|processing)|checkout)\b[^.!?\n]*/i,
    title: "Payment / checkout integration",
    category: "Feature",
    rationale: "Explicit payment capability named in the request.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(buy\s+products?|sell\s+(?:products?|online)|online\s+purchases?|shopping\s+cart)\b[^.!?\n]*/i,
    title: "Customer purchasing capability",
    category: "Feature",
    rationale: "Client wants customers to buy products online, requiring cart, payments, and fulfillment decisions.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(shipping|delivery\s+(?:tracking|options?|rates?|integration)|courier|local\s+pickup|fulfillment)\b[^.!?\n]*/i,
    title: "Shipping / delivery requirement stated",
    category: "Constraint",
    rationale: "Delivery or fulfillment expectation explicitly mentioned in the request.",
    briefField: "constraints"
  },
  {
    pattern: /[^.!?\n]*\b(cms|wordpress|webflow|shopify|woocommerce|next\.?js|react|flutter|framer)\b[^.!?\n]*/i,
    title: "Specified platform / tech stack",
    category: "Technical",
    rationale: "Client named a preferred platform or technology.",
    briefField: "constraints"
  },
  {
    pattern: /[^.!?\n]*\b(mobile[- ]friendly|responsive|works?\s+on\s+(?:mobile|phones?))\b[^.!?\n]*/i,
    title: "Responsive mobile support",
    category: "Technical",
    rationale: "Mobile responsiveness is explicitly requested.",
    briefField: "constraints"
  },
  {
    pattern: /[^.!?\n]*\b(seo(?:\s+(?:friendly|setup|optimization|ready))?)\b[^.!?\n]*/i,
    title: "SEO consideration mentioned",
    category: "Feature",
    rationale: "Search engine optimization was referenced in the request.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(analytics|google\s+analytics|plausible|tracking)\b[^.!?\n]*/i,
    title: "Analytics / tracking setup",
    category: "Feature",
    rationale: "Analytics tracking is explicitly requested.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(login|sign\s+up|authentication|user\s+accounts?|member\s+portal)\b[^.!?\n]*/i,
    title: "User accounts & authentication",
    category: "Feature",
    rationale: "Authentication / user account feature is explicitly mentioned.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(multi-?language|bilingual|spanish|french|hindi|translations?)\b[^.!?\n]*/i,
    title: "Multi-language support",
    category: "Feature",
    rationale: "Localization / multiple languages stated in request.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(admin\s+(?:panel|dashboard|portal)|inventory\s+management|order\s+management)\b[^.!?\n]*/i,
    title: "Admin / management dashboard",
    category: "Feature",
    rationale: "Back-office management tooling explicitly requested.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(blog|articles?|news\s+section|editorial\s+posts?)\b[^.!?\n]*/i,
    title: "Blog / content publishing section",
    category: "Feature",
    rationale: "Ongoing publishing requires CMS authoring, categories, and media workflow decisions.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(newsletter|email\s+marketing|mailchimp|convertkit|klaviyo|email\s+signup)\b[^.!?\n]*/i,
    title: "Newsletter / email marketing integration",
    category: "Feature",
    rationale: "Lead capture and email platform connection explicitly requested.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(live\s+chat|chatbot|whatsapp\s+(?:button|chat|widget)|intercom|zendesk)\b[^.!?\n]*/i,
    title: "Live chat or support widget",
    category: "Feature",
    rationale: "Direct customer messaging channel explicitly requested.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(api\s+integration|webhook|rest\s+api|graphql|third[- ]party\s+integration|zapier|crm\s+sync)\b[^.!?\n]*/i,
    title: "API / third-party integration",
    category: "Technical",
    rationale: "External system integration requires credentials, schemas, and error handling.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(wcag|accessibility|screen[- ]reader|a11y|ada\s+compliant)\b[^.!?\n]*/i,
    title: "Accessibility compliance requirement",
    category: "Technical",
    rationale: "Accessibility standards were explicitly requested in the project scope.",
    briefField: "constraints"
  },
  {
    pattern: /[^.!?\n]*\b(search\s+(?:bar|feature|functionality)|filter(?:ing|s)?|sort(?:ing)?)\b[^.!?\n]*/i,
    title: "Search & filtering capability",
    category: "Feature",
    rationale: "Interactive discovery tools requested for content or catalog browsing.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(notifications?|push\s+alerts?|sms\s+alerts?|email\s+alerts?)\b[^.!?\n]*/i,
    title: "Automated notifications / alerts",
    category: "Feature",
    rationale: "Transactional email, SMS, or push alerts explicitly mentioned.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(subscriptions?|recurring\s+billing|saas\s+billing|pricing\s+tiers?)\b[^.!?\n]*/i,
    title: "Subscription / recurring billing",
    category: "Feature",
    rationale: "Recurring billing requires plan rules, trials, upgrades, and cancellation handling.",
    briefField: "features"
  },
  {
    pattern: /[^.!?\n]*\b(dark\s+mode|light\s+and\s+dark\s+theme)\b[^.!?\n]*/i,
    title: "Dark mode theme support",
    category: "Feature",
    rationale: "Dual color theme explicitly requested.",
    briefField: "features"
  }
];
var CONFLICT_RULES = [
  {
    first: /(?:simple\s+)?(?:one|single|1)[- ]page\s+(?:static\s+)?(?:site|website|page)|no\s+backend(?:\s+needed|\s+required)?/i,
    second: /full\s+e-commerce\s+store|user\s+accounts?|member\s+portal|custom\s+checkout|admin\s+(?:panel|dashboard)|login/i,
    title: "Static one-page scope vs. dynamic platform features",
    category: "Technical",
    rationale: "A static or one-page site with no backend cannot support user accounts, member portals, or dynamic checkout.",
    question: "Should we build a lightweight static landing page first, or a full backend-powered store and member portal?",
    briefField: "scope"
  },
  {
    first: /launch\s+by\s+(?:friday|monday|tomorrow)|in\s+(?:[1-5]|a\s+few)\s+days?|this\s+week|within\s+48\s+hours?|by\s+the\s+end\s+of\s+the\s+week/i,
    second: /custom\s+checkout(?:\s+from\s+scratch)?|full\s+e-commerce\s+store|multi-?language(?:\s+support)?|mobile\s+app|member\s+portal|marketplace/i,
    title: "Compressed deadline vs. full-scale build scope",
    category: "Date",
    rationale: "Custom checkout, full e-commerce, apps, or localization require significantly more time than a few-day turnaround.",
    question: "If we must launch this quickly, can we move complex features to Phase 2\u2014or extend the deadline?",
    briefField: "timeline"
  },
  {
    first: /(?:under|less\s+than|max(?:imum)?|budget(?:\s+is|\s+of)?)\s*(?:\$\s?[1-9]\d{0,2}\b|₹\s?[1-9],?\d{2,4}\b|€\s?[1-9]\d{0,2}\b)|minimal\s+budget|tight\s+budget|very\s+low\s+budget|no\s+paid\s+tools/i,
    second: /full\s+e-commerce\s+store|custom\s+checkout|mobile\s+app|ios\s+and\s+android|enterprise|marketplace|custom\s+backend|multi-?language/i,
    title: "Tight budget constraint vs. ambitious scope",
    category: "Constraint",
    rationale: "A minimal budget conflicts with custom checkout, mobile apps, or full-scale multi-feature platforms.",
    question: "To fit your budget, which core features are mandatory for Phase 1 and which can wait for a later phase?",
    briefField: "constraints"
  },
  {
    first: /(?:one|single|1)[- ]page\s+(?:site|website|only)/i,
    second: /\b([3-9]|\d{2,})\s+pages?\b/i,
    title: "One-page statement vs. multi-page requirement",
    category: "Deliverable",
    rationale: "The request mentions both a single-page site and multiple separate pages.",
    question: "Should this be a single scrolling page or a multi-page website?",
    briefField: "scope"
  },
  {
    first: /no\s+(?:login|accounts?|sign[- ]?up)\s+(?:needed|required)/i,
    second: /user\s+accounts?|member\s+portal|personalized\s+dashboard|saved\s+orders?/i,
    title: "No-login request vs. account-based features",
    category: "Feature",
    rationale: "Personalized dashboards, saved orders, and member portals require user authentication.",
    question: "Do users need accounts/login for this release, or should it remain fully public with no sign-in?",
    briefField: "features"
  },
  {
    first: /no\s+paid\s+tools|zero\s+cost|100%\s+free|free\s+tools\s+only/i,
    second: /stripe|shopify|intercom|sms\s+alerts?|paid\s+api|custom\s+domain|enterprise\s+sla/i,
    title: "Zero-cost tooling vs. paid services",
    category: "Constraint",
    rationale: "Payment processors, SMS alerts, proprietary platforms, or SLAs carry ongoing fees.",
    question: "Are you open to minimal third-party service fees (like domain, SMS, or transaction charges), or should we swap to strictly free options?",
    briefField: "constraints"
  },
  {
    first: /\b(minimalist|ultra[- ]simple|very\s+simple)\b/i,
    second: /marketplace|full\s+e-commerce\s+store|lots?\s+of\s+animations?|heavy\s+animations?|admin\s+dashboard/i,
    title: "Minimal/simple goal vs. complex platform scope",
    category: "Deliverable",
    rationale: "A minimal, low-complexity build may conflict with rich animations, dashboards, or marketplace workflows.",
    question: "Which features are essential for a simple version 1, and should advanced flows move to Phase 2?",
    briefField: "scope"
  }
];
function analyzeRequestWithRules(input) {
  const text = input.sourceText.trim();
  const lower = text.toLowerCase();
  const requirements = [];
  const seenTitles = /* @__PURE__ */ new Set();
  const addConfirmed = (item) => {
    const key = item.title.toLowerCase();
    if (seenTitles.has(key) || !item.quote) return;
    seenTitles.add(key);
    requirements.push({
      id: makeId2("req"),
      status: "confirmed",
      ...item
    });
  };
  const pageSentences = text.split(/(?<=[.!?])\s+|\n+/);
  for (const sentence of pageSentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;
    const pageMatches = trimmedSentence.match(/\b(home|about|services?|pricing|contact|blog|faq|portfolio|gallery|checkout|product|cart|dashboard|login|register|settings)\b/gi) || [];
    const uniquePages = new Set(pageMatches.map((m) => m.toLowerCase()));
    if (/\b\d+\s+pages?\b/i.test(trimmedSentence) || uniquePages.size >= 2) {
      addConfirmed({
        title: "Specified site pages / sections",
        category: "Deliverable",
        quote: trimmedSentence.slice(0, 240),
        rationale: "Client explicitly named specific pages or sections to include.",
        briefField: "scope"
      });
      break;
    }
  }
  for (const rule of DELIVERABLE_RULES) {
    const quote = findQuote(text, rule.pattern);
    if (quote) {
      addConfirmed({
        title: rule.title,
        category: rule.category,
        quote,
        rationale: rule.rationale,
        briefField: rule.briefField
      });
    }
  }
  if (!requirements.some((r) => r.briefField === "overview")) {
    const coreQuote = findQuote(text, /[^.!?\n]*\b(website|web\s+app|app|platform|portal|site|store)\b[^.!?\n]*/i);
    if (coreQuote) {
      addConfirmed({
        title: "Primary digital deliverable requested",
        category: "Deliverable",
        quote: coreQuote,
        rationale: "Base deliverable type stated in the client request.",
        briefField: "overview"
      });
    }
  }
  const objectiveQuote = findQuote(
    text,
    /[^.!?\n]*\b(goal\s+is|objective\s+is|to\s+increase\s+[a-z\s]+|generate\s+more\s+leads?|grow\s+(?:our|online)\s+sales?|replace\s+our\s+old|allow\s+customers\s+to\s+buy|showcase\s+our\s+[a-z\s]+)\b[^.!?\n]*/i
  );
  if (objectiveQuote) {
    addConfirmed({
      title: "Stated business objective",
      category: "Content",
      quote: objectiveQuote,
      rationale: "Client expressed a clear outcome or purpose for the project.",
      briefField: "objectives"
    });
  }
  const sanitizedForDates = text.replace(/\b24\s*\/\s*7\b/gi, (m) => " ".repeat(m.length));
  const datePattern = /[^.!?\n]*\b((?:by|before|on|deadline[:\s]+|target[:\s]+)\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|(?:next|this)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\bin\s+\d+\s+(?:days?|weeks?|months?)\b|\bq[1-4]\s+\d{4}\b|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})\b|\b(?:due|by|before|on|launch(?:es|ing)?\s+on)\s+\d{1,2}[/-]\d{1,2}\b|\d+\s+(?:weeks?|days?|months?)\s*(?:timeline|delivery|turnaround|from\s+now)?|end\s+of\s+(?:this\s+month|next\s+month|q[1-4]|the\s+month|the\s+week))\b[^.!?\n]*/i;
  const dateMatch = sanitizedForDates.match(datePattern);
  if (dateMatch && typeof dateMatch.index === "number") {
    const rawSlice = text.slice(dateMatch.index, dateMatch.index + dateMatch[0].length).trim().replace(/^[,;:\s]+|[,;:\s]+$/g, "");
    if (rawSlice.length >= 4 && !/^\b24\s*\/\s*7\b$/i.test(rawSlice)) {
      addConfirmed({
        title: "Target timeline / deadline stated",
        category: "Date",
        quote: rawSlice,
        rationale: "Explicit date or concrete duration provided in the request.",
        briefField: "timeline"
      });
    }
  }
  const budgetQuote = findQuote(
    text,
    /[^.!?\n]*(?:(?:between\s+)?[\$₹€£]\s?\d[\d,.]*(?:[kK])?(?:\s*(?:[-–]|to|and)\s*[\$₹€£]?\s?\d[\d,.]*(?:[kK])?)?|\bRs\.?\s?\d[\d,.]*(?:[kK])?|\b(?:USD|INR|EUR|GBP)\s?\d[\d,.]*(?:[kK])?|\b\d[\d,.]*(?:[kK])?\s*(?:USD|INR|EUR|GBP)\b|\bbudget\s+(?:is|of|around|under|up\s+to)\s+[\$₹€£]?\d[\d,.kK]*)[^.!?\n]*/i
  );
  if (budgetQuote) {
    addConfirmed({
      title: "Budget range stated",
      category: "Constraint",
      quote: budgetQuote,
      rationale: "Client shared explicit budget guidance.",
      briefField: "constraints"
    });
  }
  const contentOwnerQuote = findQuote(
    text,
    /[^.!?\n]*\b((?:we|i|our\s+team)\s+(?:will|can)\s+(?:provide|supply|send|share|write)\s+(?:all\s+)?(?:the\s+)?(?:product\s+|website\s+|final\s+)?(?:copy|content|text|photos?|photography|images?|logo|branding|brand\s+assets?)|you\s+(?:will\s+)?(?:need\s+to\s+)?(?:write|create|handle)\s+(?:all\s+)?(?:the\s+)?(?:product\s+|website\s+)?(?:copy|content|images?|logo))\b[^.!?\n]*/i
  );
  if (contentOwnerQuote) {
    addConfirmed({
      title: "Content & asset responsibility stated",
      category: "Responsibility",
      quote: contentOwnerQuote,
      rationale: "Ownership for copy, imagery, or brand assets is explicitly noted.",
      briefField: "contentOwner"
    });
  }
  const audienceQuote = findQuote(
    text,
    /[^.!?\n]*\b(?:for|targeting|built\s+for|aimed\s+at)\s+(?:our\s+|local\s+|new\s+|specialty\s+)?(?:b2b|b2c|small\s+business|local\s+customers?|coffee\s+customers?|clothing\s+customers?|customers?|patients?|students?|parents?|founders?|enterprise|startups?|dental|fitness|restaurant|clients?|shoppers?)\b[^.!?\n]*/i
  );
  if (audienceQuote) {
    addConfirmed({
      title: "Target audience mentioned",
      category: "Content",
      quote: audienceQuote,
      rationale: "Request explicitly indicates who the product or site serves.",
      briefField: "audience"
    });
  }
  const dodQuote = findQuote(
    text,
    /[^.!?\n]*\b(ready\s+when|complete\s+when|definition\s+of\s+done|accepted\s+once|handoff\s+includes|sign[- ]off\s+after|deployed\s+to\s+(?:vercel|netlify|aws|production|our\s+domain))\b[^.!?\n]*/i
  );
  if (dodQuote) {
    addConfirmed({
      title: "Acceptance or handoff criteria stated",
      category: "Definition of Done",
      quote: dodQuote,
      rationale: "Client specified a launch, handoff, or completion condition.",
      briefField: "definitionOfDone"
    });
  }
  const conflictQuestions = [];
  for (const rule of CONFLICT_RULES) {
    const q1 = findQuote(text, rule.first);
    const q2 = findQuote(text, rule.second);
    if (!q1 || !q2 || q1.toLowerCase() === q2.toLowerCase()) continue;
    const reqId = makeId2("req");
    requirements.push({
      id: reqId,
      status: "conflicting",
      title: rule.title,
      category: rule.category,
      quote: q1,
      conflictQuote: q2,
      rationale: rule.rationale,
      briefField: rule.briefField
    });
    conflictQuestions.push({
      id: makeId2("q"),
      linkedRequirementId: reqId,
      priority: "high",
      question: rule.question,
      reason: `Conflicting requirement: ${rule.title}.`,
      answer: "",
      includeInMessage: true
    });
  }
  const unclearQuestions = [];
  for (const entry of VAGUE_TERMS) {
    const exactWord = findTermQuote(text, entry.term);
    if (!exactWord) continue;
    const reqId = makeId2("req");
    requirements.push({
      id: reqId,
      status: "unclear",
      title: `Vague wording: "${exactWord}"`,
      category: entry.category,
      quote: exactWord,
      conflictQuote: null,
      rationale: entry.reason,
      briefField: null
    });
    unclearQuestions.push({
      id: makeId2("q"),
      linkedRequirementId: reqId,
      priority: entry.priority,
      question: entry.question,
      reason: `Triggered by vague term "${exactWord}".`,
      answer: "",
      includeInMessage: entry.priority !== "low"
    });
  }
  const missingChecks = [
    {
      condition: !requirements.some((r) => r.status === "confirmed" && r.briefField === "scope"),
      title: "Exact page count & site map",
      category: "Deliverable",
      rationale: "No specific list of pages or screens is confirmed.",
      priority: "high",
      question: "Exactly which pages or screens need to be designed and built for this first version?",
      briefField: "scope"
    },
    {
      condition: !requirements.some((r) => r.status === "confirmed" && r.briefField === "timeline"),
      title: "Concrete deadline or launch date",
      category: "Date",
      rationale: "No calendar launch date, milestone dates, or turnaround window is provided.",
      priority: "high",
      question: "What is your target launch date, and are there any intermediate review milestones?",
      briefField: "timeline"
    },
    {
      condition: !requirements.some((r) => r.status === "confirmed" && r.briefField === "contentOwner"),
      title: "Content, copy & brand asset ownership",
      category: "Responsibility",
      rationale: "Unclear who will supply final copy, photos, logo, and brand guidelines.",
      priority: "high",
      question: "Will you provide the final text, images, and logo/brand guidelines, or should copywriting and media sourcing be included?",
      briefField: "contentOwner"
    },
    {
      condition: normalizeTemplateId(input.templateId) !== "branding" && !requirements.some((r) => r.category === "Feature" && r.status === "confirmed"),
      title: "Must-have features & integrations",
      category: "Feature",
      rationale: "No concrete interactive features (forms, booking, payments, CMS, auth) are confirmed.",
      priority: "high",
      question: "Which specific features or third-party tools (e.g., contact form, booking, payments, CMS) are must-haves at launch?",
      briefField: "features"
    },
    {
      condition: !requirements.some((r) => r.status === "confirmed" && r.briefField === "definitionOfDone"),
      title: "Definition of done & handoff scope",
      category: "Definition of Done",
      rationale: "No acceptance criteria, revision limit, hosting owner, or post-launch support is stated.",
      priority: "medium",
      question: 'What defines "done" for handoff (e.g., deployed to your domain, revision rounds, analytics check, or training)?',
      briefField: "definitionOfDone"
    },
    {
      condition: !budgetQuote,
      title: "Budget range & commercial scope",
      category: "Constraint",
      rationale: "No budget guidance is provided to calibrate effort and trade-offs.",
      priority: "medium",
      question: "Do you have a target budget range so we can propose the right scope and phasing?",
      briefField: "constraints"
    },
    {
      condition: normalizeTemplateId(input.templateId) !== "branding" && !lower.includes("hosting") && !lower.includes("domain") && !lower.includes("vercel") && !lower.includes("netlify") && !lower.includes("shopify"),
      title: "Hosting, domain & maintenance owner",
      category: "Technical",
      rationale: "Unclear where the site will be hosted and who manages ongoing updates.",
      priority: "low",
      question: "Do you already have a domain and hosting provider set up, and who will manage updates after launch?",
      briefField: "constraints"
    },
    {
      condition: !audienceQuote,
      title: "Primary target audience",
      category: "Content",
      rationale: "No specific audience or user persona is explicitly described.",
      priority: "low",
      question: "Who is the primary audience visiting this project, and what is the single main action they should take?",
      briefField: "audience"
    }
  ];
  const missingQuestions = [];
  for (const check of missingChecks) {
    if (!check.condition) continue;
    const reqId = makeId2("req");
    requirements.push({
      id: reqId,
      status: "missing",
      title: check.title,
      category: check.category,
      quote: null,
      conflictQuote: null,
      rationale: check.rationale,
      briefField: check.briefField
    });
    const overlapsDate = check.briefField === "timeline" && unclearQuestions.some(
      (q) => q.question.toLowerCase().includes("deadline") || q.question.toLowerCase().includes("launch date")
    );
    const overlapsScope = check.briefField === "scope" && unclearQuestions.some((q) => q.question.toLowerCase().includes("exact pages"));
    if (!overlapsDate && !overlapsScope) {
      missingQuestions.push({
        id: makeId2("q"),
        linkedRequirementId: reqId,
        priority: check.priority,
        question: check.question,
        reason: `Missing decision: ${check.title}.`,
        answer: "",
        includeInMessage: check.priority !== "low"
      });
    }
  }
  const selectedTemplate = normalizeTemplateId(input.templateId);
  const isEcommerce = selectedTemplate === "ecommerce" || selectedTemplate !== "branding" && /\b(e-commerce|online\s+store|buy\s+products?|clothing\s+business|sell\s+online|shopping\s+cart|checkout)\b/i.test(text);
  if (isEcommerce) {
    const hasGateway = /\b(stripe|paypal|razorpay|shopify\s+payments|square|cash\s+on\s+delivery|cod)\b/i.test(text);
    const hasDelivery = /\b(shipping|delivery|fulfillment|courier|local\s+pickup)\b/i.test(text);
    if (!hasGateway) {
      const reqId = makeId2("req");
      requirements.push({
        id: reqId,
        status: "missing",
        title: "Payment gateway selection",
        category: "Feature",
        quote: null,
        conflictQuote: null,
        rationale: "Online purchasing requires selecting a payment processor (e.g., Stripe, Razorpay, PayPal) and currency.",
        briefField: "features"
      });
      missingQuestions.push({
        id: makeId2("q"),
        linkedRequirementId: reqId,
        priority: "high",
        question: "Which payment gateway and currencies should customers be able to pay with (e.g., Stripe, Razorpay, PayPal, COD)?",
        reason: "Missing decision: Payment gateway selection.",
        answer: "",
        includeInMessage: true
      });
    }
    if (!hasDelivery) {
      const reqId = makeId2("req");
      requirements.push({
        id: reqId,
        status: "missing",
        title: "Delivery & shipping requirements",
        category: "Constraint",
        quote: null,
        conflictQuote: null,
        rationale: "No shipping regions, delivery fees, return policy, or courier integration is defined.",
        briefField: "constraints"
      });
      missingQuestions.push({
        id: makeId2("q"),
        linkedRequirementId: reqId,
        priority: "high",
        question: "Where will you ship orders, and do you need flat-rate shipping, live courier rates, or local pickup?",
        reason: "Missing decision: Delivery & shipping requirements.",
        answer: "",
        includeInMessage: true
      });
    }
  }
  const templateId = normalizeTemplateId(input.templateId);
  const templateMeta = PROJECT_TEMPLATE_META[templateId];
  for (const extra of templateMeta.extraChecks) {
    if (extra.alreadySatisfied(lower)) continue;
    const reqId = makeId2("req");
    requirements.push({
      id: reqId,
      status: "missing",
      title: extra.title,
      category: extra.category,
      quote: null,
      conflictQuote: null,
      rationale: extra.rationale,
      briefField: extra.briefField
    });
    missingQuestions.push({
      id: makeId2("q"),
      linkedRequirementId: reqId,
      priority: extra.priority,
      question: extra.question,
      reason: `${templateMeta.label} check: ${extra.title}.`,
      answer: "",
      includeInMessage: extra.priority !== "low"
    });
  }
  const mlBundle = getMlBundle();
  const templatePred = predictTemplate(text);
  const existingQuotesLower = requirements.flatMap((r) => [r.quote, r.conflictQuote]).filter((q) => Boolean(q)).map((q) => q.toLowerCase());
  const candidateSentences = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => {
    const words = s.split(/\s+/).length;
    return words >= 5 && words <= 32 && s.length >= 24 && s.length <= 240;
  });
  let hybridAdditions = 0;
  for (const sentence of candidateSentences) {
    if (hybridAdditions >= 3) break;
    const sentLower = sentence.toLowerCase();
    const alreadyCovered = existingQuotesLower.some(
      (q) => q.length >= 6 && (sentLower.includes(q) || q.includes(sentLower))
    );
    if (alreadyCovered) continue;
    const pred = predictSentence(sentence);
    const isHighSignal = pred.status === "conflicting" && pred.statusConfidence >= 0.72 || pred.status === "unclear" && pred.statusConfidence >= 0.76 || pred.status === "missing" && pred.statusConfidence >= 0.78 || pred.status === "confirmed" && pred.statusConfidence >= 0.8;
    if (!isHighSignal) continue;
    const idx = text.toLowerCase().indexOf(sentLower);
    if (idx === -1) continue;
    const verbatim = text.slice(idx, idx + sentence.length);
    const catToBriefField = {
      Deliverable: "scope",
      Feature: "features",
      Constraint: "constraints",
      Date: "timeline",
      Responsibility: "contentOwner",
      Content: "contentOwner",
      Technical: "constraints",
      "Definition of Done": "definitionOfDone"
    };
    const reqId = makeId2("req");
    const shortTitle = `${pred.category}: ${verbatim.split(/\s+/).slice(0, 6).join(" ").replace(/[,:;.]$/, "")}...`;
    const pct = Math.round(pred.statusConfidence * 100);
    const signalsText = pred.topSignals.length ? ` Signals: ${pred.topSignals.map((s) => s.term).join(", ")}.` : "";
    requirements.push({
      id: reqId,
      status: pred.status,
      title: shortTitle,
      category: pred.category,
      quote: verbatim,
      conflictQuote: null,
      rationale: `Flagged by the trained local classifier (${pct}% confidence) as ${pred.status}.${signalsText}`,
      briefField: catToBriefField[pred.category] || "overview",
      mlConfidence: pred.statusConfidence,
      mlPredictedStatus: pred.status,
      mlPredictedCategory: pred.category,
      mlDetected: true
    });
    if (pred.status === "unclear" || pred.status === "conflicting" || pred.status === "missing") {
      const targetBucket = pred.status === "conflicting" ? conflictQuestions : pred.status === "missing" ? missingQuestions : unclearQuestions;
      targetBucket.push({
        id: makeId2("q"),
        linkedRequirementId: reqId,
        priority: pred.status === "conflicting" ? "high" : "medium",
        question: `Could you clarify this statement: "${verbatim}"?`,
        reason: `ML model flagged ${pred.status} wording (${pct}% confidence).`,
        answer: "",
        includeInMessage: pred.status === "conflicting"
      });
    }
    existingQuotesLower.push(sentLower);
    hybridAdditions += 1;
  }
  let confidenceSum = 0;
  let confidenceCount = 0;
  for (const req of requirements) {
    if (req.mlConfidence !== void 0) {
      confidenceSum += req.mlConfidence;
      confidenceCount += 1;
      continue;
    }
    const sampleText = [req.quote, req.conflictQuote, req.title].filter(Boolean).join(" ").trim();
    if (!sampleText) continue;
    const pred = predictSentence(sampleText);
    req.mlPredictedStatus = pred.status;
    req.mlPredictedCategory = pred.category;
    req.mlConfidence = pred.status === req.status ? pred.statusConfidence : Number((pred.statusProbs[req.status] ?? pred.statusConfidence).toFixed(4));
    confidenceSum += req.mlConfidence;
    confidenceCount += 1;
  }
  const rankMap = { high: 1, medium: 2, low: 3 };
  const questions = [...conflictQuestions, ...missingQuestions, ...unclearQuestions].sort((a, b) => rankMap[a.priority] - rankMap[b.priority]).slice(0, 12);
  const joinConfirmedByField = (field) => {
    const items = requirements.filter((r) => r.status === "confirmed" && r.briefField === field);
    if (!items.length) return "To be confirmed";
    return items.map((i) => `${i.title}: "${i.quote}"`).join("\n");
  };
  const brief = {
    overview: joinConfirmedByField("overview"),
    objectives: joinConfirmedByField("objectives"),
    audience: joinConfirmedByField("audience"),
    scope: joinConfirmedByField("scope"),
    features: joinConfirmedByField("features"),
    contentOwner: joinConfirmedByField("contentOwner"),
    timeline: joinConfirmedByField("timeline"),
    constraints: joinConfirmedByField("constraints"),
    definitionOfDone: joinConfirmedByField("definitionOfDone")
  };
  const checklist = [];
  for (const item of requirements) {
    if (item.status === "confirmed" && ["Deliverable", "Feature", "Technical", "Definition of Done"].includes(item.category)) {
      checklist.push({
        id: makeId2("chk"),
        text: item.title,
        confirmed: true,
        completed: false,
        linkedRequirementId: item.id
      });
    }
  }
  for (const item of requirements) {
    if (item.status === "conflicting" || item.status === "missing" && ["scope", "contentOwner", "timeline", "definitionOfDone"].includes(item.briefField || "")) {
      checklist.push({
        id: makeId2("chk"),
        text: item.status === "conflicting" ? `Resolve conflict: ${item.title}` : `Confirm ${item.title.toLowerCase()}`,
        confirmed: false,
        completed: false,
        linkedRequirementId: item.id
      });
    }
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const hasUnresolved = questions.length > 0 || requirements.some((r) => r.status === "conflicting");
  return {
    id: makeId2("proj"),
    title: input.title?.trim() || inferProjectTitle(text),
    clientName: input.clientName?.trim() || "",
    inputType: input.inputType || "text",
    fileName: input.fileName ? String(input.fileName).slice(0, 180) : null,
    templateId,
    sourceText: text,
    status: hasUnresolved ? "awaiting_client" : "ready",
    archived: false,
    createdAt: now,
    updatedAt: now,
    requirements,
    questions,
    brief,
    checklist,
    revisions: [],
    analysisSource: "rule-engine",
    mlMeta: {
      modelVersion: mlBundle.modelVersion,
      detectedTemplate: templatePred.templateId,
      templateConfidence: templatePred.confidence,
      avgConfidence: confidenceCount > 0 ? Number((confidenceSum / confidenceCount).toFixed(3)) : 0,
      hybridAdditions,
      statusAccuracy: mlBundle.statusModel.metrics.accuracy,
      categoryAccuracy: mlBundle.categoryModel.metrics.accuracy,
      templateAccuracy: mlBundle.templateModel.metrics.accuracy
    }
  };
}

// server/replyMatcher.ts
import { GoogleGenAI as GoogleGenAI3 } from "@google/genai";
var STOP_WORDS2 = /* @__PURE__ */ new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "will",
  "would",
  "could",
  "should",
  "what",
  "which",
  "when",
  "where",
  "your",
  "you",
  "are",
  "our",
  "can",
  "need",
  "needs",
  "about",
  "into",
  "please",
  "share",
  "confirm",
  "exact",
  "specific",
  "any",
  "also",
  "there",
  "they",
  "them",
  "been",
  "like",
  "how",
  "who",
  "all",
  "not",
  "but",
  "does",
  "more",
  "some",
  "much",
  "very"
]);
function extractKeywords(text) {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).map((w) => w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w).filter((w) => w.length >= 3 && !STOP_WORDS2.has(w));
  return new Set(words);
}
function matchRepliesWithRules(replyText, questions) {
  const text = replyText.trim();
  if (!text || !questions.length) return [];
  const numberedRegex = /(?:^|\n)\s*(?:Q?\s*(\d{1,2})\s*[.):\-]\s*)([^\n]+(?:\n(?!\s*(?:Q?\s*\d{1,2}\s*[.):\-]))[^\n]+)*)/gi;
  const numberedMap = /* @__PURE__ */ new Map();
  let match;
  while ((match = numberedRegex.exec(text)) !== null) {
    const idx = Number(match[1]);
    const body = match[2].replace(/\s+/g, " ").trim();
    if (idx >= 1 && idx <= questions.length && body.length >= 2) {
      numberedMap.set(idx - 1, body.slice(0, 600));
    }
  }
  if (numberedMap.size > 0) {
    const matches = [];
    for (const [idx, answer] of numberedMap.entries()) {
      matches.push({
        questionId: questions[idx].id,
        answer,
        confidence: "high",
        method: "numbered"
      });
    }
    return matches;
  }
  const segments = text.split(/\n{1,}|(?<=[.!?])\s+/).map((s) => s.replace(/^[-*•]\s*/, "").trim()).filter((s) => s.length >= 4);
  if (segments.length === 0) return [];
  const qTexts = questions.map((q) => `${q.question} ${q.reason || ""}`.trim());
  const simMatrix = buildTfIdfSimilarityMatrix(qTexts, segments);
  const usedSegments = /* @__PURE__ */ new Set();
  const results = [];
  questions.forEach((q, qIdx) => {
    const qKeys = extractKeywords(qTexts[qIdx]);
    let bestIdx = -1;
    let bestScore = 0;
    segments.forEach((seg, segIdx) => {
      if (usedSegments.has(segIdx)) return;
      const cosine = simMatrix[qIdx]?.[segIdx] || 0;
      const segKeys = extractKeywords(seg);
      let overlap = 0;
      for (const k of qKeys) {
        if (segKeys.has(k)) overlap += 1;
      }
      let score = cosine * 3.5 + overlap * 0.45;
      if (/\b(date|deadline|launch|timeline|week|month)\b/i.test(q.question) && /\b(\d{1,2}[/-]\d{1,2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|week|month|day)\b/i.test(seg)) {
        score += 1.4;
      }
      if (/\b(budget|cost|price|range)\b/i.test(q.question) && /[$₹€£]\s?\d|\d+\s*(usd|inr|eur|gbp|k)\b/i.test(seg)) {
        score += 1.5;
      }
      if (/\b(who|owner|provide|supply|copy|assets?|host|domain)\b/i.test(q.question) && /\b(we will|our team|i will|client|agency|you handle|we handle|in-house)\b/i.test(seg)) {
        score += 1.1;
      }
      if (/\b(payment|gateway|pay|checkout|currenc|billing)\b/i.test(q.question) && /\b(stripe|razorpay|paypal|cod|upi|card|payment|payments|gateway|checkout)\b/i.test(seg)) {
        score += 1.4;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = segIdx;
      }
    });
    if (bestIdx !== -1 && bestScore >= 1) {
      usedSegments.add(bestIdx);
      results.push({
        questionId: q.id,
        answer: segments[bestIdx].slice(0, 600),
        confidence: bestScore >= 2.2 ? "high" : bestScore >= 1.4 ? "medium" : "low",
        method: "tfidf"
      });
    }
  });
  return results;
}
var AI_REPLY_SYSTEM = `You match a client's reply message against a list of open clarification questions.
Return STRICT JSON:
{
  "matches": [
    { "questionId": "exact id", "answer": "concise factual answer copied or cleanly summarized from the reply", "confidence": "high" | "medium" | "low" }
  ]
}
Only include questions that the client reply ACTUALLY answers. Never invent answers.`;
async function matchRepliesWithAI(replyText, questions, mode) {
  const validIds = new Set(questions.map((q) => q.id));
  const userPrompt = [
    "Open clarification questions:",
    ...questions.map((q, i) => `${i + 1}. [id=${q.id}] ${q.question}`),
    "",
    "Client reply message:",
    "--- START REPLY ---",
    replyText.trim(),
    "--- END REPLY ---"
  ].join("\n");
  let parsed;
  if (mode === "groq") {
    parsed = await callGroqJson({ systemPrompt: AI_REPLY_SYSTEM, userPrompt });
  } else {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      const err = new Error(
        "Smart AI is not configured on the server yet."
      );
      err.status = 503;
      err.code = "AI_KEY_MISSING";
      throw err;
    }
    const ai = new GoogleGenAI3({ apiKey });
    const interaction = await ai.interactions.create({
      model: getActiveGeminiModel(),
      input: userPrompt,
      system_instruction: AI_REPLY_SYSTEM,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            matches: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  questionId: { type: "string" },
                  answer: { type: "string" },
                  confidence: { type: "string", enum: ["high", "medium", "low"] }
                },
                required: ["questionId", "answer", "confidence"]
              }
            }
          },
          required: ["matches"]
        }
      },
      store: false
    });
    const raw = interaction.output_text?.trim() || "{}";
    parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
  }
  const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];
  return rawMatches.map((m) => {
    if (!m || typeof m !== "object") return null;
    const obj = m;
    const qId = String(obj.questionId || "");
    const answer = typeof obj.answer === "string" ? obj.answer.trim().slice(0, 600) : "";
    if (!validIds.has(qId) || answer.length < 2) return null;
    const conf = obj.confidence === "high" || obj.confidence === "medium" || obj.confidence === "low" ? obj.confidence : "medium";
    return { questionId: qId, answer, confidence: conf, method: "ai" };
  }).filter((item) => item !== null);
}

// server/pdf.ts
import PDFDocument from "pdfkit";
var BRIEF_SECTIONS = [
  { key: "overview", label: "Project Overview" },
  { key: "objectives", label: "Primary Objectives" },
  { key: "audience", label: "Target Audience" },
  { key: "scope", label: "Confirmed Scope & Pages" },
  { key: "features", label: "Confirmed Features" },
  { key: "contentOwner", label: "Content & Asset Ownership" },
  { key: "timeline", label: "Timeline & Deadlines" },
  { key: "constraints", label: "Budget & Technical Constraints" },
  { key: "definitionOfDone", label: "Definition of Done" }
];
var PRIORITY_RANK2 = { high: 1, medium: 2, low: 3 };
var PRIORITY_LABEL = { high: "HIGH", medium: "MEDIUM", low: "LOW" };
function safeText(value, maxLen = 4e3) {
  if (typeof value !== "string") return "";
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2013/g, "-").replace(/\u2014/g, "--").replace(/\u2026/g, "...").replace(/\u2192/g, "->").replace(/\u20B9/g, "INR ").replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "").trim().slice(0, maxLen);
}
function formatDate(iso) {
  if (typeof iso !== "string") return (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "\u2014";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function slugifyFilename(title = "project-brief") {
  return safeText(title, 80).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "project-brief";
}
function safeHex(val, fallback = "#0f5c4d") {
  if (typeof val !== "string") return fallback;
  const cleaned = val.trim();
  return /^#[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned : fallback;
}
function buildBriefPdfBuffer(rawProject, branding = {}) {
  return new Promise((resolve, reject) => {
    const title = safeText(rawProject.title, 160) || "Project Brief";
    const clientName = safeText(rawProject.clientName, 120) || "To be confirmed";
    const updatedAt = formatDate(rawProject.updatedAt);
    const sourceText = safeText(rawProject.sourceText, 3e4) || "\u2014";
    const analysisSource = safeText(rawProject.analysisSource, 80);
    const brandName = safeText(branding.brandName, 80) || "BriefReady";
    const authorName = safeText(branding.authorName, 80);
    const accentColor = safeHex(branding.accentColor, "#0f5c4d");
    const footerNote = safeText(branding.footerNote, 180) || `${brandName}  \xB7  Unresolved items remain marked "To be confirmed" until approved.`;
    const includeSignOff = branding.includeSignOff !== false;
    const reviewerName = safeText(branding.reviewerName, 100);
    const signOffDate = safeText(branding.signOffDate, 60) || updatedAt;
    const brief = rawProject.brief && typeof rawProject.brief === "object" ? rawProject.brief : {};
    const requirements = Array.isArray(rawProject.requirements) ? rawProject.requirements.filter((r) => Boolean(r && typeof r === "object")) : [];
    const checklist = Array.isArray(rawProject.checklist) ? rawProject.checklist.filter((c) => Boolean(c && typeof c === "object")) : [];
    const questions = Array.isArray(rawProject.questions) ? rawProject.questions.filter((q) => Boolean(q && typeof q === "object")) : [];
    const confirmed = requirements.filter((r) => r.status === "confirmed");
    const unclear = requirements.filter((r) => r.status === "unclear");
    const conflicting = requirements.filter((r) => r.status === "conflicting");
    const missing = requirements.filter((r) => r.status === "missing");
    const openQuestions = questions.filter((q) => !safeText(q.answer, 1e3)).sort((a, b) => (PRIORITY_RANK2[String(a.priority)] || 9) - (PRIORITY_RANK2[String(b.priority)] || 9));
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      bufferPages: true,
      info: {
        Title: `${title} \u2014 BriefReady Draft Brief`,
        Author: "BriefReady",
        Subject: "Structured Project Brief"
      }
    });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const leftX = doc.page.margins.left;
    const ensureSpace = (needed) => {
      if (doc.y + needed > doc.page.height - doc.page.margins.bottom - 24) {
        doc.addPage();
      }
    };
    const drawSectionHeading = (num, heading) => {
      ensureSpace(40);
      doc.moveDown(0.9);
      doc.font("Helvetica-Bold").fontSize(10).fillColor(accentColor).text(`${num}. ${heading.toUpperCase()}`, leftX, doc.y, { characterSpacing: 0.8 });
      const lineY = doc.y + 3;
      doc.moveTo(leftX, lineY).lineTo(leftX + pageWidth, lineY).strokeColor("#d7ddd8").lineWidth(0.75).stroke();
      doc.y = lineY + 10;
    };
    doc.rect(0, 0, doc.page.width, 6).fill(accentColor);
    doc.y = 42;
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(accentColor).text(`${brandName.toUpperCase()}  \xB7  CLARIFY FIRST. EXECUTE BETTER.`, leftX, doc.y, {
      characterSpacing: 0.9
    });
    doc.moveDown(0.35);
    doc.font("Helvetica-Bold").fontSize(21).fillColor("#121816").text(title, leftX, doc.y, { width: pageWidth });
    doc.moveDown(0.25);
    const sourceLabel = analysisSource === "smart-ai" || analysisSource.startsWith("groq") || analysisSource.startsWith("gemini") ? "Smart AI" : analysisSource === "rule-engine" ? "Built-in Engine" : "Manual / Local";
    const metaLine = `Client: ${clientName}   |   Updated: ${updatedAt}${authorName ? `   |   Prepared by: ${authorName}` : ""}${analysisSource ? `   |   Source: ${sourceLabel}` : ""}`;
    doc.font("Helvetica").fontSize(9.5).fillColor("#35403c").text(metaLine, leftX, doc.y, { width: pageWidth });
    doc.moveDown(0.8);
    const pills = [
      { label: `${confirmed.length} Confirmed`, bg: "#ebf6f1", fg: "#0d6b4f", border: "#b5decc" },
      { label: `${unclear.length} Unclear`, bg: "#fdf6e7", fg: "#8f5209", border: "#ecd3a1" },
      { label: `${conflicting.length} Conflicting`, bg: "#fbf0f3", fg: "#8a2942", border: "#e5bdc8" },
      { label: `${missing.length} Missing`, bg: "#fcf1ef", fg: "#9f3123", border: "#e8c1bb" }
    ];
    let pillX = leftX;
    const pillY = doc.y;
    const pillH = 22;
    const pillGap = 8;
    doc.font("Helvetica-Bold").fontSize(8.5);
    for (const pill of pills) {
      const w = doc.widthOfString(pill.label) + 18;
      doc.roundedRect(pillX, pillY, w, pillH, 5).fillAndStroke(pill.bg, pill.border);
      doc.fillColor(pill.fg).text(pill.label, pillX + 9, pillY + 6.5, { lineBreak: false });
      pillX += w + pillGap;
    }
    doc.y = pillY + pillH + 10;
    drawSectionHeading("1", "Structured Draft Brief");
    for (const sec of BRIEF_SECTIONS) {
      const val = safeText(brief[sec.key], 2e3) || "To be confirmed";
      const isTbc = val.toLowerCase() === "to be confirmed";
      doc.font("Helvetica").fontSize(9.5);
      const textH = doc.heightOfString(val, { width: pageWidth - 20 });
      const boxH = Math.max(40, textH + 28);
      ensureSpace(boxH + 8);
      const boxY = doc.y;
      doc.roundedRect(leftX, boxY, pageWidth, boxH, 5).fillAndStroke(isTbc ? "#fdf6e7" : "#ffffff", isTbc ? "#ecd3a1" : "#d7ddd8");
      doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#5f6d68").text(sec.label.toUpperCase(), leftX + 10, boxY + 8, { characterSpacing: 0.4 });
      doc.font(isTbc ? "Helvetica-Oblique" : "Helvetica").fontSize(9.5).fillColor(isTbc ? "#8f5209" : "#121816").text(val, leftX + 10, boxY + 20, { width: pageWidth - 20 });
      doc.y = boxY + boxH + 7;
    }
    if (requirements.length > 0) {
      drawSectionHeading("2", "Requirement Findings & Verbatim Quotes");
      const statusGroups = [
        { list: conflicting, label: "CONFLICTING", fg: "#8a2942", bg: "#fbf0f3", border: "#e5bdc8" },
        { list: unclear, label: "UNCLEAR", fg: "#8f5209", bg: "#fdf6e7", border: "#ecd3a1" },
        { list: missing, label: "MISSING", fg: "#9f3123", bg: "#fcf1ef", border: "#e8c1bb" },
        { list: confirmed, label: "CONFIRMED", fg: "#0d6b4f", bg: "#ebf6f1", border: "#b5decc" }
      ];
      for (const group of statusGroups) {
        for (const req of group.list.slice(0, 20)) {
          const rTitle = safeText(req.title, 180) || "Item";
          const cat = safeText(req.category, 40) || "General";
          const quote = safeText(req.quote, 500);
          const conflictQuote = safeText(req.conflictQuote, 500);
          const rationale = safeText(req.rationale, 500);
          const textW = pageWidth - 14;
          let estH = 14;
          doc.font("Helvetica-Bold").fontSize(9.5);
          estH += doc.heightOfString(rTitle, { width: textW }) + 3;
          if (quote) {
            doc.font("Courier").fontSize(8);
            estH += doc.heightOfString(`Quote A: "${quote}"`, { width: textW }) + 3;
          }
          if (conflictQuote) {
            doc.font("Courier").fontSize(8);
            estH += doc.heightOfString(`vs. Quote B: "${conflictQuote}"`, { width: textW }) + 2;
          }
          if (rationale) {
            doc.font("Helvetica").fontSize(8.5);
            estH += doc.heightOfString(rationale, { width: textW }) + 4;
          }
          const barH = Math.max(24, estH);
          ensureSpace(barH + 10);
          const cardY = doc.y;
          doc.rect(leftX, cardY, 3, barH).fill(group.fg);
          doc.font("Helvetica-Bold").fontSize(7.5).fillColor(group.fg).text(`${group.label}  \xB7  ${cat}`, leftX + 10, cardY + 1);
          doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#121816").text(rTitle, leftX + 10, doc.y + 1, {
            width: textW
          });
          if (quote) {
            doc.font("Courier").fontSize(8).fillColor("#35403c").text(`Quote A: "${quote}"`, leftX + 10, doc.y + 2, { width: textW });
          }
          if (conflictQuote) {
            doc.font("Courier").fontSize(8).fillColor("#8a2942").text(`vs. Quote B: "${conflictQuote}"`, leftX + 10, doc.y + 1, { width: textW });
          }
          if (rationale) {
            doc.font("Helvetica").fontSize(8.5).fillColor("#35403c").text(rationale, leftX + 10, doc.y + 2, { width: textW });
          }
          doc.y = Math.max(doc.y, cardY + barH) + 8;
        }
      }
    }
    drawSectionHeading("3", "Deliverables Checklist");
    if (checklist.length === 0) {
      doc.font("Helvetica-Oblique").fontSize(9.5).fillColor("#5f6d68").text("To be confirmed", leftX);
    } else {
      for (const item of checklist.slice(0, 35)) {
        const text = safeText(item.text, 220);
        const mark = item.completed ? "[x]" : "[ ]";
        const tag = item.confirmed ? "Confirmed" : "To be confirmed";
        doc.font("Helvetica").fontSize(9.5);
        const rowH = Math.max(16, doc.heightOfString(text, { width: pageWidth - 122 }));
        ensureSpace(rowH + 6);
        const rowY = doc.y;
        doc.font("Courier").fontSize(9).fillColor("#35403c").text(mark, leftX, rowY, { lineBreak: false });
        doc.font("Helvetica").fontSize(9.5).fillColor(item.completed ? "#5f6d68" : "#121816").text(text, leftX + 24, rowY, { width: pageWidth - 122 });
        doc.font("Helvetica-Bold").fontSize(7.5).fillColor(item.confirmed ? "#0d6b4f" : "#8f5209").text(tag, leftX + pageWidth - 92, rowY + 1, { width: 92, align: "right", lineBreak: false });
        doc.y = rowY + rowH + 6;
      }
    }
    drawSectionHeading("4", "Open Clarification Questions");
    if (openQuestions.length === 0) {
      doc.font("Helvetica").fontSize(9.5).fillColor("#0d6b4f").text("All clarification questions have been answered.", leftX);
    } else {
      openQuestions.slice(0, 15).forEach((q, idx) => {
        const qText = safeText(q.question, 400);
        const pKey = String(q.priority || "medium");
        const pLabel = PRIORITY_LABEL[pKey] || "MEDIUM";
        const pColor = pKey === "high" ? "#9f3123" : pKey === "medium" ? "#8f5209" : "#35403c";
        ensureSpace(26);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(pColor).text(`${idx + 1}. [${pLabel}] `, leftX, doc.y, { continued: true });
        doc.font("Helvetica").fontSize(9.5).fillColor("#121816").text(qText, { width: pageWidth - 10 });
        doc.moveDown(0.3);
      });
    }
    drawSectionHeading("5", "Original Client Request (Verbatim Source)");
    ensureSpace(50);
    doc.font("Courier").fontSize(8.5).fillColor("#35403c");
    const srcText = sourceText.slice(0, 8e3);
    doc.text(srcText, leftX + 8, doc.y, { width: pageWidth - 16, lineGap: 2 });
    if (includeSignOff) {
      drawSectionHeading("6", "Scope Approval & Sign-Off");
      ensureSpace(105);
      const colGap = 18;
      const colW = (pageWidth - colGap) / 2;
      const boxY = doc.y;
      const boxH = 88;
      doc.roundedRect(leftX, boxY, colW, boxH, 5).fillAndStroke("#f5f6f4", "#d7ddd8");
      doc.roundedRect(leftX + colW + colGap, boxY, colW, boxH, 5).fillAndStroke("#f5f6f4", "#d7ddd8");
      doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#5f6d68").text("CLIENT APPROVAL", leftX + 12, boxY + 10);
      doc.font("Helvetica").fontSize(8.5).fillColor("#121816").text(`Name: ${clientName}`, leftX + 12, boxY + 26, { width: colW - 24 });
      doc.font("Helvetica").fontSize(8.5).fillColor("#35403c").text("Signature: ______________________", leftX + 12, boxY + 48);
      doc.font("Helvetica").fontSize(8.5).fillColor("#35403c").text("Date: ___________________________", leftX + 12, boxY + 66);
      const rx = leftX + colW + colGap + 12;
      doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#5f6d68").text("PROJECT LEAD / REVIEWER", rx, boxY + 10);
      doc.font("Helvetica").fontSize(8.5).fillColor("#121816").text(`Name: ${reviewerName || authorName || "______________________"}`, rx, boxY + 26, { width: colW - 24 });
      doc.font("Helvetica").fontSize(8.5).fillColor("#35403c").text("Signature: ______________________", rx, boxY + 48);
      doc.font("Helvetica").fontSize(8.5).fillColor("#35403c").text(`Date: ${signOffDate}`, rx, boxY + 66);
      doc.y = boxY + boxH + 8;
    }
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const footerY = doc.page.height - 32;
      doc.moveTo(leftX, footerY - 6).lineTo(leftX + pageWidth, footerY - 6).strokeColor("#d7ddd8").lineWidth(0.5).stroke();
      doc.font("Helvetica").fontSize(7.5).fillColor("#5f6d68").text(footerNote, leftX, footerY, { width: pageWidth - 80, lineBreak: false });
      doc.font("Helvetica").fontSize(7.5).fillColor("#5f6d68").text(`Page ${i + 1} of ${range.count}`, leftX + pageWidth - 70, footerY, {
        width: 70,
        align: "right",
        lineBreak: false
      });
    }
    doc.end();
  });
}

// server/docx.ts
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
  WidthType
} from "docx";
var BRIEF_SECTIONS2 = [
  { key: "overview", label: "Project Overview" },
  { key: "objectives", label: "Primary Objectives" },
  { key: "audience", label: "Target Audience" },
  { key: "scope", label: "Confirmed Scope & Pages" },
  { key: "features", label: "Confirmed Features" },
  { key: "contentOwner", label: "Content & Asset Ownership" },
  { key: "timeline", label: "Timeline & Deadlines" },
  { key: "constraints", label: "Budget & Technical Constraints" },
  { key: "definitionOfDone", label: "Definition of Done" }
];
var PRIORITY_RANK3 = { high: 1, medium: 2, low: 3 };
function safeStr(val, maxLen = 4e3) {
  if (typeof val !== "string") return "";
  return val.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim().slice(0, maxLen);
}
function safeHex2(val, fallback = "0F5C4D") {
  if (typeof val !== "string") return fallback;
  const cleaned = val.trim().replace(/^#/, "");
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned.toUpperCase() : fallback;
}
function formatDate2(iso) {
  if (typeof iso !== "string") {
    return (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "\u2014";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
async function buildBriefDocxBuffer(rawProject, branding = {}) {
  const title = safeStr(rawProject.title, 160) || "Project Brief";
  const clientName = safeStr(rawProject.clientName, 120) || "To be confirmed";
  const updatedAt = formatDate2(rawProject.updatedAt);
  const sourceText = safeStr(rawProject.sourceText, 25e3) || "\u2014";
  const brandName = safeStr(branding.brandName, 80) || "BriefReady";
  const authorName = safeStr(branding.authorName, 80);
  const accentHex = safeHex2(branding.accentColor, "0F5C4D");
  const footerNote = safeStr(branding.footerNote, 200) || `${brandName} \xB7 Unresolved items remain marked "To be confirmed" until approved.`;
  const includeSignOff = branding.includeSignOff !== false;
  const reviewerName = safeStr(branding.reviewerName, 100);
  const signOffDate = safeStr(branding.signOffDate, 60) || updatedAt;
  const brief = rawProject.brief && typeof rawProject.brief === "object" ? rawProject.brief : {};
  const requirements = Array.isArray(rawProject.requirements) ? rawProject.requirements.filter((r) => Boolean(r && typeof r === "object")) : [];
  const checklist = Array.isArray(rawProject.checklist) ? rawProject.checklist.filter((c) => Boolean(c && typeof c === "object")) : [];
  const questions = Array.isArray(rawProject.questions) ? rawProject.questions.filter((q) => Boolean(q && typeof q === "object")) : [];
  const confirmed = requirements.filter((r) => r.status === "confirmed");
  const unclear = requirements.filter((r) => r.status === "unclear");
  const conflicting = requirements.filter((r) => r.status === "conflicting");
  const missing = requirements.filter((r) => r.status === "missing");
  const openQuestions = questions.filter((q) => !safeStr(q.answer, 1e3)).sort((a, b) => (PRIORITY_RANK3[String(a.priority)] || 9) - (PRIORITY_RANK3[String(b.priority)] || 9));
  const sectionHeading = (text) => new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 320, after: 120 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 6, color: accentHex }
    },
    children: [
      new TextRun({
        text: text.toUpperCase(),
        bold: true,
        size: 20,
        color: accentHex
      })
    ]
  });
  const children = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `${brandName.toUpperCase()}  \xB7  STRUCTURED PROJECT BRIEF`,
          bold: true,
          size: 16,
          color: accentHex
        })
      ]
    }),
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 80 },
      children: [new TextRun({ text: title, bold: true, size: 40, color: "121816" })]
    }),
    new Paragraph({
      spacing: { after: 220 },
      children: [
        new TextRun({
          text: `Client: ${clientName}   |   Updated: ${updatedAt}${authorName ? `   |   Prepared by: ${authorName}` : ""}`,
          size: 19,
          color: "35403C"
        })
      ]
    }),
    new Paragraph({
      spacing: { after: 200 },
      shading: { type: ShadingType.CLEAR, fill: "F5F6F4" },
      children: [
        new TextRun({
          text: `  ${confirmed.length} Confirmed   \xB7   ${unclear.length} Unclear   \xB7   ${conflicting.length} Conflicting   \xB7   ${missing.length} Missing  `,
          bold: true,
          size: 18,
          color: "121816"
        })
      ]
    }),
    sectionHeading("1. Structured Draft Brief"),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: BRIEF_SECTIONS2.map((sec) => {
        const val = safeStr(brief[sec.key], 2e3) || "To be confirmed";
        const isTbc = val.toLowerCase() === "to be confirmed";
        return new TableRow({
          children: [
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: "F5F6F4" },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [new TextRun({ text: sec.label, bold: true, size: 18, color: "35403C" })]
                })
              ]
            }),
            new TableCell({
              width: { size: 70, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: isTbc ? "FDF6E7" : "FFFFFF" },
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: val,
                      italics: isTbc,
                      size: 19,
                      color: isTbc ? "8F5209" : "121816"
                    })
                  ]
                })
              ]
            })
          ]
        });
      })
    }),
    sectionHeading("2. Deliverables Checklist")
  ];
  if (checklist.length === 0) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "To be confirmed", italics: true, color: "5F6D68", size: 19 })]
      })
    );
  } else {
    for (const item of checklist.slice(0, 40)) {
      const box = item.completed ? "[x]" : "[ ]";
      const tag = item.confirmed ? " (Confirmed)" : " (To be confirmed)";
      children.push(
        new Paragraph({
          spacing: { after: 70 },
          children: [
            new TextRun({ text: `${box}  `, bold: true, size: 19, color: "35403C" }),
            new TextRun({ text: safeStr(item.text, 240), size: 19, color: "121816" }),
            new TextRun({
              text: tag,
              size: 17,
              italics: !item.confirmed,
              color: item.confirmed ? "0D6B4F" : "8F5209"
            })
          ]
        })
      );
    }
  }
  if (conflicting.length > 0) {
    children.push(sectionHeading("3. Conflicting Requirements to Resolve"));
    for (const item of conflicting.slice(0, 20)) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: safeStr(item.title, 180), bold: true, size: 19, color: "8A2942" })
          ]
        })
      );
      if (item.quote) {
        children.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({ text: `Quote A: "${safeStr(item.quote, 400)}"`, size: 17, color: "35403C" })
            ]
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
                color: "8A2942"
              })
            ]
          })
        );
      }
    }
  }
  children.push(sectionHeading(conflicting.length > 0 ? "4. Open Clarification Questions" : "3. Open Clarification Questions"));
  if (openQuestions.length === 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: "All clarification questions have been answered.",
            color: "0D6B4F",
            size: 19
          })
        ]
      })
    );
  } else {
    openQuestions.slice(0, 20).forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `${idx + 1}. [${String(q.priority || "medium").toUpperCase()}] `,
              bold: true,
              size: 18,
              color: q.priority === "high" ? "9F3123" : q.priority === "medium" ? "8F5209" : "35403C"
            }),
            new TextRun({ text: safeStr(q.question, 400), size: 19, color: "121816" })
          ]
        })
      );
    });
  }
  children.push(sectionHeading(conflicting.length > 0 ? "5. Original Client Request" : "4. Original Client Request"));
  children.push(
    new Paragraph({
      spacing: { after: 160 },
      shading: { type: ShadingType.CLEAR, fill: "F5F6F4" },
      children: [new TextRun({ text: sourceText.slice(0, 12e3), size: 17, color: "35403C" })]
    })
  );
  if (includeSignOff) {
    children.push(sectionHeading(conflicting.length > 0 ? "6. Scope Approval & Sign-Off" : "5. Scope Approval & Sign-Off"));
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
                    children: [new TextRun({ text: "CLIENT APPROVAL", bold: true, size: 15, color: "5F6D68" })]
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [new TextRun({ text: `Name: ${clientName}`, size: 18, color: "121816" })]
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [new TextRun({ text: "Signature: ___________________________", size: 18, color: "35403C" })]
                  }),
                  new Paragraph({
                    spacing: { before: 100 },
                    children: [new TextRun({ text: "Date: ___________________________", size: 18, color: "35403C" })]
                  })
                ]
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                margins: { top: 120, bottom: 120, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: "PROJECT LEAD / REVIEWER", bold: true, size: 15, color: "5F6D68" })]
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [
                      new TextRun({
                        text: `Name: ${reviewerName || authorName || "___________________________"}`,
                        size: 18,
                        color: "121816"
                      })
                    ]
                  }),
                  new Paragraph({
                    spacing: { before: 140 },
                    children: [new TextRun({ text: "Signature: ___________________________", size: 18, color: "35403C" })]
                  }),
                  new Paragraph({
                    spacing: { before: 100 },
                    children: [new TextRun({ text: `Date: ${signOffDate}`, size: 18, color: "35403C" })]
                  })
                ]
              })
            ]
          })
        ]
      })
    );
  }
  const doc = new Document({
    creator: authorName || brandName,
    title: `${title} \u2014 ${brandName}`,
    description: "Structured Project Brief",
    sections: [
      {
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `${footerNote}   \xB7   Page `, size: 15, color: "5F6D68" }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 15, color: "5F6D68" }),
                  new TextRun({ text: " of ", size: 15, color: "5F6D68" }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 15, color: "5F6D68" })
                ]
              })
            ]
          })
        },
        children
      }
    ]
  });
  return Buffer.from(await Packer.toBuffer(doc));
}

// server.ts
var __filename2 = fileURLToPath2(import.meta.url);
var __dirname2 = path3.dirname(__filename2);
function loadLocalEnvFile() {
  const envPath = path3.join(__dirname2, ".env");
  if (!fs2.existsSync(envPath)) return;
  try {
    const raw = fs2.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (val.startsWith('"') && val.endsWith('"') || val.startsWith("'") && val.endsWith("'")) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
  }
}
loadLocalEnvFile();
var PORT = Number(process.env.PORT) || 3e3;
var HOST = "0.0.0.0";
var MAX_UPLOAD_MB = Math.min(25, Math.max(1, Number(process.env.VITE_MAX_UPLOAD_MB) || 10));
var MAX_TEXT_CHARS = 3e4;
var MIN_TEXT_CHARS = 10;
var upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_MB * 1024 * 1024,
    files: 1
  }
});
var app = express();
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});
app.use(express.json({ limit: "2mb" }));
function extractExportPayload(body) {
  if (!body || typeof body !== "object") {
    return { project: null, branding: {} };
  }
  const obj = body;
  if (obj.project && typeof obj.project === "object") {
    return {
      project: obj.project,
      branding: obj.branding && typeof obj.branding === "object" ? obj.branding : {}
    };
  }
  return {
    project: obj,
    branding: obj.branding && typeof obj.branding === "object" ? obj.branding : {}
  };
}
app.get("/api/health", (_req, res) => {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const groqConfigured = isGroqConfigured();
  const ml = getMlBundle();
  res.json({
    status: "ok",
    defaultMode: "rules",
    ruleEngineAvailable: true,
    mlReady: true,
    mlSummary: {
      modelVersion: ml.modelVersion,
      statusAccuracy: ml.statusModel.metrics.accuracy,
      categoryAccuracy: ml.categoryModel.metrics.accuracy,
      templateAccuracy: ml.templateModel.metrics.accuracy,
      feedbackCount: ml.feedbackCount
    },
    aiConfigured: geminiConfigured || groqConfigured,
    imageOcrAvailable: geminiConfigured,
    parsers: ["pdf", "docx", "txt", "md", "eml", "csv"],
    pdfExport: true,
    docxExport: true,
    maxUploadMb: MAX_UPLOAD_MB
  });
});
app.get("/api/ml/status", (_req, res) => {
  try {
    res.json(getMlStatus());
  } catch (err) {
    const typed = err;
    res.status(500).json({ detail: typed?.message || "Unable to read ML model status." });
  }
});
app.post("/api/ml/train", (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const epochs = body.epochs !== void 0 ? Number(body.epochs) : void 0;
    const learningRate = body.learningRate !== void 0 ? Number(body.learningRate) : void 0;
    const l2 = body.l2 !== void 0 ? Number(body.l2) : void 0;
    if (epochs !== void 0 && (!Number.isFinite(epochs) || epochs < 10 || epochs > 120)) {
      res.status(400).json({ detail: "Epochs must be a number between 10 and 120." });
      return;
    }
    if (learningRate !== void 0 && (!Number.isFinite(learningRate) || learningRate < 0.05 || learningRate > 2.5)) {
      res.status(400).json({ detail: "Learning rate must be between 0.05 and 2.5." });
      return;
    }
    if (l2 !== void 0 && (!Number.isFinite(l2) || l2 < 1e-5 || l2 > 0.05)) {
      res.status(400).json({ detail: "L2 regularization must be between 0.00001 and 0.05." });
      return;
    }
    trainAndPersistModels({ epochs, learningRate, l2 }, true);
    res.json(getMlStatus());
  } catch (err) {
    const typed = err;
    res.status(500).json({ detail: typed?.message || "Model training failed." });
  }
});
app.post("/api/ml/predict", (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (text.length < 4) {
      res.status(400).json({ detail: "Enter at least 4 characters to classify." });
      return;
    }
    const safeText2 = text.slice(0, 2e3);
    const requirement = predictSentence(safeText2);
    const template = predictTemplate(safeText2);
    res.json({ requirement, template });
  } catch (err) {
    const typed = err;
    res.status(500).json({ detail: typed?.message || "Prediction failed." });
  }
});
app.post("/api/ml/predict-template", (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (text.length < 15) {
      res.json({ templateId: "general", confidence: 0, scores: {}, topSignals: [] });
      return;
    }
    res.json(predictTemplate(text.slice(0, 4e3)));
  } catch (err) {
    const typed = err;
    res.status(500).json({ detail: typed?.message || "Template detection failed." });
  }
});
app.post("/api/ml/feedback", (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const status = typeof body.status === "string" ? body.status.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const updated = recordMlFeedback({ text, status, category });
    res.json(updated);
  } catch (err) {
    const typed = err;
    res.status(typed?.status || 500).json({
      detail: typed?.message || "Could not save training feedback."
    });
  }
});
app.delete("/api/ml/feedback", (_req, res) => {
  try {
    res.json(resetMlFeedback());
  } catch (err) {
    const typed = err;
    res.status(500).json({ detail: typed?.message || "Could not reset training feedback." });
  }
});
app.post("/api/inputs/extract", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({
        detail: "Please attach a .pdf, .docx, .txt, .md, .eml, .csv, or screenshot image."
      });
      return;
    }
    const result = await extractDocumentText(req.file);
    res.json(result);
  } catch (err) {
    const typed = err;
    res.status(typed?.status || 500).json({
      ...typed?.code ? { code: typed.code } : {},
      detail: typed?.message || "Unable to extract text from this document."
    });
  }
});
app.post("/api/inputs/ocr", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ detail: "Please attach a PNG, JPG, or WebP screenshot." });
      return;
    }
    const result = await extractImageTextWithGemini(req.file);
    res.json(result);
  } catch (err) {
    const typed = err;
    res.status(typed?.status || 500).json({
      ...typed?.code ? { code: typed.code } : {},
      detail: typed?.message || "Unable to read text from this image."
    });
  }
});
app.post("/api/analysis/run", async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const sourceText = typeof body.sourceText === "string" ? body.sourceText.trim() : "";
    const validModes = /* @__PURE__ */ new Set(["rules", "ai", "groq", "gemini"]);
    if (body.mode !== void 0 && !validModes.has(String(body.mode))) {
      res.status(400).json({
        detail: 'Invalid analysis mode. Choose "rules" or "ai".'
      });
      return;
    }
    const rawMode = String(body.mode || "rules");
    const useAi = rawMode === "ai" || rawMode === "groq" || rawMode === "gemini";
    if (sourceText.length < MIN_TEXT_CHARS) {
      res.status(400).json({
        detail: `Please provide at least ${MIN_TEXT_CHARS} characters of client request text.`
      });
      return;
    }
    if (sourceText.length > MAX_TEXT_CHARS) {
      res.status(400).json({
        detail: `Request text exceeds the ${MAX_TEXT_CHARS.toLocaleString()}-character limit.`
      });
      return;
    }
    const title = typeof body.title === "string" ? body.title.slice(0, 120) : "";
    const clientName = typeof body.clientName === "string" ? body.clientName.slice(0, 120) : "";
    const allowedInputTypes = /* @__PURE__ */ new Set(["text", "pdf", "docx", "image", "multi"]);
    const inputType = allowedInputTypes.has(String(body.inputType)) ? String(body.inputType) : "text";
    const fileName = typeof body.fileName === "string" ? body.fileName.slice(0, 180) : null;
    const templateId = normalizeTemplateId(body.templateId);
    const commonInput = { sourceText, title, clientName, inputType, fileName, templateId };
    if (!useAi) {
      res.json(analyzeRequestWithRules(commonInput));
      return;
    }
    const providers = [];
    if (rawMode === "gemini") {
      if (process.env.GEMINI_API_KEY?.trim()) providers.push("gemini");
      if (isGroqConfigured()) providers.push("groq");
    } else {
      if (isGroqConfigured()) providers.push("groq");
      if (process.env.GEMINI_API_KEY?.trim()) providers.push("gemini");
    }
    for (const provider of providers) {
      try {
        const result = provider === "groq" ? await analyzeRequestWithGroq(commonInput) : await analyzeRequestWithGemini(commonInput);
        res.json({
          ...result,
          analysisSource: "smart-ai"
        });
        return;
      } catch (providerErr) {
        console.warn(
          `AI provider ${provider} failed, trying fallback:`,
          providerErr instanceof Error ? providerErr.message : providerErr
        );
      }
    }
    const fallbackProject = analyzeRequestWithRules(commonInput);
    res.json({
      ...fallbackProject,
      usedFallback: true,
      fallbackNote: providers.length === 0 ? "Smart AI is not configured on the server yet, so BriefReady ran the Built-in engine." : "Smart AI was temporarily unavailable, so BriefReady completed this review using the Built-in engine."
    });
  } catch (err) {
    const typed = err;
    res.status(typed?.status || 500).json({
      ...typed?.code ? { code: typed.code } : {},
      detail: typed?.message || "Analysis failed. Please try again."
    });
  }
});
app.post("/api/analysis/match-replies", async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const replyText = typeof body.replyText === "string" ? body.replyText.trim() : "";
    const rawQuestions = Array.isArray(body.questions) ? body.questions : [];
    const questions = rawQuestions.filter((q) => Boolean(q && typeof q === "object")).map((q) => ({
      id: String(q.id || ""),
      question: String(q.question || "").slice(0, 400),
      reason: typeof q.reason === "string" ? q.reason.slice(0, 240) : ""
    })).filter((q) => q.id && q.question);
    if (replyText.length < 3) {
      res.status(400).json({ detail: "Paste the client reply message before matching." });
      return;
    }
    if (questions.length === 0) {
      res.status(400).json({ detail: "There are no open questions to match against." });
      return;
    }
    const rawMode = String(body.mode || "rules");
    const useAi = rawMode === "ai" || rawMode === "groq" || rawMode === "gemini";
    let hadConfiguredProvider = false;
    if (useAi) {
      const providers = [];
      if (isGroqConfigured()) providers.push("groq");
      if (process.env.GEMINI_API_KEY?.trim()) providers.push("gemini");
      hadConfiguredProvider = providers.length > 0;
      for (const provider of providers) {
        try {
          const matches2 = await matchRepliesWithAI(
            replyText.slice(0, MAX_TEXT_CHARS),
            questions,
            provider
          );
          res.json({ matches: matches2, engine: "Smart AI", usedFallback: false });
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
      engine: "Built-in Engine",
      usedFallback: useAi,
      ...useAi ? {
        fallbackNote: hadConfiguredProvider ? "Smart AI was temporarily unavailable, so replies were matched with the Built-in engine." : "Smart AI is not configured yet, so replies were matched with the Built-in engine."
      } : {}
    });
  } catch (err) {
    const typed = err;
    res.status(typed?.status || 500).json({
      ...typed?.code ? { code: typed.code } : {},
      detail: typed?.message || "Could not match client reply."
    });
  }
});
async function handlePdfExport(req, res) {
  try {
    const { project, branding } = extractExportPayload(req.body);
    if (!project || typeof project.title !== "string" || !project.title.trim()) {
      res.status(400).json({ detail: "Invalid project brief payload for PDF export." });
      return;
    }
    const pdfBuffer = await buildBriefPdfBuffer(project, branding);
    const filename = `${slugifyFilename(project.title)}-brief.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", String(pdfBuffer.length));
    res.send(pdfBuffer);
  } catch (err) {
    const typed = err;
    res.status(500).json({
      detail: typed?.message || "Failed to generate downloadable PDF."
    });
  }
}
async function handleDocxExport(req, res) {
  try {
    const { project, branding } = extractExportPayload(req.body);
    if (!project || typeof project.title !== "string" || !project.title.trim()) {
      res.status(400).json({ detail: "Invalid project brief payload for DOCX export." });
      return;
    }
    const docxBuffer = await buildBriefDocxBuffer(project, branding);
    const filename = `${slugifyFilename(project.title)}-brief.docx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", String(docxBuffer.length));
    res.send(docxBuffer);
  } catch (err) {
    const typed = err;
    res.status(500).json({
      detail: typed?.message || "Failed to generate downloadable Word document."
    });
  }
}
app.post("/api/export/pdf", handlePdfExport);
app.post("/api/projects/:id/export/pdf", handlePdfExport);
app.post("/api/export/docx", handleDocxExport);
app.post("/api/projects/:id/export/docx", handleDocxExport);
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ detail: `File exceeds the maximum allowed size of ${MAX_UPLOAD_MB} MB.` });
      return;
    }
    res.status(400).json({ detail: err.message });
    return;
  }
  const typed = err;
  if (typed?.type === "entity.parse.failed") {
    res.status(400).json({ detail: "Malformed JSON request body." });
    return;
  }
  res.status(500).json({ detail: "Unexpected server error." });
});
async function startServer() {
  const frontendRoot = path3.resolve(__dirname2, "briefready-frontend");
  const distDir = path3.join(frontendRoot, "dist");
  if (process.env.NODE_ENV === "production") {
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path3.join(distDir, "index.html"));
    });
  } else {
    let viteModule;
    try {
      viteModule = await import("vite");
    } catch {
      const workspaceViteEntry = pathToFileURL(
        path3.join(frontendRoot, "node_modules", "vite", "dist", "node", "index.js")
      ).href;
      viteModule = await import(workspaceViteEntry);
    }
    const { createServer: createViteServer } = viteModule;
    const vite = await createViteServer({
      root: frontendRoot,
      configFile: path3.join(frontendRoot, "vite.config.js"),
      server: {
        middlewareMode: true,
        host: HOST,
        port: PORT,
        allowedHosts: true
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, HOST, () => {
    console.log(`BriefReady server listening on http://${HOST}:${PORT}`);
  });
}
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection in BriefReady server:", reason);
});
var server_default = app;
if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error("Failed to start BriefReady server:", err);
    process.exit(1);
  });
}
export {
  server_default as default
};
