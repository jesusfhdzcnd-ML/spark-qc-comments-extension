import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const EXT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const Catalog = require(path.join(EXT_DIR, 'shared', 'qc-catalog.js'));

test('buildReassignComment is compact, omits verbose prefixes, and ends with Thank you.', () => {
  const spanish = Catalog.buildReassignComment({
    issueIds: ['spanish_ss'],
    includeResubmitReminder: true,
  });
  assert.doesNotMatch(spanish, /Reassigning task due to/i);
  assert.match(spanish, /^Screenshot is in Spanish \(must be in English\)\./);
  assert.match(spanish, /timestamp visible/i);
  assert.match(spanish, /re-check all attributes before resubmitting\./i);
  assert.match(spanish, /Thank you\.$/);

  const multi = Catalog.buildReassignComment({
    issueIds: ['missing_timestamp', 'popups_blocking'],
    popupIds: ['zip', 'cookies'],
    includeResubmitReminder: false,
    extraRecIds: ['recheck_rubric'],
    customNote: 'Also verify color attribute',
  });
  assert.doesNotMatch(multi, /Reassigning task due to/i);
  assert.match(multi, /^Screenshot is missing a visible timestamp; pop-ups\/banners \(ZIP code and cookies\) are blocking product info\./);
  assert.doesNotMatch(multi, /re-check all attributes before resubmitting/i);
  assert.match(multi, /Also please review Match type\./);
  assert.match(multi, /Also verify color attribute\. Thank you\.$/);
});

test('buildRejectComment is compact, supports paragraph & bullets, and ends with Thank you.', () => {
  const paragraph = Catalog.buildRejectComment({
    formatStyle: 'paragraph',
    matchChange: { from: 'No Match', to: 'Exact Match' },
    matchReasonIds: ['exact_even_oos'],
    issueIds: ['pt5_exact_wording', 'note_exact_na', 'rc_exact_blank'],
    checkCorrections: {
      availability: { from: 'NA', to: 'No' },
      pricePoint: { from: 'NA', to: 'Yes' },
      sellerPublisher: { from: 'NA', to: 'Seller' },
    },
    customNote: 'Verified identical model number',
  });

  assert.match(paragraph, /Match type: No Match -> Exact Match/);
  assert.match(paragraph, /still Exact Match when Out of Stock/);
  assert.match(paragraph, /Product and its attributes are matching/);
  assert.match(paragraph, /Reason code: set to "Blank"/);
  assert.match(paragraph, /Checks: Availability \(NA -> No\), Price point \(NA -> Yes\), Seller \/ publisher \(NA -> Seller\)\./);
  assert.match(paragraph, /Verified identical model number\. Thank you\.$/);

  const bullets = Catalog.buildRejectComment({
    formatStyle: 'bullets',
    matchChange: { from: 'Exact Match', to: 'No Match' },
    attributes: [{ attr: 'Color', wm: 'Pink', oc: 'Green' }],
    issueIds: ['sec3_incorrect_format', 'note_keyword_format'],
    correctedNote: 'Color',
  });

  const lines = bullets.split('\n');
  assert.ok(lines.length >= 4);
  assert.equal(lines[lines.length - 1], 'Thank you.');
  assert.ok(lines.slice(0, -1).every((l) => l.startsWith('- ')));
  assert.match(bullets, /Color: WM Pink vs OC Green/);
  assert.match(bullets, /Notes: set to "Color"/);
});

test('buildApproveComment is compact, ends with Thank you., and keeps empty template empty', () => {
  const std = Catalog.buildApproveComment({ templateId: 'approve_standard', customNote: 'Clean task' });
  assert.match(std, /All screenshots, Match type, comments, Notes, and listing checks are correct\./);
  assert.match(std, /Clean task\. Thank you\.$/);

  const noDup = Catalog.buildApproveComment({ templateId: 'approve_standard', customNote: 'All good. Thank you.' });
  assert.doesNotMatch(noDup, /Thank you\.\s*Thank you\.$/);

  const empty = Catalog.buildApproveComment({ templateId: 'approve_empty' });
  assert.equal(empty, '');
});

test('buildAnnotatorFix enforces strict Points 5-7 wording even if OOS or extraDetail are passed', () => {
  const exact = Catalog.buildAnnotatorFix({
    templateId: 'fix_exact',
    outOfStockWm: true,
    outOfStockOc: true,
    extraDetail: 'Should NOT appear in Match type comments',
  });
  assert.equal(exact.comment, 'Product and its attributes are matching');
  assert.equal(exact.note, 'N/A');
  assert.equal(exact.exactWordingOnly, true);

  const comp404 = Catalog.buildAnnotatorFix({
    templateId: 'fix_comp_404',
    extraDetail: 'Extra explanation',
  });
  assert.equal(comp404.comment, 'Competitor 404 error');
  assert.equal(comp404.note, 'Comp 404');

  const wm404 = Catalog.buildAnnotatorFix({
    templateId: 'fix_wm_404',
    extraDetail: 'Extra explanation',
  });
  assert.equal(wm404.comment, 'Walmart 404 error');
  assert.equal(wm404.note, 'WM 404');
});

