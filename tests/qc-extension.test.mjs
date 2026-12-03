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
  assert.match(multi, /^Screenshot is missing a visible timestamp; pop-ups\/banners \(ZIP code and cookies\) are blocking product or seller info\./);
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

  assert.match(paragraph, /Match type: No Match → Exact Match/);
  assert.match(paragraph, /still Exact Match when Out of Stock/);
  assert.match(paragraph, /Product and its attributes are matching/);
  assert.match(paragraph, /Reason code: set to "Blank"/);
  assert.match(paragraph, /Checks: Availability \(NA → No\), Price point \(NA → Yes\), Seller \/ publisher \(NA → Seller\)\./);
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

test('buildAnnotatorFix supports all standard Not Found variants and dynamic attributes with Note N/A', () => {
  const diffModel = Catalog.buildAnnotatorFix({ templateId: 'fix_nf_diff_model' });
  assert.equal(diffModel.comment, 'Different Model Available On Competitor');
  assert.equal(diffModel.note, 'N/A');
  assert.match(diffModel.explanation, /only a different model is available/i);

  const diffSize = Catalog.buildAnnotatorFix({ templateId: 'fix_nf_diff_size' });
  assert.equal(diffSize.comment, 'Different Size Available On Competitor');
  assert.equal(diffSize.note, 'N/A');
  assert.match(diffSize.explanation, /only a different size is available/i);

  const diffColorCount = Catalog.buildAnnotatorFix({ templateId: 'fix_nf_diff_color_count' });
  assert.equal(diffColorCount.comment, 'Different Color & Count Available On Competitor');
  assert.equal(diffColorCount.note, 'N/A');
  assert.match(diffColorCount.explanation, /only a different color\/count is available/i);

  const diffCustomSingle = Catalog.buildAnnotatorFix({
    templateId: 'fix_nf_diff_custom',
    attributes: [{ attr: 'Pack', wm: '', oc: '' }],
  });
  assert.equal(diffCustomSingle.comment, 'Different Pack Available On Competitor');
  assert.equal(diffCustomSingle.note, 'N/A');

  const diffCustomMulti = Catalog.buildAnnotatorFix({
    templateId: 'fix_nf_diff_custom',
    attributes: [
      { attr: 'Color', wm: 'Red', oc: 'Blue' },
      { attr: 'Pack', wm: '1-pack', oc: '2-pack' },
    ],
  });
  assert.equal(
    diffCustomMulti.comment,
    'Different Color & Pack Available On Competitor (WM: Color is Red | Pack is 1-pack, OC: Color is Blue | Pack is 2-pack)'
  );
  assert.equal(diffCustomMulti.note, 'N/A');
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
  assert.ok(!searchUrlAudit.findings.some((f) => /Verificar capturas para Not Found/i.test(f.title)));
});

