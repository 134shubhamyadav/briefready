/**
 * Lightweight, zero-dependency statistical NLP & ML pipeline:
 *  - Domain-aware tokenizer with semantic pattern normalization
 *  - Sublinear TF-IDF vectorizer with unigrams, bigrams & L2 normalization
 *  - Regularized Multinomial Logistic Regression (Softmax SGD)
 *  - Seeded stratified 80/20 hold-out evaluation (Accuracy, Macro F1,
 *    per-class Precision/Recall/F1, Confusion Matrix, loss curve)
 */

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'in', 'on', 'at', 'of', 'to', 'for', 'with', 'by', 'from', 'as', 'into',
  'that', 'this', 'these', 'those', 'it', 'its', 'and', 'or', 'if', 'so',
  'we', 'our', 'us', 'you', 'your', 'they', 'their', 'them', 'me', 'my',
  'do', 'does', 'did', 'have', 'has', 'had', 'am', 'i', 'he', 'she',
]);

const NEGATION_RE = /\b(no|not|never|without|zero|none|nor|don't|dont|cannot|can't|won't|neither)\b/i;
const VAGUE_RE =
  /\b(modern|sleek|clean|minimal|simple|nice|cool|awesome|great|amazing|premium|eye-catching|user-friendly|intuitive|seamless|effortless|fast|quick|quickly|asap|affordable|cheap|reasonable|tight|maybe|perhaps|possibly|probably|roughly|around|some|stuff|things|etc|later|eventually|like|similar|scalable|future-proof|flexible|polished|fresh|bold)\b/i;
const CONTRAST_RE = /\b(but|however|yet|although|though|while|still|plus|also)\b/i;
const CURRENCY_RE = /([$€£₹]\s?\d[\d,.]*|\b\d[\d,.]*\s*(?:usd|eur|gbp|inr|dollars?|euros?|rupees?|k)\b|\b(?:usd|eur|gbp|inr)\s?\d[\d,.]*)/gi;
const DATE_RE =
  /\b(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s*\d{4})?|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*(?:\s+\d{4})?|tomorrow|today|friday|monday|tuesday|wednesday|thursday|saturday|sunday)\b/gi;
const DURATION_RE = /\b\d+\s*(?:hours?|days?|weeks?|months?|quarters?|years?)\b/gi;
const PAGE_COUNT_RE = /\b\d+\s*[- ]?pages?\b|\b\d+\s*(?:slides?|screens?|rounds?|skus?|posts?|concepts?)\b/gi;
const URL_RE = /https?:\/\/\S+/gi;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