test('buildAnnotatorFix generates Section 3 single-line and multi-line formats with pipe-joined Notes', () => {
  const single = Catalog.buildAnnotatorFix({
    templateId: 'fix_diff_attrs',
    style: 'single',
    attributes: [
      { attr: 'Color', wm: 'Pink', oc: 'Green' },
      { attr: 'Size', wm: '25', oc: '26' },
    ],
  });
  assert.equal(
    single.comment,
    'Product attributes are different (WM: Color is Pink | Size is 25, OC: Color is Green | Size is 26)'
  );
  assert.equal(single.note, 'Color|Size');

  const multi = Catalog.buildAnnotatorFix({
    templateId: 'fix_diff_attrs',
    style: 'multi',
    attributes: [{ attr: 'Color', wm: 'Pink', oc: 'Green' }],
  });
  assert.equal(multi.comment, 'WM: Color is Pink.\nOC: Color is Green.\nProduct attributes are different.');
  assert.equal(multi.note, 'Color');
});

test('auditCosmoTask catches screenshot-style scenario from user image (No Match missing prefix + Seller=Brand)', () => {
  const audit = Catalog.auditCosmoTask({
    matchType: 'No Match',
    competitorUrl: 'https://articulo.mercadolibre.com.mx/MLM-3456878604-tenis-para-dama-shendy-vendy-_JM',
    matchTypeComments: 'WM : Color is pink\nOC : Color is Green',
    notes: 'Color',
    searchKeyword: "Women's Tennis Shoes",
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'Brand',
    reasonCodes: ['Variant Available'],
    refImageCount: 1,
    compImageCount: 2,
  });

  assert.equal(audit.recommendedAction, 'reject');
  assert.ok(audit.findings.some((f) => /Seller \/ publisher debe ser NA/i.test(f.title)));
  assert.ok(audit.findings.some((f) => /encabezado en Match type comments/i.test(f.title)));
});

test('auditCosmoTask catches Exact Match violations (extra text, wrong Note, Item Not Available)', () => {
  const audit = Catalog.auditCosmoTask({
    matchType: 'Exact Match',
    competitorUrl: 'https://www.amazon.com.mx/dp/B08T68N37P',
    matchTypeComments: 'Product and its attributes are matching. Out of stock.',
    notes: 'Color',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'NA',
    reasonCodes: ['Item Not Available'],
    refImageCount: 1,
    compImageCount: 1,
  });

  assert.equal(audit.recommendedAction, 'reject');
  assert.ok(audit.findings.some((f) => /Punto 5: Comentario Exact Match/i.test(f.title)));
  assert.ok(audit.findings.some((f) => /Punto 5: Note debe ser N\/A/i.test(f.title)));
  assert.ok(audit.findings.some((f) => /Exact Match debe llevar Blank/i.test(f.title)));
  assert.ok(audit.findings.some((f) => /Availability en Exact Match/i.test(f.title)));
});

test('auditCosmoTask catches WM 404, search URL, and missing search screenshots', () => {
  const wm404 = Catalog.auditCosmoTask({
    matchType: 'Reference Page Problem',
    competitorUrl: 'https://www.google.com',
    matchTypeComments: 'Broken link',
    notes: 'N/A',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'NA',
    reasonCodes: ['Blank'],
    refImageCount: 1,
    compImageCount: 0,
  });
  assert.equal(wm404.recommendedAction, 'reject');
  assert.ok(wm404.findings.some((f) => /Punto 7: Comentario Walmart 404/i.test(f.title)));
  assert.ok(wm404.findings.some((f) => /Punto 7: Note debe ser WM 404/i.test(f.title)));
  assert.ok(wm404.findings.some((f) => /Brand check debe ser NA/i.test(f.title)));

  const searchUrlAudit = Catalog.auditCosmoTask({
    matchType: 'No Match',
    competitorUrl: 'https://listado.mercadolibre.com.mx/tenis-mujer',
    matchTypeComments: 'Item Not Available On Competitor',
    notes: 'N/A',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'No',
    sellerPublisher: 'NA',
    reasonCodes: ['Item Not Available'],
    refImageCount: 1,
    compImageCount: 1,
  });
  assert.ok(searchUrlAudit.findings.some((f) => /Competitor URL es de búsqueda/i.test(f.title)));
  assert.ok(searchUrlAudit.findings.some((f) => /Verificar capturas para Not Found/i.test(f.title)));
});