test('auditCosmoTask passes clean Exact Match and allows Spanish search keywords + 1 search SS (02/12 updates)', () => {
  const clean = Catalog.auditCosmoTask({
    matchType: 'Exact Match',
    competitorUrl: 'https://www.amazon.com.mx/dp/B08T68N37P',
    matchTypeComments: 'Product and its attributes are matching',
    notes: 'N/A',
    searchKeyword: 'Tenis deportivos blancos para mujer marca Nike',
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

  const notFoundOneSs = Catalog.auditCosmoTask({
    matchType: 'No Match',
    competitorUrl: 'https://www.google.com',
    matchTypeComments: 'Item Not Available On Competitor',
    notes: 'N/A',
    searchKeyword: 'Audifonos inalambricos para correr',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'No',
    sellerPublisher: 'NA',
    reasonCodes: ['Item Not Available'],
    refImageCount: 1,
    compImageCount: 1,
  });

  assert.equal(notFoundOneSs.recommendedAction, 'approve');
  assert.equal(notFoundOneSs.findings.length, 0);

  const diffSizeWrongNote = Catalog.auditCosmoTask({
    matchType: 'No Match',
    competitorUrl: 'https://www.amazon.com.mx/dp/B08T68N37P',
    matchTypeComments: 'Different Size Available On Competitor',
    notes: 'Size',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'NA',
    reasonCodes: ['Variant Available'],
    refImageCount: 1,
    compImageCount: 1,
  });
  assert.equal(diffSizeWrongNote.recommendedAction, 'reject');
  assert.ok(diffSizeWrongNote.findings.some((f) => f.fixAction?.rejectIssueId === 'note_not_found_na'));

  const diffSizeClean = Catalog.auditCosmoTask({
    matchType: 'No Match',
    competitorUrl: 'https://www.amazon.com.mx/dp/B08T68N37P',
    matchTypeComments: 'Different Size Available On Competitor',
    notes: 'N/A',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'NA',
    reasonCodes: ['Variant Available'],
    refImageCount: 1,
    compImageCount: 1,
  });
  assert.equal(diffSizeClean.recommendedAction, 'approve');
  assert.equal(diffSizeClean.findings.length, 0);
});

test('buildReassignComment and buildRejectComment support all 02/12/2026 updates', () => {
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
  assert.match(unexpanded, /^Open the exact product listing and expand every relevant drop-down\/menu before taking the screenshot\./);
  assert.match(unexpanded, /Thank you\.$/);

  const warningsAndLens = Catalog.buildReassignComment({
    issueIds: ['missing_warnings', 'google_lens_not_fullpage', 'missing_search_ss'],
    includeResubmitReminder: false,
  });
  assert.match(warningsAndLens, /Product warnings are missing from the screenshot \(warranty details are not required\)/);
  assert.match(warningsAndLens, /google Lens screenshot must be a full-page screenshot/i);
  assert.match(warningsAndLens, /missing required search screenshot \(1 Google screenshot and 1 OC screenshot are needed\)/i);
  assert.match(warningsAndLens, /Thank you\.$/);

  const rejectUpdates = Catalog.buildRejectComment({
    matchChange: { from: 'No Match', to: 'Not Sure' },
    matchReasonIds: ['assembled_vs_product_dim', 'unselected_size', 'assorted_unconfirmed'],
    issueIds: ['assembled_dimensions_rule', 'val_no_select_option', 'attribute_priority', 'search_query_strategy', 'search_keyword_use_spanish'],
  });
  assert.match(rejectUpdates, /Match type: No Match → Not Sure/);
  assert.match(rejectUpdates, /product dimensions.*assembled dimensions/);
  assert.match(rejectUpdates, /no size is selected on the competitor page/);
  assert.match(rejectUpdates, /assorted item\/cover design/);
  assert.match(rejectUpdates, /In Validation tasks, do not manually select/);
  assert.match(rejectUpdates, /Attribute priority depends on product type/);
  assert.match(rejectUpdates, /Spanish keywords are allowed/);
  assert.match(rejectUpdates, /use the original Spanish product title\/brand instead of an English translation/);
  assert.match(rejectUpdates, /Thank you\.$/);

  const excessNotFound = Catalog.buildReassignComment({
    issueIds: ['extra_ss_not_found_ns'],
    includeResubmitReminder: false,
  });
  assert.equal(
    excessNotFound,
    'Extra screenshots uploaded for Not Found/Not Sure (only 1 Google screenshot and 1 OC screenshot are needed; remove extra screenshots). Thank you.'
  );
});

test('auditCosmoTask detects excess screenshots on Exact Match and Variant Available (02/12 thresholds)', () => {
  const exactThreeSs = Catalog.auditCosmoTask({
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
    compImageCount: 3,
  });
  assert.equal(exactThreeSs.recommendedAction, 'reassign');
  const exactError = exactThreeSs.findings.find((f) => f.fixAction?.reassignIssueId === 'extra_ss_exact');
  assert.ok(exactError);
  assert.equal(exactError.severity, 'error');

  const exactTwoSs = Catalog.auditCosmoTask({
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
  const exactWarn = exactTwoSs.findings.find((f) => f.fixAction?.reassignIssueId === 'extra_ss_exact');
  assert.ok(exactWarn);
  assert.equal(exactWarn.severity, 'warn');
  assert.equal(exactTwoSs.recommendedAction, 'reassign');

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
  assert.equal(variantExtraAudit.recommendedAction, 'reassign');

  const notFoundExtraAudit = Catalog.auditCosmoTask({
    matchType: 'No Match',
    competitorUrl: 'https://www.google.com',
    matchTypeComments: 'Item Not Available On Competitor',
    notes: 'N/A',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'No',
    sellerPublisher: 'NA',
    reasonCodes: ['Item Not Available'],
    refImageCount: 1,
    compImageCount: 3,
  });
  assert.equal(notFoundExtraAudit.recommendedAction, 'reassign');
  const notFoundFinding = notFoundExtraAudit.findings.find((f) => f.fixAction?.reassignIssueId === 'extra_ss_not_found_ns');
  assert.ok(notFoundFinding);
  assert.equal(notFoundFinding.severity, 'error');

  const notSureTwoOk = Catalog.auditCosmoTask({
    matchType: 'Not Sure',
    competitorUrl: 'https://www.google.com',
    matchTypeComments: 'Info not sufficient on competitor page',
    notes: 'Size',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'NA',
    reasonCodes: ['Blank'],
    refImageCount: 1,
    compImageCount: 2,
  });
  assert.equal(notSureTwoOk.recommendedAction, 'approve');
  assert.equal(notSureTwoOk.findings.length, 0);

  const notSureExtraAudit = Catalog.auditCosmoTask({
    matchType: 'Not Sure',
    competitorUrl: 'https://www.google.com',
    matchTypeComments: 'Info not sufficient on competitor page',
    notes: 'Size',
    availability: 'NA',
    pricePoint: 'NA',
    brandCheck: 'Yes',
    sellerPublisher: 'NA',
    reasonCodes: ['Blank'],
    refImageCount: 1,
    compImageCount: 3,
  });
  assert.equal(notSureExtraAudit.recommendedAction, 'reassign');
  const notSureFinding = notSureExtraAudit.findings.find((f) => f.fixAction?.reassignIssueId === 'extra_ss_not_found_ns');
  assert.ok(notSureFinding);
  assert.equal(notSureFinding.severity, 'error');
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
