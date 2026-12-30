import assert from 'node:assert/strict';
import { analyzeRequestWithRules } from '../ruleEngine.ts';
import { matchRepliesWithRules } from '../replyMatcher.ts';
import { buildBriefPdfBuffer } from '../pdf.ts';
import { buildBriefDocxBuffer } from '../docx.ts';
import { extractDocumentText } from '../extract.ts';
import { redactPiiText } from '../../briefready-frontend/src/utils/piiRedactor.js';
import { computeRiskInsights, createRevisionSnapshot, computeProjectDiff } from '../../briefready-frontend/src/utils/briefInsights.js';
import { buildShareClarificationUrl, parseShareClarificationHash } from '../../briefready-frontend/src/utils/shareCodec.js';
import {
  getMlStatus,
  predictSentence,
  predictTemplate,
  trainAndPersistModels,
} from '../ml/engine.ts';
import { buildTfIdfSimilarityMatrix } from '../ml/classifier.ts';

async function main() {
  let passed = 0;
  const test = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  };

  await test('Rule Engine detects conflicts and vague terms', () => {
    const project = analyzeRequestWithRules({
      sourceText:
        'I want a simple one-page static site with no backend needed, plus a full e-commerce store with user accounts and custom checkout. Make it modern and launch by Friday on a tight budget.',
      templateId: 'ecommerce',
    });
    assert.ok(project.requirements.some((r) => r.status === 'conflicting'), 'expected conflict');
    assert.ok(project.requirements.some((r) => r.status === 'unclear'), 'expected vague term');
    assert.equal(project.analysisSource, 'rule-engine');
    assert.equal(project.templateId, 'ecommerce');
    assert.equal(project.archived, false);
    assert.ok(project.requirements.some((r) => r.title.includes('Tax, invoice') || r.title.includes('catalog')), 'expected ecommerce template check');
  });

  await test('Rule Engine ignores 24/7 as a date deadline', () => {
    const project = analyzeRequestWithRules({
      sourceText: 'We need a clean business website with 24/7 customer support chat and contact form.',
      templateId: 'general',
    });
    assert.equal(project.brief.timeline, 'To be confirmed');
  });

  await test('Rule Engine capstone template adds rubric/faculty checks', () => {
    const project = analyzeRequestWithRules({
      sourceText: 'University capstone faculty reporting portal showing weekly status updates.',
      templateId: 'capstone',
    });
    assert.ok(project.requirements.some((r) => r.title.toLowerCase().includes('rubric') || r.title.toLowerCase().includes('faculty')));
  });

  await test('Reply matcher parses numbered replies accurately', () => {
    const matches = matchRepliesWithRules(
      '1. Launch on March 15, 2027.\n2. Budget is $4,500 USD.\n3. Our team provides final copy.',
      [
        { id: 'q1', question: 'What is your launch date?' },
        { id: 'q2', question: 'What is your budget range?' },
        { id: 'q3', question: 'Who provides final copy?' },
      ]
    );
    assert.equal(matches.length, 3);
    assert.equal(matches[0].questionId, 'q1');
    assert.match(matches[1].answer, /4,500/);
  });

  await test('Multi-format text extraction handles .eml headers and .md', async () => {
    const eml = Buffer.from('From: client@example.com\nSubject: Website Scope\n\nWe need a 4-page website by June 1.');
    const res = await extractDocumentText({
      originalname: 'thread.eml',
      mimetype: 'message/rfc822',
      buffer: eml,
    } as Express.Multer.File);
    assert.equal(res.fileType, 'text');
    assert.match(res.text, /Subject: Website Scope/);
    assert.match(res.text, /4-page website/);
  });

  await test('PII redactor masks email, phone, and URL', () => {
    const res = redactPiiText('Contact me at jane@acme.com or +1 415-555-0199. Ref: https://example.com/brief');
    assert.equal(res.counts.emails, 1);
    assert.equal(res.counts.phones, 1);
    assert.equal(res.counts.urls, 1);
    assert.ok(!res.redactedText.includes('jane@acme.com'));
  });

  await test('Risk breakdown & revision diff utilities work cleanly', () => {
    const project = analyzeRequestWithRules({
      sourceText: 'We need a simple clothing store website with no budget confirmed yet.',
      templateId: 'ecommerce',
    });
    const insights = computeRiskInsights(project);
    assert.ok(['Low', 'Medium', 'High'].includes(insights.scopeRisk));
    assert.ok(insights.redFlags.length > 0);

    const snap = createRevisionSnapshot(project, 'Initial');
    const updated = { ...project, brief: { ...project.brief, timeline: 'March 30, 2027' } };
    const diff = computeProjectDiff(snap, updated);
    assert.equal(diff.briefChanges.length, 1);
    assert.equal(diff.briefChanges[0].key, 'timeline');
  });

  await test('Share link encodes and decodes open questions privately', () => {
    const project = analyzeRequestWithRules({
      sourceText: 'Build a modern portfolio website for our design studio.',
    });
    const url = buildShareClarificationUrl(project, 'https://briefready.example');
    const hash = url.slice(url.indexOf('#'));
    const decoded = parseShareClarificationHash(hash);
    assert.ok(decoded);
    assert.equal(decoded?.title, project.title);
    assert.ok((decoded?.questions.length || 0) > 0);
  });

  await test('Branded PDF export generates valid PDF bytes with sign-off block', async () => {
    const project = analyzeRequestWithRules({
      sourceText: 'Clothing store with cart, ₹50,000 budget, launch in 4 weeks.',
      templateId: 'ecommerce',
    });
    const buf = await buildBriefPdfBuffer(project, {
      brandName: 'Titans Studio',
      authorName: 'Shubham',
      accentColor: '#1f4e79',
      includeSignOff: true,
    });
    assert.ok(buf.length > 1500);
    assert.equal(buf.subarray(0, 5).toString('utf8'), '%PDF-');
  });

  await test('Branded DOCX export generates valid ZIP/DOCX bytes', async () => {
    const project = analyzeRequestWithRules({
      sourceText: 'Mobile app MVP with login, offline mode, and push notifications.',
      templateId: 'mobile_app',
    });
    const buf = await buildBriefDocxBuffer(project, {
      brandName: 'Titans Studio',
      authorName: 'Shubham',
      accentColor: '#0F5C4D',
      includeSignOff: true,
    });
    assert.ok(buf.length > 2000);
    assert.equal(buf[0], 0x50); // P
    assert.equal(buf[1], 0x4b); // K
  });

  await test('Rule Engine captures real deadline even when 24/7 appears in same sentence', () => {
    const project = analyzeRequestWithRules({
      sourceText: 'We need a 24/7 support portal launching by March 15, 2027.',
      templateId: 'web_app',
    });
    assert.match(project.brief.timeline, /March 15, 2027/i);
  });

  await test('Rule Engine detects currency-first budgets, zero-cost conflicts, and multi-sentence pages', () => {
    const project = analyzeRequestWithRules({
      sourceText:
        'Need a business website with free tools only and Stripe payments. Budget is USD 3,500. Pages needed: Home, About, Pricing, Contact.',
      templateId: 'general',
    });
    assert.match(project.brief.constraints, /USD 3,500/i);
    assert.match(project.brief.scope, /Home, About, Pricing, Contact/i);
    assert.ok(project.requirements.some((r) => r.status === 'conflicting'), 'expected zero-cost vs paid conflict');
  });

  await test('Rule Engine skips e-commerce payment checks on branding briefs', () => {
    const project = analyzeRequestWithRules({
      sourceText: 'Design a logo and brand identity for our coffee shop.',
      templateId: 'branding',
    });
    assert.ok(!project.requirements.some((r) => r.title.toLowerCase().includes('payment gateway')));
    assert.equal(project.title, 'Brand Identity & Guidelines');
  });

  await test('ML models train with strong stratified hold-out accuracy and loss decay', () => {
    const bundle = trainAndPersistModels({ epochs: 45, learningRate: 0.9, l2: 0.0008 }, true);
    assert.ok(bundle.statusModel.metrics.accuracy >= 0.75, `status acc too low: ${bundle.statusModel.metrics.accuracy}`);
    assert.ok(bundle.categoryModel.metrics.accuracy >= 0.6, `category acc too low: ${bundle.categoryModel.metrics.accuracy}`);
    assert.ok(bundle.templateModel.metrics.accuracy >= 0.75, `template acc too low: ${bundle.templateModel.metrics.accuracy}`);
    const sCurve = bundle.statusModel.lossCurve;
    assert.ok(sCurve.length >= 3 && sCurve[sCurve.length - 1].loss < sCurve[0].loss, 'expected loss to decrease');
  });

  await test('ML predictions classify status, category, and project templates accurately', () => {
    const statusRes = predictSentence('Total fixed budget is $4,500 USD and launch date is March 15, 2027.');
    assert.equal(statusRes.status, 'confirmed');
    assert.ok(statusRes.statusConfidence > 0.45);

    const vagueRes = predictSentence('Make it super modern, sleek, and launch ASAP on a reasonable budget.');
    assert.equal(vagueRes.status, 'unclear');

    const tplRes = predictTemplate('Online clothing store with shopping cart, size variants, and Stripe checkout.');
    assert.equal(tplRes.templateId, 'ecommerce');

    const brandRes = predictTemplate('Design a minimalist logo, color palette, and brand guidelines PDF.');
    assert.equal(brandRes.templateId, 'branding');
  });

  await test('Rule Engine attaches mlMeta and per-requirement confidence scores', () => {
    const project = analyzeRequestWithRules({
      sourceText: 'University capstone faculty reporting portal showing weekly team progress and grading rubric.',
      templateId: 'capstone',
    });
    assert.ok(project.mlMeta, 'expected mlMeta on analyzed project');
    assert.equal(project.mlMeta.detectedTemplate, 'capstone');
    assert.ok(project.requirements.some((r) => typeof r.mlConfidence === 'number'));
    const status = getMlStatus();
    assert.ok(status.models.status.vocabSize > 100);
  });

  await test('TF-IDF cosine similarity matches semantic non-numbered client replies', () => {
    const sim = buildTfIdfSimilarityMatrix(
      ['Which payment gateway should customers use?'],
      ['We want to accept payments through Stripe and Razorpay.', 'Our logo uses dark green.']
    );
    assert.ok(sim[0][0] > sim[0][1], 'expected payment reply to rank above logo reply');

    const matches = matchRepliesWithRules(
      'We want to accept payments through Stripe and Razorpay.\nOur team will provide all final copy.',
      [
        { id: 'q1', question: 'Which payment gateway should customers use?' },
        { id: 'q2', question: 'Who will provide the final website copy?' },
      ]
    );
    assert.equal(matches.length, 2);
    assert.equal(matches[0].method, 'tfidf');
    assert.match(matches[0].answer, /Stripe/i);
  });

  console.log(`\nAll ${passed} BriefReady tests passed.`);
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
