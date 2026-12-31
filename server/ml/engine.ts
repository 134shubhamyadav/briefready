import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  predictSoftmaxModel,
  trainSoftmaxModel,
  type ModelPrediction,
  type SerializedSoftmaxModel,
  type TrainingHyperparams,
} from './classifier.ts';
import {
  CATEGORY_LABELS,
  SEED_REQUIREMENT_EXAMPLES,
  SEED_TEMPLATE_EXAMPLES,
  STATUS_LABELS,
  TEMPLATE_LABELS,
  type ReqCategoryLabel,
  type ReqStatusLabel,
  type RequirementTrainingExample,
  type TemplateLabel,
} from './trainingData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CANDIDATE_DATA_DIRS = [
  path.resolve(__dirname, '..', 'data'),
  path.resolve(__dirname, '..', 'server', 'data'),
  path.resolve(process.cwd(), 'server', 'data'),
];
const DATA_DIR = CANDIDATE_DATA_DIRS.find((d) => fs.existsSync(d)) || CANDIDATE_DATA_DIRS[0];
const MODEL_FILE = path.resolve(DATA_DIR, 'ml-model.json');
const FEEDBACK_FILE = path.resolve(DATA_DIR, 'ml-feedback.json');
const MAX_FEEDBACK_ITEMS = 500;
const SCHEMA_VERSION = 1;

function assertInsideDataDir(targetPath: string) {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid ML data file path.');
  }
}

export interface PersistedMlBundle {
  schemaVersion: number;
  modelVersion: number;
  trainedAt: string;
  baseRequirementCount: number;
  feedbackCount: number;
  templateDatasetCount: number;
  statusModel: SerializedSoftmaxModel;
  categoryModel: SerializedSoftmaxModel;
  templateModel: SerializedSoftmaxModel;
}

export interface MlFeedbackInput {
  text: string;
  status: string;
  category: string;
  templateId?: string;
}

export interface MlPublicModelSummary {
  name: string;
  classes: string[];
  vocabSize: number;
  hyperparams: {
    epochs: number;
    learningRate: number;
    l2: number;
  };
  metrics: SerializedSoftmaxModel['metrics'];
  lossCurve: SerializedSoftmaxModel['lossCurve'];
  topFeatures: SerializedSoftmaxModel['topFeatures'];
}

export interface MlStatusResponse {
  ready: boolean;
  schemaVersion: number;
  modelVersion: number;
  trainedAt: string;
  baseRequirementCount: number;
  feedbackCount: number;
  templateDatasetCount: number;
  recentFeedback: Array<{
    text: string;
    status: ReqStatusLabel;
    category: ReqCategoryLabel;
    createdAt: string;
  }>;
  models: {
    status: MlPublicModelSummary;
    category: MlPublicModelSummary;
    template: MlPublicModelSummary;
  };
}

let cachedBundle: PersistedMlBundle | null = null;
let cachedFeedback: RequirementTrainingExample[] | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeJsonAtomic(filePath: string, data: unknown) {
  assertInsideDataDir(filePath);
  ensureDataDir();
  const tmpPath = path.resolve(DATA_DIR, `${path.basename(filePath)}.${process.pid}.tmp`);
  assertInsideDataDir(tmpPath);
  fs.writeFileSync(tmpPath, JSON.stringify(data), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function loadFeedback(): RequirementTrainingExample[] {
  if (cachedFeedback) return cachedFeedback;
  try {
    assertInsideDataDir(FEEDBACK_FILE);
    if (!fs.existsSync(FEEDBACK_FILE)) {
      cachedFeedback = [];
      return cachedFeedback;
    }
    const raw = JSON.parse(fs.readFileSync(FEEDBACK_FILE, 'utf8'));
    if (!Array.isArray(raw)) {
      cachedFeedback = [];
      return cachedFeedback;
    }
    const statusSet = new Set<string>(STATUS_LABELS);
    const catSet = new Set<string>(CATEGORY_LABELS);
    cachedFeedback = raw
      .filter(
        (item): item is RequirementTrainingExample =>
          Boolean(item) &&
          typeof item.text === 'string' &&
          item.text.trim().length >= 4 &&
          statusSet.has(item.status) &&
          catSet.has(item.category)
      )
      .slice(-MAX_FEEDBACK_ITEMS);
    return cachedFeedback;
  } catch {
    cachedFeedback = [];
    return cachedFeedback;
  }
}

function saveFeedback(items: RequirementTrainingExample[]) {
  const bounded = items.slice(-MAX_FEEDBACK_ITEMS);
  cachedFeedback = bounded;
  writeJsonAtomic(FEEDBACK_FILE, bounded);
}

function summarizeModel(model: SerializedSoftmaxModel): MlPublicModelSummary {
  return {
    name: model.name,
    classes: model.classes,
    vocabSize: model.vectorizer.idf.length,
    hyperparams: model.hyperparams,
    metrics: model.metrics,
    lossCurve: model.lossCurve,
    topFeatures: model.topFeatures,
  };
}

export function trainAndPersistModels(
  options: TrainingHyperparams = {},
  persist = true
): PersistedMlBundle {
  const feedback = loadFeedback();
  const prevVersion = cachedBundle?.modelVersion || 0;

  // Give user feedback samples slight extra weight (2x) so real corrections steer the model noticeably
  const combinedRequirements: Array<{ text: string; status: string; category: string }> = [
    ...SEED_REQUIREMENT_EXAMPLES,
    ...feedback,
    ...feedback,
  ];

  const statusModel = trainSoftmaxModel(
    'Requirement Status Classifier',
    STATUS_LABELS,
    combinedRequirements.map((ex) => ({ text: ex.text, label: ex.status })),
    options,
    42,
    'status'
  );

  const categoryModel = trainSoftmaxModel(
    'Requirement Category Classifier',
    CATEGORY_LABELS,
    combinedRequirements.map((ex) => ({ text: ex.text, label: ex.category })),
    options,
    108,
    'category'
  );

  const templateModel = trainSoftmaxModel(
    'Project Template Classifier',
    TEMPLATE_LABELS,
    SEED_TEMPLATE_EXAMPLES.map((ex) => ({ text: ex.text, label: ex.templateId })),
    {
      epochs: options.epochs ?? 45,
      learningRate: options.learningRate ?? 0.9,
      l2: options.l2 ?? 0.0006,
    },
    256,
    'template'
  );

  const bundle: PersistedMlBundle = {
    schemaVersion: SCHEMA_VERSION,
    modelVersion: prevVersion + 1,
    trainedAt: new Date().toISOString(),
    baseRequirementCount: SEED_REQUIREMENT_EXAMPLES.length,
    feedbackCount: feedback.length,
    templateDatasetCount: SEED_TEMPLATE_EXAMPLES.length,
    statusModel,
    categoryModel,
    templateModel,
  };

  cachedBundle = bundle;
  if (persist) {
    try {
      writeJsonAtomic(MODEL_FILE, bundle);
    } catch {
      // Keep model active in memory even if filesystem is read-only
    }
  }
  return bundle;
}

export function getMlBundle(): PersistedMlBundle {
  if (cachedBundle) return cachedBundle;
  try {
    assertInsideDataDir(MODEL_FILE);
    if (fs.existsSync(MODEL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MODEL_FILE, 'utf8')) as PersistedMlBundle;
      if (
        parsed &&
        parsed.schemaVersion === SCHEMA_VERSION &&
        parsed.statusModel?.weights?.length &&
        parsed.categoryModel?.weights?.length &&
        parsed.templateModel?.weights?.length
      ) {
        cachedBundle = parsed;
        return cachedBundle;
      }
    }
  } catch {
    // Fall through to clean retrain
  }
  return trainAndPersistModels();
}

export function getMlStatus(): MlStatusResponse {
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
      createdAt: item.createdAt || bundle.trainedAt,
    })),
    models: {
      status: summarizeModel(bundle.statusModel),
      category: summarizeModel(bundle.categoryModel),
      template: summarizeModel(bundle.templateModel),
    },
  };
}