const MISSING_CUE_RE =
  /\b(missing|unspecified|undecided|not\s+(?:provided|stated|defined|specified|mentioned|attached|supplied|agreed|settled|confirmed)|haven't|has\s+not|have\s+not|omitted|to\s+be\s+confirmed|tbc|tbd|unclear\s+who|still\s+to\s+be|no\s+mention\s+of|no\s+brand\s+assets|no\s+launch\s+deadline|remains?\s+undecided)\b/i;

// Domain semantic signals to reduce sparsity for 8-way category classification
const DOMAIN_SIGNALS: Array<[string, RegExp]> = [
  ['__dom_date__', /\b(deadline|launch|due|schedule|scheduled|milestone|kickoff|week|weeks|month|months|day|days|tomorrow|friday|monday|quarter|timeline|release|submit|submitted|before|window|delivery\s+date|date)\b/i],
  ['__dom_constraint__', /\b(budget|cost|costs|price|pricing|cap|capped|fixed|total|usd|inr|eur|gbp|dollars?|euros?|rupees?|gdpr|wcag|compliance|compliant|license|licenses|revision|revisions|rounds?|browser|browsers|width|shipping|tax|fee|fees|limit|maximum|warranty|policy|courier|regions?|cheap|affordable|tight|free)\b/i],
  ['__dom_resp__', /\b(owner|ownership|responsible|responsibility|provide|provides|supply|supplies|handles?|manage|manages|sign[\s-]?off|approve|approves|review|reviews|advisor|faculty|agency|developer|founder|client\s+will|our\s+team|marketing\s+team|account\s+ownership|maintenance|sla|post[\s-]?launch)\b/i],
  ['__dom_content__', /\b(copy|text|wording|photos?|photography|images?|skus?|descriptions?|testimonials?|headshots?|videos?|blog\s+posts?|migrate|translate|language|colors?|palette|typography|assets?|logo\s+files?|brand\s+book|brand\s+colors|placeholder|illustrations?)\b/i],
  ['__dom_tech__', /\b(react|typescript|tailwind|node|python|django|aws|s3|postgresql|postgres|database|sql|mongodb|firebase|api|rest|webhook|webhooks|stripe|razorpay|paypal|sso|oauth|authentication|auth|ssl|dns|hosting|domain|stack|backend|frontend|server|offline|sync|third[\s-]?party|analytics|tracking|gateway|currencies|migration|wordpress|cms|ios|android|flutter|native)\b/i],
  ['__dom_done__', /\b(accepted|acceptance|criteria|done\s+means|complete\s+when|handover|lighthouse|bugs?|unit\s+tests?|rubric|evaluation|grading|success\s+metric|metrics?|sign[\s-]?off\s+owner|convert|boost\s+sales|impress|audit|pass|verified|training\s+call|documentation|repo\s+transfer|feels\s+right|p1)\b/i],
  ['__dom_deliverable__', /\b(website|site|landing\s+page|page|pages|sitemap|prototype|figma|logo|wordmark|mark|brand\s+guidelines|pitch\s+deck|slides?|portal|store|storefront|app|source\s+files?|svg|png|pdf|brochure|redesign|template|templates|kit|deliver|build\s+a|create\s+a|design\s+a)\b/i],
  ['__dom_feature__', /\b(users?\s+can|login|sign\s+in|password|cart|checkout|promo|filter|filters|search|searchable|faq|contact\s+form|reminders?|notifications?|dashboard|dashboards|roles?|permissions?|upload|uploads|export|csv|editing|profiles?|order\s+history|wishlist|recommendations?|chatbot|accordion|booking|appointments?|mode|caching)\b/i],
  ['__dom_conflict_scope__', /\b(static|one[\s-]?page|no\s+backend|no\s+database|read[\s-]?only|offline[\s-]?only|anonymous|no\s+login|no\s+redesign|zero\s+budget|free\s+tools|zero\s+content|no\s+changes|do\s+not\s+collect|do\s+not\s+use|without\s+login)\b/i],
  ['__dom_conflict_opp__', /\b(accounts?|checkout|e[\s-]?commerce|order\s+history|profiles?|real[\s-]?time|live\s+sync|inline\s+editing|admin\s+panels?|role[\s-]?based|stripe|salesforce|twilio|google\s+maps|custom\s+payment|member\s+portal|lms|transformed|flexible|approved\s+copy|phone\s+verification|shipping\s+addresses|next\s+month|next\s+quarter|full\s+automated)\b/i],
];

export type FeatureProfile = 'status' | 'category' | 'template';

export function tokenizeForMl(rawText: string, profile: FeatureProfile = 'category'): string[] {
  const original = rawText || '';
  const normalized = original
    .toLowerCase()
    .replace(URL_RE, ' __url__ ')
    .replace(EMAIL_RE, ' __email__ ')
    .replace(CURRENCY_RE, ' __currency__ ')
    .replace(DATE_RE, ' __date__ ')
    .replace(DURATION_RE, ' __duration__ ')
    .replace(PAGE_COUNT_RE, ' __count_unit__ ')
    .replace(/\b\d+(?:\.\d+)?%?\b/g, ' __num__ ')
    .replace(/[^a-z0-9_\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return [];

  const rawWords = normalized.split(' ').filter((w) => w.length >= 2);
  const unigrams = rawWords.filter((w) => !STOP_WORDS.has(w) || w === 'no' || w === 'not' || w === 'but' || w === 'yet');

  const features: string[] = [...unigrams];

  // Bigrams capture phrases like "no backend", "not defined", "fixed budget", "user accounts"
  for (let i = 0; i < rawWords.length - 1; i++) {
    const a = rawWords[i];
    const b = rawWords[i + 1];
    if (STOP_WORDS.has(a) && STOP_WORDS.has(b)) continue;
    features.push(`${a}_${b}`);
  }

  if (profile === 'status') {
    const hasNeg = NEGATION_RE.test(original);
    const hasContrast = CONTRAST_RE.test(original);
    if (hasNeg) features.push('__sig_negation__');
    if (VAGUE_RE.test(original)) features.push('__sig_vague__');
    if (hasContrast) features.push('__sig_contrast__');
    if (hasNeg && hasContrast) features.push('__sig_conflict_pair__');
    if (MISSING_CUE_RE.test(original)) features.push('__sig_missing_cue__');
    if (/\?$/.test(original.trim())) features.push('__sig_question__');

    const hasScopeLimit = DOMAIN_SIGNALS[8][1].test(original);
    const hasScopeHeavy = DOMAIN_SIGNALS[9][1].test(original);
    if (hasScopeLimit && hasScopeHeavy) {
      features.push('__sig_scope_clash__');
      features.push('__sig_scope_clash__');
    }
  } else if (profile === 'category') {
    for (let i = 0; i < 8; i++) {
      const [token, re] = DOMAIN_SIGNALS[i];
      if (re.test(original)) features.push(token);
    }
  }

  return features;
}

export interface SerializedTfIdfVectorizer {
  vocab: Record<string, number>;
  idf: number[];
  docCount: number;
  profile: FeatureProfile;
}

export interface SerializedSoftmaxModel {
  name: string;
  featureProfile: FeatureProfile;
  classes: string[];
  vectorizer: SerializedTfIdfVectorizer;
  weights: number[][]; // [classIdx][featureIdx]
  biases: number[]; // [classIdx]
  hyperparams: {
    epochs: number;
    learningRate: number;
    l2: number;
  };
  metrics: EvaluationMetrics;
  lossCurve: Array<{ epoch: number; loss: number }>;
  topFeatures: Record<string, Array<{ term: string; weight: number }>>;
}

export interface ClassMetrics {
  label: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface EvaluationMetrics {
  accuracy: number;
  macroF1: number;
  totalSamples: number;
  trainSplitSize: number;
  testSplitSize: number;
  perClass: ClassMetrics[];
  confusionMatrix: number[][]; // [trueIdx][predIdx]
  labels: string[];
}

export interface TrainingHyperparams {
  epochs?: number;
  learningRate?: number;
  l2?: number;
}

function createSeededRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function fitVectorizer(docs: string[], profile: FeatureProfile = 'category'): SerializedTfIdfVectorizer {
  const df = new Map<string, number>();
  const docCount = docs.length;

  for (const text of docs) {
    const unique = new Set(tokenizeForMl(text, profile));
    for (const tok of unique) {
      df.set(tok, (df.get(tok) || 0) + 1);
    }
  }

  const vocab: Record<string, number> = {};
  const idf: number[] = [];
  let idx = 0;

  for (const [term, count] of df.entries()) {
    if (idx >= 5000) break;
    vocab[term] = idx;
    idf.push(Math.log((1 + docCount) / (1 + count)) + 1);
    idx += 1;
  }

  return { vocab, idf, docCount, profile };
}

function vectorizeSparse(
  text: string,
  vec: SerializedTfIdfVectorizer
): Array<[number, number]> {
  const tokens = tokenizeForMl(text, vec.profile || 'category');
  if (tokens.length === 0) return [];

  const counts = new Map<number, number>();
  for (const tok of tokens) {
    const id = vec.vocab[tok];
    if (id === undefined) continue;
    counts.set(id, (counts.get(id) || 0) + 1);
  }

  if (counts.size === 0) return [];

  const entries: Array<[number, number]> = [];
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

function softmax(logits: number[]): number[] {
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > maxVal) maxVal = logits[i];
  }
  const exps = new Array<number>(logits.length);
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

function fitSoftmaxWeights(
  samples: Array<{ sparse: Array<[number, number]>; labelIdx: number }>,
  numClasses: number,
  vocabSize: number,
  epochs: number,
  learningRate: number,
  l2: number,
  seed: number
): { weights: number[][]; biases: number[]; lossCurve: Array<{ epoch: number; loss: number }> } {
  const weights: number[][] = Array.from({ length: numClasses }, () => new Array<number>(vocabSize).fill(0));
  const biases = new Array<number>(numClasses).fill(0);
  const rng = createSeededRng(seed);
  const indices = samples.map((_, i) => i);
  const lossCurve: Array<{ epoch: number; loss: number }> = [];

  for (let epoch = 1; epoch <= epochs; epoch++) {
    shuffleInPlace(indices, rng);
    // Gentle cosine-like learning rate decay for smooth convergence
    const lr = learningRate * (1 - 0.55 * ((epoch - 1) / Math.max(1, epochs)));
    let totalLoss = 0;

    for (const sampleIdx of indices) {
      const { sparse, labelIdx } = samples[sampleIdx];
      const logits = new Array<number>(numClasses);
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

function predictFromWeights(
  sparse: Array<[number, number]>,
  weights: number[][],
  biases: number[]
): number[] {
  const numClasses = biases.length;
  const logits = new Array<number>(numClasses);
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

function stratifiedSplit<T>(
  items: Array<{ text: string; label: string }>,
  testRatio: number,
  seed: number
): {
  train: Array<{ text: string; label: string }>;
  test: Array<{ text: string; label: string }>;
} {
  const rng = createSeededRng(seed);
  const byLabel = new Map<string, Array<{ text: string; label: string }>>();
  for (const item of items) {
    const arr = byLabel.get(item.label) || [];
    arr.push(item);
    byLabel.set(item.label, arr);
  }

  const train: Array<{ text: string; label: string }> = [];
  const test: Array<{ text: string; label: string }> = [];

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

function computeEvaluationMetrics(
  classes: string[],
  yTrue: number[],
  yPred: number[],
  totalSamples: number,
  trainSplitSize: number
): EvaluationMetrics {
  const k = classes.length;
  const confusionMatrix: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  let correct = 0;

  for (let i = 0; i < yTrue.length; i++) {
    const t = yTrue[i];
    const p = yPred[i];
    confusionMatrix[t][p] += 1;
    if (t === p) correct += 1;
  }

  const perClass: ClassMetrics[] = [];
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
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    if (support > 0) {
      f1Sum += f1;
      activeClasses += 1;
    }
    perClass.push({
      label: classes[c],
      precision: Number(precision.toFixed(3)),
      recall: Number(recall.toFixed(3)),
      f1: Number(f1.toFixed(3)),
      support,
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
    labels: classes,
  };
}

const PRETTY_SIGNALS: Record<string, string> = {
  __currency__: 'currency amount',
  __date__: 'date reference',
  __duration__: 'duration',
  __count_unit__: 'numbered deliverable',
  __num__: 'numeric target',
  __url__: 'URL',
  __email__: 'email',
  __sig_negation__: 'negation cue',
  __sig_vague__: 'vague wording',
  __sig_contrast__: 'contrast clause',
  __sig_conflict_pair__: 'negation + contrast',
  __sig_missing_cue__: 'missing-decision cue',
  __sig_question__: 'question mark',
};

function extractTopFeatures(
  classes: string[],
  vocab: Record<string, number>,
  weights: number[][],
  topN = 6
): Record<string, Array<{ term: string; weight: number }>> {
  const indexToTerm: string[] = [];
  for (const [term, id] of Object.entries(vocab)) {
    indexToTerm[id] = term;
  }

  const out: Record<string, Array<{ term: string; weight: number }>> = {};
  for (let c = 0; c < classes.length; c++) {
    const scored: Array<{ term: string; weight: number }> = [];
    const row = weights[c];
    for (let i = 0; i < row.length; i++) {
      if (row[i] <= 0.05) continue;
      const raw = indexToTerm[i];
      if (!raw) continue;
      const display = PRETTY_SIGNALS[raw] || raw.replace(/_/g, ' ');
      scored.push({ term: display, weight: Number(row[i].toFixed(3)) });
    }
    scored.sort((a, b) => b.weight - a.weight);
    out[classes[c]] = scored.slice(0, topN);
  }
  return out;
}

export function trainSoftmaxModel(
  name: string,
  classes: string[],
  examples: Array<{ text: string; label: string }>,
  options: TrainingHyperparams = {},
  seed = 42,
  featureProfile: FeatureProfile = 'category'
): SerializedSoftmaxModel {
  const epochs = Math.min(120, Math.max(10, Math.round(options.epochs ?? 45)));
  const learningRate = Math.min(2.5, Math.max(0.05, Number(options.learningRate ?? 0.9)));
  const l2 = Math.min(0.05, Math.max(0.00001, Number(options.l2 ?? 0.0008)));

  const classToIdx = new Map(classes.map((c, i) => [c, i]));
  const filtered = examples.filter((e) => e.text.trim().length > 0 && classToIdx.has(e.label));

  // 1. Stratified hold-out evaluation for honest, leak-free metrics
  const { train, test } = stratifiedSplit(filtered, 0.22, seed);
  const evalVec = fitVectorizer(train.map((s) => s.text), featureProfile);
  const evalTrainSamples = train.map((s) => ({
    sparse: vectorizeSparse(s.text, evalVec),
    labelIdx: classToIdx.get(s.label)!,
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

  const yTrue: number[] = [];
  const yPred: number[] = [];
  for (const sample of test) {
    const sparse = vectorizeSparse(sample.text, evalVec);
    const probs = predictFromWeights(sparse, evalFit.weights, evalFit.biases);
    let bestIdx = 0;
    for (let c = 1; c < probs.length; c++) {
      if (probs[c] > probs[bestIdx]) bestIdx = c;
    }
    yTrue.push(classToIdx.get(sample.label)!);
    yPred.push(bestIdx);
  }
  const metrics = computeEvaluationMetrics(classes, yTrue, yPred, filtered.length, train.length);

  // 2. Final production model trained on 100% of labeled examples
  const fullVec = fitVectorizer(filtered.map((s) => s.text), featureProfile);
  const fullSamples = filtered.map((s) => ({
    sparse: vectorizeSparse(s.text, fullVec),
    labelIdx: classToIdx.get(s.label)!,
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
    topFeatures: extractTopFeatures(classes, fullVec.vocab, fullFit.weights),
  };
}

export interface ModelPrediction {
  label: string;
  confidence: number; // 0..1
  probabilities: Record<string, number>;
  topSignals: Array<{ term: string; weight: number }>;
}

export function predictSoftmaxModel(model: SerializedSoftmaxModel, text: string): ModelPrediction {
  const sparse = vectorizeSparse(text, model.vectorizer);
  const probs = predictFromWeights(sparse, model.weights, model.biases);

  let bestIdx = 0;
  const probabilities: Record<string, number> = {};
  for (let c = 0; c < model.classes.length; c++) {
    const p = Number(probs[c].toFixed(4));
    probabilities[model.classes[c]] = p;
    if (probs[c] > probs[bestIdx]) bestIdx = c;
  }

  // Compute exact positive feature contributions for interpretability
  const indexToTerm: string[] = [];
  for (const [term, id] of Object.entries(model.vectorizer.vocab)) {
    indexToTerm[id] = term;
  }
  const bestRow = model.weights[bestIdx];
  const contribs: Array<{ term: string; weight: number }> = [];
  for (let k = 0; k < sparse.length; k++) {
    const [featIdx, featVal] = sparse[k];
    const contrib = bestRow[featIdx] * featVal;
    if (contrib > 0.04) {
      const raw = indexToTerm[featIdx];
      if (raw) {
        contribs.push({
          term: PRETTY_SIGNALS[raw] || raw.replace(/_/g, ' '),
          weight: Number(contrib.toFixed(3)),
        });
      }
    }
  }
  contribs.sort((a, b) => b.weight - a.weight);

  return {
    label: model.classes[bestIdx],
    confidence: Number(probs[bestIdx].toFixed(4)),
    probabilities,
    topSignals: contribs.slice(0, 5),
  };
}

/**
 * Computes TF-IDF cosine similarity between two sets of documents/strings.
 * Used by the reply matcher to rank open questions semantically without API keys.
 */
export function buildTfIdfSimilarityMatrix(queries: string[], documents: string[]): number[][] {
  const allDocs = [...queries, ...documents];
  if (allDocs.length === 0) return [];
  const vec = fitVectorizer(allDocs);
  const qVecs = queries.map((q) => new Map(vectorizeSparse(q, vec)));
  const dVecs = documents.map((d) => new Map(vectorizeSparse(d, vec)));

  return qVecs.map((qv) =>
    dVecs.map((dv) => {
      if (qv.size === 0 || dv.size === 0) return 0;
      let dot = 0;
      for (const [id, val] of qv.entries()) {
        const other = dv.get(id);
        if (other !== undefined) dot += val * other;
      }
      return Number(dot.toFixed(4));
    })
  );
}