test('auditCosmoTask passes clean Exact Match (including Out of Stock + Blank)', () => {
  const clean = Catalog.auditCosmoTask({
    matchType: 'Exact Match',
    competitorUrl: 'https://www.amazon.com.mx/dp/B08T68N37P',
    matchTypeComments: 'Product and its attributes are matching',
    notes: 'N/A',
    searchKeyword: 'Wireless Mouse M185',
    availability: 'No',
    pricePoint: 'Yes',
    brandCheck: 'Yes',
    sellerPublisher: 'Seller',
    reasonCodes: ['Blank'],
    explanation: 'Checked Brand, Model, Color — all match Walmart listing.',
    refImageCount: 1,
    compImageCount: 1,
  });

  assert.equal(clean.recommendedAction, 'approve');
  assert.equal(clean.findings.length, 0);
});

test('buildReassignComment supports excess screenshot cases including variant example', () => {
  const variant = Catalog.buildReassignComment({
    issueIds: ['extra_ss_variant'],
    includeResubmitReminder: false,
    customNote: 'Twin-XL is different from Full-XL',
  });
  assert.equal(
    variant,
    'Only the image of the competing product is necessary, which is a variant of the reference (remove extra screenshots). Twin-XL is different from Full-XL. Thank you.'
  );

  const exactExtra = Catalog.buildReassignComment({
    issueIds: ['extra_ss_exact'],
    includeResubmitReminder: true,
  });
  assert.match(exactExtra, /^Only 1 competitor product screenshot is necessary for an Exact Match/);
  assert.match(exactExtra, /Thank you\.$/);

  const generalExtra = Catalog.buildReassignComment({
    issueIds: ['extra_ss_general'],
    includeResubmitReminder: false,
  });
  assert.match(generalExtra, /^More screenshots than necessary were uploaded/);
  assert.match(generalExtra, /Thank you\.$/);

  const unexpanded = Catalog.buildReassignComment({
    issueIds: ['unexpanded_menus'],
    includeResubmitReminder: true,
  });
  assert.doesNotMatch(unexpanded, /Reassigning task due to/i);
  assert.match(unexpanded, /^Product menus\/sections \(e\.g\., specifications, details, or dropdowns\) were not expanded before taking the screenshot\./);
  assert.match(unexpanded, /Thank you\.$/);
});

test('auditCosmoTask detects excess screenshots on Exact Match and Variant Available', () => {
  const exactExtraAudit = Catalog.auditCosmoTask({
    matchType: 'Exact Match',
    competitorUrl: 'https://www.amazon.com.mx/dp/B08T68N37P',
    matchTypeComments: 'Product and its attributes are matching',
    notes: 'N/A',
    availability: 'Yes',
    pricePoint: 'Yes',
    brandCheck: 'Yes',
    sellerPublisher: 'Seller',
    reasonCodes: ['Blank'],
    refImageCount: 1,
    compImageCount: 2,
  });
  assert.equal(exactExtraAudit.recommendedAction, 'reassign');
  const exactFinding = exactExtraAudit.findings.find((f) => f.fixAction?.reassignIssueId === 'extra_ss_exact');
  assert.ok(exactFinding);
  assert.equal(exactFinding.severity, 'error');

  const variantExtraAudit = Catalog.auditCosmoTask({
    matchType: 'No Match',
    competitorUrl: 'https://articulo.mercadolibre.com.mx/MLM-123-item',
    matchTypeComments: 'Product attributes are different (WM: Size is Twin-XL, OC: Size is Full-XL)',
    notes: 'Size',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'NA',
    reasonCodes: ['Variant Available'],
    refImageCount: 1,
    compImageCount: 3,
  });
  const variantFinding = variantExtraAudit.findings.find((f) => f.fixAction?.reassignIssueId === 'extra_ss_variant');
  assert.ok(variantFinding);
  assert.equal(variantFinding.severity, 'warn');
});

test('manifest.json is valid MV3 and all referenced files exist on disk', () => {
  const manifestPath = path.join(EXT_DIR, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.commands['toggle-qc-panel'].suggested_key.default, 'Alt+Shift+Q');

  const filesToCheck = [
    manifest.action.default_popup,
    manifest.background.service_worker,
    ...Object.values(manifest.icons),
    ...manifest.content_scripts.flatMap((cs) => cs.js),
  ];

  for (const rel of filesToCheck) {
    const abs = path.join(EXT_DIR, rel);
    assert.ok(fs.existsSync(abs), `Missing file referenced in manifest.json: ${rel}`);
    assert.ok(fs.statSync(abs).size > 0, `Empty file referenced in manifest.json: ${rel}`);
  }
});