export interface SentencePrediction {
  status: ReqStatusLabel;
  statusConfidence: number;
  statusProbs: Record<string, number>;
  category: ReqCategoryLabel;
  categoryConfidence: number;
  categoryProbs: Record<string, number>;
  topSignals: Array<{ term: string; weight: number }>;
  modelVersion: number;
}

export function predictSentence(text: string): SentencePrediction {
  const bundle = getMlBundle();
  const statusPred: ModelPrediction = predictSoftmaxModel(bundle.statusModel, text);
  const catPred: ModelPrediction = predictSoftmaxModel(bundle.categoryModel, text);

  return {
    status: statusPred.label as ReqStatusLabel,
    statusConfidence: statusPred.confidence,
    statusProbs: statusPred.probabilities,
    category: catPred.label as ReqCategoryLabel,
    categoryConfidence: catPred.confidence,
    categoryProbs: catPred.probabilities,
    topSignals: statusPred.topSignals,
    modelVersion: bundle.modelVersion,
  };
}

export function predictTemplate(text: string): {
  templateId: TemplateLabel;
  confidence: number;
  scores: Record<string, number>;
  topSignals: Array<{ term: string; weight: number }>;
  modelVersion: number;
} {
  const bundle = getMlBundle();
  const pred = predictSoftmaxModel(bundle.templateModel, text);
  return {
    templateId: pred.label as TemplateLabel,
    confidence: pred.confidence,
    scores: pred.probabilities,
    topSignals: pred.topSignals,
    modelVersion: bundle.modelVersion,
  };
}

export function recordMlFeedback(input: MlFeedbackInput): MlStatusResponse {
  const text = String(input.text || '').trim().slice(0, 500);
  if (text.length < 4) {
    const err = new Error('Feedback text must be at least 4 characters.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const statusSet = new Set<string>(STATUS_LABELS);
  const catSet = new Set<string>(CATEGORY_LABELS);
  if (!statusSet.has(input.status)) {
    const err = new Error('Invalid status label for feedback.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }
  if (!catSet.has(input.category)) {
    const err = new Error('Invalid category label for feedback.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const current = loadFeedback();
  const normalized = text.toLowerCase();
  const existingIdx = current.findIndex((item) => item.text.toLowerCase() === normalized);
  const entry: RequirementTrainingExample = {
    text,
    status: input.status as ReqStatusLabel,
    category: input.category as ReqCategoryLabel,
    source: 'feedback',
    createdAt: new Date().toISOString(),
  };

  const next = existingIdx >= 0
    ? current.map((item, i) => (i === existingIdx ? entry : item))
    : [...current, entry];

  saveFeedback(next);
  trainAndPersistModels();
  return getMlStatus();
}

export function resetMlFeedback(): MlStatusResponse {
  saveFeedback([]);
  trainAndPersistModels();
  return getMlStatus();
}
