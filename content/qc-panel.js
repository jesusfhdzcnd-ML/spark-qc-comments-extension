(() => {
  'use strict';

  if (window.__SPARK_QC_PANEL_INSTALLED__) {
    return;
  }
  window.__SPARK_QC_PANEL_INSTALLED__ = true;

  const Catalog = globalThis.SparkQcCatalog;
  const Adapter = globalThis.SparkCosmoAdapter;

  if (!Catalog || !Adapter) {
    return;
  }

  const HOST_ID = Adapter.HOST_ID;

  let hostEl = null;
  let shadowRoot = null;
  let panelEl = null;
  let launcherBtnEl = null;
  let isVisible = false;
  let lastEditableTarget = null;
  let statusTimer = null;
  let showFloatingLauncher = true;

  const state = {
    activeTab: 'reassign', // 'reassign' | 'reject' | 'approve' | 'fix'
    closeOnPaste: true,
    qcCommentEditedManually: false,

    // Reassign state
    reassignIssues: ['missing_timestamp'],
    reassignPopups: [],
    reassignIncludeResubmit: true,
    reassignExtraRecs: [],
    reassignCustomNote: '',

    // Reject state
    rejectFormatStyle: 'paragraph',
    rejectMatchFrom: '',
    rejectMatchTo: '',
    rejectMatchReasons: [],
    rejectAttributes: [],
    rejectIssues: [],
    rejectChecks: {
      availability: { from: '', to: '' },
      pricePoint: { from: '', to: '' },
      brandCheck: { from: '', to: '' },
      sellerPublisher: { from: '', to: '' },
    },
    rejectCorrectedNote: '',
    rejectCustomNote: '',

    // Approve state
    approveTemplateId: 'approve_standard',
    approveCustomNote: '',
    approveChecks: {},

    // Fix annotator fields state
    fixTemplateId: 'fix_exact',
    fixStyle: 'single',
    fixAttributes: [],
    fixOosWm: false,
    fixOosOc: false,
    fixExtraDetail: '',
    fixCommentEdited: false,
    fixNoteEdited: false,
    fixExplanationEdited: false,

    // Live audit state
    auditResult: null,
    snapshot: null,
  };

  let refs = {};

  function setStatus(message, isError = false) {
    if (!refs.statusEl) return;
    refs.statusEl.textContent = message;
    refs.statusEl.classList.toggle('is-error', Boolean(isError));
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      if (refs.statusEl) {
        refs.statusEl.textContent = '';
        refs.statusEl.classList.remove('is-error');
      }
    }, 3600);
  }

  function updateHeaderBadge() {
    if (!refs.headerBadgeEl) return;
    const snap = state.snapshot;
    const qcField = Adapter.findTargetField('qc_comments');
    if (snap && snap.isCosmo) {
      const idPart = snap.taskId ? `Task: ${snap.taskId.slice(-10)}` : 'Cosmo QC';
      const wfPart = snap.workflowLabel ? ` · ${snap.workflowLabel}` : '';
      const mtPart = snap.matchType ? ` · ${snap.matchType}` : '';
      const targetPart = qcField ? ' · QC comments listo' : '';
      refs.headerBadgeEl.textContent = `${idPart}${wfPart}${mtPart}${targetPart}`;
      refs.headerBadgeEl.classList.toggle('has-target', Boolean(qcField));
      return;
    }
    const validTarget =
      lastEditableTarget && lastEditableTarget.isConnected && Adapter.isEditableElement(lastEditableTarget)
        ? lastEditableTarget
        : null;
    refs.headerBadgeEl.textContent = `Destino: ${Adapter.describeElement(validTarget)}`;
    refs.headerBadgeEl.classList.toggle('has-target', Boolean(validTarget));
  }

  function computeActiveQcComment() {
    if (state.activeTab === 'reassign') {
      return Catalog.buildReassignComment({
        issueIds: state.reassignIssues,
        popupIds: state.reassignPopups,
        includeResubmitReminder: state.reassignIncludeResubmit,
        extraRecIds: state.reassignExtraRecs,
        customNote: state.reassignCustomNote,
      });
    }
    if (state.activeTab === 'reject') {
      return Catalog.buildRejectComment({
        formatStyle: state.rejectFormatStyle,
        matchChange:
          state.rejectMatchFrom || state.rejectMatchTo
            ? { from: state.rejectMatchFrom, to: state.rejectMatchTo }
            : null,
        matchReasonIds: state.rejectMatchReasons,
        issueIds: state.rejectIssues,
        checkCorrections: state.rejectChecks,
        attributes: state.rejectAttributes,
        correctedNote: state.rejectCorrectedNote,
        customNote: state.rejectCustomNote,
      });
    }
    if (state.activeTab === 'approve') {
      return Catalog.buildApproveComment({
        templateId: state.approveTemplateId,
        customNote: state.approveCustomNote,
      });
    }
    return '';
  }

  function syncQcCommentPreview(force = true) {
    if (!refs.qcOutputBoxEl || !refs.qcPreviewEl) return;
    const showQcBox = state.activeTab !== 'fix';
    refs.qcOutputBoxEl.classList.toggle('hidden', !showQcBox);
    if (!showQcBox) return;

    if (force || !state.qcCommentEditedManually) {
      state.qcCommentEditedManually = false;
      refs.qcPreviewEl.value = computeActiveQcComment();
    }
  }

  function syncFixPreviews({ forceComment = true, forceNote = true, forceExplanation = true } = {}) {
    const out = Catalog.buildAnnotatorFix({
      templateId: state.fixTemplateId,
      style: state.fixStyle,
      attributes: state.fixAttributes,
      outOfStockWm: state.fixOosWm,
      outOfStockOc: state.fixOosOc,
      extraDetail: state.fixExtraDetail,
    });

    if ((forceComment || !state.fixCommentEdited) && refs.fixCommentPreviewEl) {
      state.fixCommentEdited = false;
      refs.fixCommentPreviewEl.value = out.comment;
    }
    if ((forceNote || !state.fixNoteEdited) && refs.fixNotePreviewEl) {
      state.fixNoteEdited = false;
      refs.fixNotePreviewEl.value = out.note;
    }
    if ((forceExplanation || !state.fixExplanationEdited) && refs.fixExplanationPreviewEl) {
      state.fixExplanationEdited = false;
      refs.fixExplanationPreviewEl.value = out.explanation;
    }
    if (refs.fixNewCvGuideEl) {
      refs.fixNewCvGuideEl.textContent = out.newCvGuide || '';
      refs.fixNewCvGuideEl.classList.toggle('hidden', !out.newCvGuide);
    }
    if (refs.fixExtraDetailEl) {
      refs.fixExtraDetailEl.disabled = out.exactWordingOnly;
      refs.fixExtraDetailEl.placeholder = out.exactWordingOnly
        ? 'Bloqueado en Puntos 5–7 (texto exacto obligatorio, sin comentarios extra)'
        : 'Detalle extra opcional (si aplica)';
    }
  }

  async function pasteIntoCosmoOrActive({ fieldKey, text, label, closeIfConfigured = false }) {
    const content = String(text || '');
    const copied = await Adapter.copyTextToClipboard(content);

    let target = fieldKey ? Adapter.findTargetField(fieldKey) : null;
    if (!target && lastEditableTarget && lastEditableTarget.isConnected && Adapter.isEditableElement(lastEditableTarget)) {
      target = lastEditableTarget;
    }

    if (target) {
      const res = Adapter.insertTextIntoElement(target, content);
      if (res.inserted) {
        setStatus(`✓ ${label} pegado en Cosmo${copied ? ' y copiado' : ''}.`);
        if (closeIfConfigured && state.closeOnPaste) {
          hidePanel(false);
        }
        return;
      }
    }

    setStatus(
      copied
        ? `✓ ${label} copiado al portapapeles (no se encontró campo directo; pégalo con Ctrl+V).`
        : `No se pudo copiar ${label}.`,
      !copied
    );
  }

  async function copyOnly({ text, label }) {
    const content = String(text || '');
    const copied = await Adapter.copyTextToClipboard(content);
    setStatus(copied ? `✓ ${label} copiado al portapapeles.` : `No se pudo copiar ${label}.`, !copied);
  }

  function renderTabs() {
    if (!refs.tabsEl) return;
    const tabs = [
      { id: 'reassign', label: 'Reasignar (SS)', cls: 'tab-amber' },
      { id: 'reject', label: 'Rechazar', cls: 'tab-rose' },
      { id: 'approve', label: 'Aprobar', cls: 'tab-emerald' },
      { id: 'fix', label: 'Corregir Campos', cls: 'tab-cyan' },
    ];
    refs.tabsEl.textContent = '';
    for (const tab of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab-btn ${tab.cls}${state.activeTab === tab.id ? ' active' : ''}`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        if (state.activeTab === tab.id) return;
        state.activeTab = tab.id;
        state.qcCommentEditedManually = false;
        renderTabs();
        renderActivePane();
        syncQcCommentPreview(true);
      });
      refs.tabsEl.appendChild(btn);
    }
  }

  function renderActivePane() {
    const panes = {
      reassign: refs.paneReassignEl,
      reject: refs.paneRejectEl,
      approve: refs.paneApproveEl,
      fix: refs.paneFixEl,
    };
    for (const [key, el] of Object.entries(panes)) {
      if (el) el.classList.toggle('hidden', state.activeTab !== key);
    }
    if (state.activeTab === 'reassign') renderReassignPane();
    if (state.activeTab === 'reject') renderRejectPane();
    if (state.activeTab === 'approve') renderApprovePane();
    if (state.activeTab === 'fix') renderFixPane();
  }

  function renderChipGrid(container, items, selectedIds, onToggle) {
    if (!container) return;
    container.textContent = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = selectedIds.includes(item.id);
      btn.className = `chip-btn${active ? ' active' : ''}`;
      btn.textContent = item.label;
      if (item.hint) btn.title = item.hint;
      btn.addEventListener('click', () => onToggle(item.id));
      container.appendChild(btn);
    }
  }

  function toggleArrayItem(arr, id) {
    const idx = arr.indexOf(id);
    if (idx === -1) arr.push(id);
    else arr.splice(idx, 1);
  }

  function renderReassignPane() {
    renderChipGrid(refs.reassignIssuesEl, Catalog.REASSIGN_SCREENSHOT_ISSUES, state.reassignIssues, (id) => {
      toggleArrayItem(state.reassignIssues, id);
      renderReassignPane();
      syncQcCommentPreview(true);
    });

    renderChipGrid(refs.reassignPopupsEl, Catalog.REASSIGN_POPUP_TYPES, state.reassignPopups, (id) => {
      toggleArrayItem(state.reassignPopups, id);
      if (state.reassignPopups.length > 0 && !state.reassignIssues.includes('popups_blocking')) {
        state.reassignIssues.push('popups_blocking');
      }
      renderReassignPane();
      syncQcCommentPreview(true);
    });

    if (refs.reassignResubmitChkEl) {
      refs.reassignResubmitChkEl.checked = state.reassignIncludeResubmit;
    }

    renderChipGrid(
      refs.reassignExtraEl,
      Catalog.REASSIGN_EXTRA_RECOMMENDATIONS,
      state.reassignExtraRecs,
      (id) => {
        toggleArrayItem(state.reassignExtraRecs, id);
        renderReassignPane();
        syncQcCommentPreview(true);
      }
    );
  }

  function renderAttrRows(container, rows, onChange, onRemove) {
    if (!container) return;
    container.textContent = '';
    rows.forEach((row, index) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'attr-row';

      const attrInput = document.createElement('input');
      attrInput.type = 'text';
      attrInput.className = 'field-input';
      attrInput.placeholder = 'Atributo (Color, Size...)';
      attrInput.setAttribute('list', 'spark-qc-keywords-list');
      attrInput.value = row.attr || '';
      attrInput.addEventListener('input', (e) => {
        row.attr = e.target.value;
        onChange(true);
      });

      const wmInput = document.createElement('input');
      wmInput.type = 'text';
      wmInput.className = 'field-input';
      wmInput.placeholder = 'WM valor';
      wmInput.value = row.wm || '';
      wmInput.addEventListener('input', (e) => {
        row.wm = e.target.value;
        onChange(false);
      });

      const ocInput = document.createElement('input');
      ocInput.type = 'text';
      ocInput.className = 'field-input';
      ocInput.placeholder = 'OC valor';
      ocInput.value = row.oc || '';
      ocInput.addEventListener('input', (e) => {
        row.oc = e.target.value;
        onChange(false);
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'icon-btn';
      removeBtn.textContent = '×';
      removeBtn.title = 'Quitar fila';
      removeBtn.addEventListener('click', () => onRemove(index));

      rowEl.appendChild(attrInput);
      rowEl.appendChild(wmInput);
      rowEl.appendChild(ocInput);
      rowEl.appendChild(removeBtn);
      container.appendChild(rowEl);
    });
  }

  function applyAuditFinding(finding, switchTab = false) {
    const action = finding?.fixAction;
    if (!action) return;
    if (action.tab === 'reassign' && action.reassignIssueId) {
      if (!state.reassignIssues.includes(action.reassignIssueId)) {
        state.reassignIssues.push(action.reassignIssueId);
      }
      if (switchTab) {
        state.activeTab = 'reassign';
        renderTabs();
        renderActivePane();
      } else {
        renderReassignPane();
      }
      syncQcCommentPreview(true);
      return;
    }
    if (action.tab === 'reject') {
      if (action.rejectIssueId && !state.rejectIssues.includes(action.rejectIssueId)) {
        state.rejectIssues.push(action.rejectIssueId);
      }
      if (action.checkCorrection) {
        const { field, from, to } = action.checkCorrection;
        if (state.rejectChecks[field]) {
          state.rejectChecks[field] = { from: from || '', to: to || '' };
        }
      }
      if (switchTab) {
        state.activeTab = 'reject';
        renderTabs();
        renderActivePane();
      } else {
        renderRejectPane();
      }
      syncQcCommentPreview(true);
    }
  }

  function renderAuditBox() {
    if (!refs.auditBoxEl || !refs.auditSummaryEl || !refs.auditListEl) return;
    const res = state.auditResult;
    if (!res) {
      refs.auditBoxEl.classList.add('hidden');
      return;
    }
    refs.auditBoxEl.classList.remove('hidden');
    refs.auditBoxEl.dataset.rec = res.recommendedAction;

    const badgeMap = {
      approve: 'Sugerencia: Aprobar (revisar SS)',
      reject: 'Sugerencia: Corregir y Rechazar',
      reassign: 'Sugerencia: Reasignar (SS)',
    };
    if (refs.auditRecBadgeEl) {
      refs.auditRecBadgeEl.textContent = badgeMap[res.recommendedAction] || 'Auditoría';
      refs.auditRecBadgeEl.className = `audit-badge rec-${res.recommendedAction}`;
    }
    refs.auditSummaryEl.textContent = res.summary;

    const rejectFindings = res.findings.filter((f) => f.fixAction && f.fixAction.tab === 'reject');
    if (refs.auditApplyAllBtnEl) {
      refs.auditApplyAllBtnEl.classList.toggle('hidden', rejectFindings.length === 0);
    }

    refs.auditListEl.textContent = '';
    if (!res.findings.length) {
      const okEl = document.createElement('div');
      okEl.className = 'audit-empty';
      okEl.textContent = '✓ Los campos de texto y selecciones automáticas cumplen las reglas.';
      refs.auditListEl.appendChild(okEl);
      return;
    }

    for (const f of res.findings) {
      const row = document.createElement('div');
      row.className = `audit-item sev-${f.severity}`;

      const info = document.createElement('div');
      info.className = 'audit-info';
      const title = document.createElement('strong');
      title.textContent = f.title;
      const detail = document.createElement('span');
      detail.textContent = f.detail;
      info.appendChild(title);
      info.appendChild(detail);

      row.appendChild(info);

      if (f.fixAction && (f.fixAction.rejectIssueId || f.fixAction.checkCorrection || f.fixAction.reassignIssueId)) {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'mini-btn';
        addBtn.textContent = f.fixAction.tab === 'reassign' ? 'Ir a Reasignar' : '+ Agregar';
        addBtn.addEventListener('click', () => {
          applyAuditFinding(f, f.fixAction.tab === 'reassign');
          setStatus('✓ Hallazgo agregado al comentario QC.');
        });
        row.appendChild(addBtn);
      }

      refs.auditListEl.appendChild(row);
    }
  }

  function renderRejectPane() {
    renderAuditBox();

    if (refs.rejectMatchFromEl && refs.rejectMatchFromEl.value !== state.rejectMatchFrom) {
      refs.rejectMatchFromEl.value = state.rejectMatchFrom;
    }
    if (refs.rejectMatchToEl && refs.rejectMatchToEl.value !== state.rejectMatchTo) {
      refs.rejectMatchToEl.value = state.rejectMatchTo;
    }

    renderChipGrid(refs.rejectMatchReasonsEl, Catalog.REJECT_MATCH_REASONS, state.rejectMatchReasons, (id) => {
      toggleArrayItem(state.rejectMatchReasons, id);
      renderRejectPane();
      syncQcCommentPreview(true);
    });

    renderAttrRows(
      refs.rejectAttrRowsEl,
      state.rejectAttributes,
      () => syncQcCommentPreview(true),
      (idx) => {
        state.rejectAttributes.splice(idx, 1);
        renderRejectPane();
        syncQcCommentPreview(true);
      }
    );

    const groupMap = {
      comments: refs.rejectGroupCommentsEl,
      notes: refs.rejectGroupNotesEl,
      reason_code: refs.rejectGroupReasonEl,
      search_url: refs.rejectGroupSearchEl,
      policy: refs.rejectGroupPolicyEl,
    };

    for (const [groupKey, container] of Object.entries(groupMap)) {
      const items = Catalog.REJECT_ISSUES.filter((i) => i.group === groupKey);
      renderChipGrid(container, items, state.rejectIssues, (id) => {
        toggleArrayItem(state.rejectIssues, id);
        renderRejectPane();
        syncQcCommentPreview(true);
      });
    }

    // Check corrections
    if (refs.rejectChecksRowsEl) {
      refs.rejectChecksRowsEl.textContent = '';
      for (const field of Catalog.CHECK_FIELDS) {
        const cur = state.rejectChecks[field.id] || { from: '', to: '' };
        const rowEl = document.createElement('div');
        rowEl.className = 'check-corr-row';

        const lbl = document.createElement('span');
        lbl.className = 'check-corr-label';
        lbl.textContent = field.label;
        lbl.title = field.rule;

        const fromSel = document.createElement('select');
        fromSel.className = 'field-input compact-sel';
        fromSel.innerHTML = `<option value="">(De)</option>${field.options
          .map((o) => `<option value="${o}">${o}</option>`)
          .join('')}`;
        fromSel.value = cur.from;
        fromSel.addEventListener('change', (e) => {
          state.rejectChecks[field.id].from = e.target.value;
          syncQcCommentPreview(true);
        });

        const arrow = document.createElement('span');
        arrow.className = 'arrow-sep';
        arrow.textContent = '→';

        const toSel = document.createElement('select');
        toSel.className = 'field-input compact-sel';
        toSel.innerHTML = `<option value="">(Sin cambio)</option>${field.options
          .map((o) => `<option value="${o}">${o}</option>`)
          .join('')}`;
        toSel.value = cur.to;
        toSel.addEventListener('change', (e) => {
          state.rejectChecks[field.id].to = e.target.value;
          syncQcCommentPreview(true);
        });

        rowEl.appendChild(lbl);
        rowEl.appendChild(fromSel);
        rowEl.appendChild(arrow);
        rowEl.appendChild(toSel);
        refs.rejectChecksRowsEl.appendChild(rowEl);
      }
    }

    if (refs.rejectNoteInputEl && refs.rejectNoteInputEl.value !== state.rejectCorrectedNote) {
      refs.rejectNoteInputEl.value = state.rejectCorrectedNote;
    }
    if (refs.rejectBulletsChkEl) {
      refs.rejectBulletsChkEl.checked = state.rejectFormatStyle === 'bullets';
    }
  }

  function renderApprovePane() {
    if (refs.approveChecklistEl) {
      refs.approveChecklistEl.textContent = '';
      Catalog.APPROVE_CHECKLIST.forEach((text, i) => {
        const lbl = document.createElement('label');
        lbl.className = 'chk-block';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = Boolean(state.approveChecks[i]);
        cb.addEventListener('change', (e) => {
          state.approveChecks[i] = Boolean(e.target.checked);
        });
        const span = document.createElement('span');
        span.textContent = text;
        lbl.appendChild(cb);
        lbl.appendChild(span);
        refs.approveChecklistEl.appendChild(lbl);
      });
    }

    if (refs.approveTemplatesEl) {
      refs.approveTemplatesEl.textContent = '';
      for (const tpl of Catalog.APPROVE_TEMPLATES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tpl-btn${state.approveTemplateId === tpl.id ? ' active' : ''}`;
        btn.textContent = tpl.label;
        btn.addEventListener('click', () => {
          state.approveTemplateId = tpl.id;
          renderApprovePane();
          syncQcCommentPreview(true);
        });
        refs.approveTemplatesEl.appendChild(btn);
      }
    }
  }

  function renderFixPane() {
    if (refs.fixTemplateGridEl) {
      refs.fixTemplateGridEl.textContent = '';
      for (const tpl of Catalog.ANNOTATOR_FIX_TEMPLATES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tpl-btn${state.fixTemplateId === tpl.id ? ' active' : ''}`;
        const cat = document.createElement('span');
        cat.className = 'tpl-cat';
        cat.textContent = tpl.category;
        const lbl = document.createElement('span');
        lbl.className = 'tpl-label';
        lbl.textContent = tpl.label;
        btn.appendChild(cat);
        btn.appendChild(lbl);
        btn.title = tpl.baseText;
        btn.addEventListener('click', () => {
          state.fixTemplateId = tpl.id;
          state.fixAttributes = Array.isArray(tpl.defaultAttributes)
            ? tpl.defaultAttributes.map((r) => ({ attr: r.attr || '', wm: r.wm || '', oc: r.oc || '' }))
            : [];
          renderFixPane();
          syncFixPreviews({ forceComment: true, forceNote: true, forceExplanation: true });
        });
        refs.fixTemplateGridEl.appendChild(btn);
      }
    }

    const activeTpl = Catalog.ANNOTATOR_FIX_TEMPLATES.find((t) => t.id === state.fixTemplateId);
    if (refs.fixHintEl) {
      refs.fixHintEl.textContent = activeTpl ? activeTpl.hint : '';
    }
    if (refs.fixAttrsBoxEl) {
      refs.fixAttrsBoxEl.classList.toggle('hidden', !activeTpl?.supportsAttributes);
    }

    renderAttrRows(
      refs.fixAttrRowsEl,
      state.fixAttributes,
      (attrNameChanged) =>
        syncFixPreviews({
          forceComment: true,
          forceNote: attrNameChanged,
          forceExplanation: true,
        }),
      (idx) => {
        state.fixAttributes.splice(idx, 1);
        renderFixPane();
        syncFixPreviews({ forceComment: true, forceNote: true, forceExplanation: true });
      }
    );

    if (refs.fixOosWmEl) refs.fixOosWmEl.checked = state.fixOosWm;
    if (refs.fixOosOcEl) refs.fixOosOcEl.checked = state.fixOosOc;
    if (refs.fixSingleEl) refs.fixSingleEl.checked = state.fixStyle !== 'multi';

    syncFixPreviews({ forceComment: true, forceNote: true, forceExplanation: true });
  }

  function runLiveAudit() {
    const snap = Adapter.extractCosmoTaskSnapshot();
    state.snapshot = snap;
    const audit = Catalog.auditCosmoTask(snap);
    state.auditResult = audit;

    if (snap.matchType) {
      state.rejectMatchFrom = snap.matchType;
    }
    if (snap.availability) state.rejectChecks.availability.from = snap.availability;
    if (snap.pricePoint) state.rejectChecks.pricePoint.from = snap.pricePoint;
    if (snap.brandCheck) state.rejectChecks.brandCheck.from = snap.brandCheck;
    if (snap.sellerPublisher) state.rejectChecks.sellerPublisher.from = snap.sellerPublisher;

    updateHeaderBadge();

    if (audit.findings.length > 0 && audit.recommendedAction === 'reject') {
      state.activeTab = 'reject';
    } else if (audit.findings.length > 0 && audit.recommendedAction === 'reassign') {
      const detectedReassignIds = [
        ...new Set(
          audit.findings
            .map((f) => f.fixAction && f.fixAction.tab === 'reassign' ? f.fixAction.reassignIssueId : null)
            .filter(Boolean)
        ),
      ];
      if (detectedReassignIds.length > 0) {
        state.reassignIssues = detectedReassignIds;
      }
      state.activeTab = 'reassign';
    }

    renderTabs();
    renderActivePane();
    syncQcCommentPreview(true);

    const errCount = audit.findings.filter((f) => f.severity === 'error').length;
    const warnCount = audit.findings.filter((f) => f.severity === 'warn').length;
    setStatus(
      errCount + warnCount > 0
        ? `Auditoría: ${errCount} error(es), ${warnCount} aviso(s) detectados.`
        : 'Auditoría: sin errores automáticos en los campos.'
    );
  }

  function setupDragging(headerEl) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;

    headerEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button')) return;
      dragging = true;
      const rect = panelEl.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      originLeft = rect.left;
      originTop = rect.top;
      panelEl.style.right = 'auto';
      panelEl.style.bottom = 'auto';
      panelEl.style.left = `${originLeft}px`;
      panelEl.style.top = `${originTop}px`;
      headerEl.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });

    headerEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const maxLeft = Math.max(8, window.innerWidth - panelEl.offsetWidth - 8);
      const maxTop = Math.max(8, window.innerHeight - panelEl.offsetHeight - 8);
      panelEl.style.left = `${Math.min(Math.max(8, originLeft + dx), maxLeft)}px`;
      panelEl.style.top = `${Math.min(Math.max(8, originTop + dy), maxTop)}px`;
    });

    const stopDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try {
        headerEl.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignorar
      }
    };

    headerEl.addEventListener('pointerup', stopDrag);
    headerEl.addEventListener('pointercancel', stopDrag);
  }

  function updateLauncherVisibility() {
    if (!launcherBtnEl) return;
    const shouldShow = showFloatingLauncher && !isVisible && Adapter.isCosmoPage();
    launcherBtnEl.classList.toggle('hidden', !shouldShow);
  }

  function buildDom() {
    if (hostEl && shadowRoot) return;
    const existing = document.getElementById(HOST_ID);
    if (existing) existing.remove();

    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.setAttribute('translate', 'no');
    hostEl.className = 'notranslate';
    hostEl.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; inset: 0; pointer-events: none;';

    shadowRoot = hostEl.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = `
      :host { all: initial; font-family: "Segoe UI", system-ui, -apple-system, sans-serif; }
      *, *::before, *::after { box-sizing: border-box; }
      button, input, textarea, select { font-family: inherit; }
      .hidden { display: none !important; }
      .launcher-btn {
        pointer-events: auto;
        position: fixed;
        right: 18px;
        bottom: 18px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 13px;
        border-radius: 999px;
        border: 1px solid rgba(52, 211, 153, 0.55);
        background: linear-gradient(135deg, #0f172a, #064e3b);
        color: #ecfdf5;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(2, 6, 23, 0.55);
        transition: transform 0.14s ease, filter 0.14s ease;
      }
      .launcher-btn:hover { transform: translateY(-1px); filter: brightness(1.1); }
      .launcher-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #34d399;
        box-shadow: 0 0 8px #34d399;
      }
      .panel {
        pointer-events: auto;
        position: fixed;
        right: 18px;
        bottom: 18px;
        width: min(510px, calc(100vw - 24px));
        max-height: calc(100vh - 28px);
        display: flex;
        flex-direction: column;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 12px;
        box-shadow: 0 22px 54px rgba(2, 6, 23, 0.8);
        font-size: 12px;
        overflow: hidden;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 9px 12px;
        background: linear-gradient(135deg, #0f172a, #064e3b 130%);
        border-bottom: 1px solid #334155;
        cursor: move;
        user-select: none;
        flex-shrink: 0;
      }
      .title-wrap { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
      .title-row { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 13px; }
      .kbd {
        font-family: ui-monospace, monospace;
        font-size: 10px;
        padding: 1px 6px;
        border-radius: 4px;
        background: rgba(52, 211, 153, 0.14);
        border: 1px solid rgba(52, 211, 153, 0.35);
        color: #6ee7b7;
      }
      .header-badge {
        font-size: 10.5px;
        color: #94a3b8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .header-badge.has-target { color: #a7f3d0; }
      .header-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .audit-trigger {
        background: rgba(16, 185, 129, 0.16);
        color: #a7f3d0;
        border: 1px solid rgba(16, 185, 129, 0.45);
        border-radius: 7px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .audit-trigger:hover { background: rgba(16, 185, 129, 0.28); }
      .close-btn {
        background: rgba(30, 41, 59, 0.9);
        color: #cbd5e1;
        border: 1px solid #334155;
        border-radius: 7px;
        width: 26px;
        height: 26px;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
      }
      .close-btn:hover { background: #334155; color: #fff; }
      .body {
        padding: 10px 12px 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
      }
      .body > * { flex-shrink: 0; }
      .tabs {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 5px;
      }
      .tab-btn {
        background: #1e293b;
        color: #94a3b8;
        border: 1px solid #334155;
        border-radius: 7px;
        padding: 6px 4px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.12s ease;
      }
      .tab-btn:hover { color: #f8fafc; border-color: #475569; }
      .tab-btn.tab-amber.active { background: rgba(245, 158, 11, 0.18); border-color: #f59e0b; color: #fde68a; }
      .tab-btn.tab-rose.active { background: rgba(244, 63, 94, 0.18); border-color: #f43f5e; color: #fecdd3; }
      .tab-btn.tab-emerald.active { background: rgba(16, 185, 129, 0.18); border-color: #10b981; color: #a7f3d0; }
      .tab-btn.tab-cyan.active { background: rgba(34, 211, 238, 0.18); border-color: #22d3ee; color: #cffafe; }
      .policy-banner {
        border-radius: 7px;
        padding: 6px 9px;
        font-size: 11px;
        line-height: 1.35;
        border: 1px solid transparent;
      }
      .banner-amber { background: rgba(245, 158, 11, 0.12); border-color: rgba(245, 158, 11, 0.35); color: #fde68a; }
      .banner-rose { background: rgba(244, 63, 94, 0.12); border-color: rgba(244, 63, 94, 0.35); color: #fecdd3; }
      .banner-emerald { background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.35); color: #a7f3d0; }
      .section-box {
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .section-title {
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: #93c5fd;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .chip-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .chip-btn {
        background: #0f172a;
        color: #cbd5e1;
        border: 1px solid #334155;
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 11px;
        cursor: pointer;
        text-align: left;
        line-height: 1.25;
      }
      .chip-btn:hover { border-color: #64748b; color: #fff; }
      .chip-btn.active {
        background: rgba(16, 185, 129, 0.2);
        border-color: #34d399;
        color: #d1fae5;
        font-weight: 600;
      }
      .field-input, .preview-area {
        width: 100%;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #334155;
        border-radius: 6px;
        padding: 5px 7px;
        font-size: 11.5px;
      }
      .field-input:focus, .preview-area:focus { outline: none; border-color: #34d399; }
      .field-input:disabled { opacity: 0.55; cursor: not-allowed; }
      .preview-area { resize: vertical; min-height: 60px; line-height: 1.38; }
      .match-row {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        gap: 6px;
        align-items: center;
      }
      .arrow-sep { color: #94a3b8; font-weight: 700; text-align: center; }
      .attr-row {
        display: grid;
        grid-template-columns: 1.05fr 1fr 1fr 24px;
        gap: 5px;
        align-items: center;
      }
      .icon-btn {
        background: #0f172a;
        color: #94a3b8;
        border: 1px solid #334155;
        border-radius: 6px;
        height: 26px;
        cursor: pointer;
      }
      .icon-btn:hover { color: #fca5a5; border-color: #ef4444; }
      .add-btn {
        align-self: flex-start;
        background: transparent;
        color: #6ee7b7;
        border: 1px dashed rgba(52, 211, 153, 0.45);
        border-radius: 6px;
        padding: 3px 8px;
        font-size: 11px;
        cursor: pointer;
      }
      .add-btn:hover { background: rgba(52, 211, 153, 0.1); }
      .check-corr-row {
        display: grid;
        grid-template-columns: 1.35fr 0.8fr auto 1fr;
        gap: 5px;
        align-items: center;
      }
      .check-corr-label { font-size: 11px; color: #cbd5e1; }
      .compact-sel { padding: 4px 5px; font-size: 11px; }
      .chk {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        color: #cbd5e1;
        cursor: pointer;
      }
      .chk input { accent-color: #10b981; }
      .chk-block {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        font-size: 11px;
        line-height: 1.32;
        color: #cbd5e1;
        cursor: pointer;
      }
      .chk-block input { margin-top: 2px; accent-color: #10b981; flex-shrink: 0; }
      .tpl-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 5px;
      }
      .tpl-btn {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        text-align: left;
        background: #0f172a;
        color: #e2e8f0;
        border: 1px solid #334155;
        border-radius: 7px;
        padding: 5px 8px;
        font-size: 11px;
        cursor: pointer;
      }
      .tpl-btn:hover { border-color: #34d399; }
      .tpl-btn.active { background: rgba(16, 185, 129, 0.2); border-color: #34d399; color: #ecfdf5; font-weight: 600; }
      .tpl-cat { font-size: 9.5px; text-transform: uppercase; color: #67e8f9; font-weight: 700; }
      .tpl-label { font-size: 11px; line-height: 1.25; }
      .hint {
        font-size: 11px;
        color: #94a3b8;
        background: rgba(15, 23, 42, 0.65);
        border-left: 2px solid #22d3ee;
        padding: 4px 8px;
        border-radius: 0 6px 6px 0;
      }
      .preview-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 600;
        color: #cbd5e1;
      }
      .preview-tools { display: flex; gap: 10px; align-items: center; }
      .mini-link {
        background: none;
        border: none;
        color: #38bdf8;
        font-size: 10.5px;
        cursor: pointer;
        padding: 0;
      }
      .mini-link:hover { text-decoration: underline; }
      .mini-btn {
        background: rgba(16, 185, 129, 0.16);
        color: #a7f3d0;
        border: 1px solid rgba(16, 185, 129, 0.4);
        border-radius: 5px;
        padding: 3px 7px;
        font-size: 10.5px;
        font-weight: 600;
        cursor: pointer;
        flex-shrink: 0;
      }
      .mini-btn:hover { background: rgba(16, 185, 129, 0.3); }
      .actions-grid {
        display: grid;
        grid-template-columns: 1.6fr 1fr;
        gap: 6px;
      }
      .note-actions-row {
        display: grid;
        grid-template-columns: 1fr auto auto;
        gap: 6px;
        align-items: center;
      }
      .btn {
        border: 1px solid #334155;
        border-radius: 7px;
        padding: 7px 10px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        background: #0f172a;
        color: #f8fafc;
      }
      .btn:hover { border-color: #475569; background: #1e293b; }
      .btn-primary {
        background: linear-gradient(135deg, #10b981, #0284c7);
        border-color: transparent;
        color: #fff;
      }
      .btn-primary:hover { filter: brightness(1.08); }
      .options-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
      .audit-box {
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .audit-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .audit-badge {
        font-size: 10.5px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
      }
      .audit-badge.rec-approve { background: rgba(16, 185, 129, 0.2); color: #a7f3d0; }
      .audit-badge.rec-reject { background: rgba(244, 63, 94, 0.2); color: #fecdd3; }
      .audit-badge.rec-reassign { background: rgba(245, 158, 11, 0.2); color: #fde68a; }
      .audit-summary { font-size: 11px; color: #cbd5e1; line-height: 1.35; }
      .audit-list { display: flex; flex-direction: column; gap: 5px; max-height: 150px; overflow-y: auto; }
      .audit-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        background: #1e293b;
        border-radius: 6px;
        padding: 6px 8px;
        border-left: 3px solid #64748b;
      }
      .audit-item.sev-error { border-left-color: #f43f5e; }
      .audit-item.sev-warn { border-left-color: #f59e0b; }
      .audit-info { display: flex; flex-direction: column; gap: 2px; font-size: 10.5px; color: #cbd5e1; }
      .audit-info strong { color: #f8fafc; font-size: 11px; }
      .audit-empty { font-size: 11px; color: #6ee7b7; }
      .status-bar { min-height: 15px; font-size: 11px; color: #6ee7b7; }
      .status-bar.is-error { color: #fca5a5; }
      .guide-details {
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 8px;
        padding: 6px 8px;
      }
      .guide-summary { cursor: pointer; font-size: 11px; font-weight: 600; color: #93c5fd; user-select: none; }
      .guide-list {
        margin-top: 6px;
        max-height: 145px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 5px;
        font-size: 11px;
        line-height: 1.35;
        color: #cbd5e1;
      }
      .guide-item {
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 6px;
        padding: 5px 7px;
        white-space: pre-line;
      }
      .guide-item strong { color: #6ee7b7; display: block; margin-bottom: 2px; }
      .author-credit {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding-top: 6px;
        border-top: 1px solid #334155;
        font-size: 10.5px;
        color: #94a3b8;
      }
      .author-credit strong { color: #cbd5e1; }
      .author-link { color: #34d399; text-decoration: none; font-weight: 600; }
      .author-link:hover { text-decoration: underline; color: #6ee7b7; }
    `;

    launcherBtnEl = document.createElement('button');
    launcherBtnEl.type = 'button';
    launcherBtnEl.className = 'launcher-btn hidden';
    launcherBtnEl.title = 'Abrir Spark QC Evaluador (Alt+Shift+Q)';
    launcherBtnEl.innerHTML = '<span class="launcher-dot"></span><span>Spark QC</span>';
    launcherBtnEl.addEventListener('click', () => {
      showPanel({});
    });

    panelEl = document.createElement('section');
    panelEl.className = 'panel hidden notranslate';
    panelEl.setAttribute('role', 'dialog');
    panelEl.setAttribute('aria-modal', 'false');
    panelEl.setAttribute('aria-label', 'Spark QC Evaluador');
    panelEl.setAttribute('translate', 'no');

    const matchOptionsHtml = ['<option value="">(Seleccionar)</option>']
      .concat(Catalog.MATCH_TYPES.map((m) => `<option value="${m}">${m}</option>`))
      .join('');

    panelEl.innerHTML = `
      <header class="header" data-drag-handle="1">
        <div class="title-wrap">
          <div class="title-row">
            <span>Spark QC · Evaluador</span>
            <span class="kbd">Alt+Shift+Q</span>
          </div>
          <div class="header-badge" id="sqc-header-badge">Listo</div>
        </div>
        <div class="header-actions">
          <button type="button" class="audit-trigger" id="sqc-audit-btn" title="Inspeccionar campos de Cosmo y detectar errores">🔍 Auditar tarea</button>
          <button type="button" class="close-btn" id="sqc-close-btn" title="Cerrar (Esc)">×</button>
        </div>
      </header>
      <div class="body">
        <div class="tabs" id="sqc-tabs"></div>

        <!-- TAB 1: REASIGNAR (SCREENSHOTS) -->
        <div id="sqc-pane-reassign" style="display:flex;flex-direction:column;gap:8px;">
          <div class="policy-banner banner-amber">
            <strong>Lineamiento #1 + Update 02/12 (Reasignación):</strong> Ante errores en screenshots (español, sin timestamp, pop-ups que tapen producto o vendedor, menús sin desplegar, advertencias faltantes o capturas de más), reasigna sin revisar rúbricas. <em>Nota: pop-ups pequeños que no cubran título/imagen/descripción/PDP ni vendedor son aceptables.</em>
          </div>
          <div class="section-box">
            <div class="section-title">Errores en Screenshots</div>
            <div class="chip-grid" id="sqc-reassign-issues"></div>
          </div>
          <div class="section-box">
            <div class="section-title">Pop-ups / Banners detectados (opcional)</div>
            <div class="chip-grid" id="sqc-reassign-popups"></div>
          </div>
          <div class="section-box">
            <label class="chk">
              <input type="checkbox" id="sqc-reassign-resubmit" checked>
              <span>Incluir recordatorio: quitar pop-ups bloqueantes, timestamp visible y re-revisar TODOS los atributos</span>
            </label>
            <div class="section-title" style="margin-top:2px;">Recomendaciones adicionales de QC (opcional · Lineamiento #2)</div>
            <div class="chip-grid" id="sqc-reassign-extra"></div>
            <input type="text" class="field-input" id="sqc-reassign-custom" placeholder="Detalle extra en inglés (ej. Twin-XL is different from Full-XL)">
          </div>
        </div>

        <!-- TAB 2: RECHAZAR (CORRECCIONES DIRECTAS) -->
        <div id="sqc-pane-reject" class="hidden" style="display:flex;flex-direction:column;gap:8px;">
          <div class="policy-banner banner-rose">
            <strong>Lineamiento #2 (Rechazo):</strong> Corrige directamente los campos erróneos en <em>Annotated answers</em>, explica qué corregiste y por qué en <em>QC comments</em>, y rechaza.
          </div>

          <div class="audit-box hidden" id="sqc-audit-box">
            <div class="audit-head">
              <span class="audit-badge" id="sqc-audit-rec">Auditoría</span>
              <button type="button" class="mini-btn hidden" id="sqc-audit-apply-all">Agregar todos al comentario</button>
            </div>
            <div class="audit-summary" id="sqc-audit-summary"></div>
            <div class="audit-list" id="sqc-audit-list"></div>
          </div>

          <div class="section-box">
            <div class="section-title">Cambio de Match Type / Rúbrica</div>
            <div class="match-row">
              <select class="field-input compact-sel" id="sqc-match-from">${matchOptionsHtml}</select>
              <span class="arrow-sep">→</span>
              <select class="field-input compact-sel" id="sqc-match-to">${matchOptionsHtml}</select>
            </div>
            <div class="chip-grid" id="sqc-reject-reasons"></div>
            <div id="sqc-reject-attr-rows" style="display:flex;flex-direction:column;gap:5px;"></div>
            <button type="button" class="add-btn" id="sqc-reject-add-attr">+ Agregar diferencia WM / OC</button>
          </div>

          <div class="section-box">
            <div class="section-title">Formato de Comentarios (Puntos 5–7 y §3)</div>
            <div class="chip-grid" id="sqc-reject-comments"></div>
            <div class="section-title" style="margin-top:4px;">Notes (N/A, Comp 404, WM 404, Keywords |)</div>
            <div class="chip-grid" id="sqc-reject-notes"></div>
            <input type="text" class="field-input" id="sqc-reject-note-input" list="spark-qc-keywords-list" placeholder="Note corregida (ej. Color|Size, N/A, Comp 404, WM 404)">
            <div class="section-title" style="margin-top:4px;">Reason Code Tags (Blank vs Item Not Available · #5)</div>
            <div class="chip-grid" id="sqc-reject-reason"></div>
            <div class="section-title" style="margin-top:4px;">Búsqueda, URL y Explanation (§12)</div>
            <div class="chip-grid" id="sqc-reject-search"></div>
            <div class="section-title" style="margin-top:4px;">Políticas Especiales (§4.1, §4.6, §7)</div>
            <div class="chip-grid" id="sqc-reject-policy"></div>
          </div>

          <div class="section-box">
            <div class="section-title">Corrección Competitor Listing Checks (NEW CV)</div>
            <div id="sqc-reject-checks" style="display:flex;flex-direction:column;gap:5px;"></div>
          </div>

          <div class="section-box">
            <div class="options-row">
              <label class="chk">
                <input type="checkbox" id="sqc-reject-bullets">
                <span>Formato en viñetas (- ...)</span>
              </label>
            </div>
            <input type="text" class="field-input" id="sqc-reject-custom" placeholder="Detalle adicional en inglés (opcional)">
          </div>
        </div>

        <!-- TAB 3: APROBAR -->
        <div id="sqc-pane-approve" class="hidden" style="display:flex;flex-direction:column;gap:8px;">
          <div class="policy-banner banner-emerald">
            <strong>Aprobar tarea:</strong> Si todo coincide y no hay cambios en <em>Annotated answers</em>, verifica los 6 puntos y aprueba.
          </div>
          <div class="section-box">
            <div class="section-title">Checklist previo a aprobar</div>
            <div id="sqc-approve-checklist" style="display:flex;flex-direction:column;gap:6px;"></div>
          </div>
          <div class="section-box">
            <div class="section-title">Comentario QC opcional al aprobar</div>
            <div class="tpl-grid" id="sqc-approve-templates"></div>
            <input type="text" class="field-input" id="sqc-approve-custom" placeholder="Nota adicional opcional">
          </div>
        </div>

        <!-- TAB 4: CORREGIR CAMPOS DEL ANOTADOR -->
        <div id="sqc-pane-fix" class="hidden" style="display:flex;flex-direction:column;gap:8px;">
          <div class="tpl-grid" id="sqc-fix-templates"></div>
          <div class="hint" id="sqc-fix-hint"></div>
          <div class="hint hidden" id="sqc-fix-newcv" style="border-left-color:#10b981;color:#a7f3d0;"></div>

          <div class="section-box hidden" id="sqc-fix-attrs-box">
            <div class="section-title">Atributos WM vs OC</div>
            <div id="sqc-fix-attr-rows" style="display:flex;flex-direction:column;gap:5px;"></div>
            <button type="button" class="add-btn" id="sqc-fix-add-attr">+ Agregar atributo</button>
          </div>

          <div class="section-box">
            <div class="options-row">
              <label class="chk"><input type="checkbox" id="sqc-fix-oos-wm"><span>OOS: WM</span></label>
              <label class="chk"><input type="checkbox" id="sqc-fix-oos-oc"><span>OOS: OC</span></label>
              <label class="chk"><input type="checkbox" id="sqc-fix-single" checked><span>Formato 1 línea</span></label>
            </div>
            <input type="text" class="field-input" id="sqc-fix-extra" placeholder="Detalle extra opcional">
          </div>

          <div class="section-box">
            <div class="preview-label-row">
              <span>Match type comments (EN)</span>
              <button type="button" class="mini-link" id="sqc-fix-reset-comment">Regenerar</button>
            </div>
            <textarea class="preview-area" id="sqc-fix-comment-preview" rows="2"></textarea>
            <div class="actions-grid">
              <button type="button" class="btn btn-primary" id="sqc-fix-paste-comment">Pegar en Match type comments</button>
              <button type="button" class="btn" id="sqc-fix-copy-comment">Copiar</button>
            </div>

            <div class="preview-label-row" style="margin-top:4px;">
              <span>Notes</span>
              <button type="button" class="mini-link" id="sqc-fix-reset-note">Regenerar</button>
            </div>
            <div class="note-actions-row">
              <input type="text" class="field-input" id="sqc-fix-note-preview">
              <button type="button" class="btn btn-primary" id="sqc-fix-paste-note">Pegar en Notes</button>
              <button type="button" class="btn" id="sqc-fix-copy-note">Copiar</button>
            </div>

            <div class="preview-label-row" style="margin-top:4px;">
              <span>Explanation / supporting comments (EN)</span>
              <button type="button" class="mini-link" id="sqc-fix-reset-exp">Regenerar</button>
            </div>
            <textarea class="preview-area" id="sqc-fix-exp-preview" rows="2"></textarea>
            <div class="actions-grid">
              <button type="button" class="btn btn-primary" id="sqc-fix-paste-exp">Pegar en Explanation</button>
              <button type="button" class="btn" id="sqc-fix-copy-exp">Copiar</button>
            </div>
          </div>
        </div>

        <!-- SALIDA COMPARTIDA: QC COMMENTS -->
        <div class="section-box" id="sqc-output-box">
          <div class="preview-label-row">
            <span>Vista previa — QC comments (EN)</span>
            <div class="preview-tools">
              <button type="button" class="mini-link" id="sqc-qc-regenerate">Regenerar</button>
              <button type="button" class="mini-link" id="sqc-qc-clear">Limpiar</button>
            </div>
          </div>
          <textarea class="preview-area" id="sqc-qc-preview" rows="3" placeholder="Selecciona opciones arriba para generar el comentario QC..."></textarea>
          <div class="options-row">
            <label class="chk">
              <input type="checkbox" id="sqc-opt-close" checked>
              <span>Cerrar panel al pegar</span>
            </label>
          </div>
          <div class="actions-grid">
            <button type="button" class="btn btn-primary" id="sqc-paste-qc">Pegar en QC comments (Ctrl+Enter)</button>
            <button type="button" class="btn" id="sqc-copy-qc">Copiar</button>
          </div>
        </div>

        <div class="status-bar" id="sqc-status"></div>

        <details class="guide-details">
          <summary class="guide-summary">Guía rápida QC (Updates 02/12 · Puntos 5–7 · Blank vs Item Not Available)</summary>
          <div class="guide-list" id="sqc-guide-list"></div>
        </details>

        <div class="author-credit">
          <span>Hecho por <strong>Jesus Faustino Hernandez Conde</strong></span>
          <a href="https://github.com/jesusfhdzcnd-ML" target="_blank" rel="noopener noreferrer" class="author-link">GitHub · @jesusfhdzcnd-ML</a>
        </div>
      </div>

      <datalist id="spark-qc-keywords-list"></datalist>
    `;

    shadowRoot.appendChild(styleEl);
    shadowRoot.appendChild(launcherBtnEl);
    shadowRoot.appendChild(panelEl);

    const datalist = shadowRoot.getElementById('spark-qc-keywords-list');
    for (const kw of [...Catalog.SPARK_NOTE_KEYWORDS, ...Catalog.SPARK_EXTRA_ATTRIBUTES]) {
      const opt = document.createElement('option');
      opt.value = kw;
      datalist.appendChild(opt);
    }

    const guideListEl = shadowRoot.getElementById('sqc-guide-list');
    for (const sec of Catalog.QC_QUICK_GUIDE_SECTIONS) {
      const item = document.createElement('div');
      item.className = 'guide-item';
      const strong = document.createElement('strong');
      strong.textContent = sec.title;
      const txt = document.createElement('span');
      txt.textContent = sec.text;
      item.appendChild(strong);
      item.appendChild(txt);
      guideListEl.appendChild(item);
    }

    refs = {
      headerBadgeEl: shadowRoot.getElementById('sqc-header-badge'),
      auditBtnEl: shadowRoot.getElementById('sqc-audit-btn'),
      closeBtnEl: shadowRoot.getElementById('sqc-close-btn'),
      tabsEl: shadowRoot.getElementById('sqc-tabs'),
      paneReassignEl: shadowRoot.getElementById('sqc-pane-reassign'),
      paneRejectEl: shadowRoot.getElementById('sqc-pane-reject'),
      paneApproveEl: shadowRoot.getElementById('sqc-pane-approve'),
      paneFixEl: shadowRoot.getElementById('sqc-pane-fix'),

      reassignIssuesEl: shadowRoot.getElementById('sqc-reassign-issues'),
      reassignPopupsEl: shadowRoot.getElementById('sqc-reassign-popups'),
      reassignResubmitChkEl: shadowRoot.getElementById('sqc-reassign-resubmit'),
      reassignExtraEl: shadowRoot.getElementById('sqc-reassign-extra'),
      reassignCustomEl: shadowRoot.getElementById('sqc-reassign-custom'),

      auditBoxEl: shadowRoot.getElementById('sqc-audit-box'),
      auditRecBadgeEl: shadowRoot.getElementById('sqc-audit-rec'),
      auditApplyAllBtnEl: shadowRoot.getElementById('sqc-audit-apply-all'),
      auditSummaryEl: shadowRoot.getElementById('sqc-audit-summary'),
      auditListEl: shadowRoot.getElementById('sqc-audit-list'),
      rejectMatchFromEl: shadowRoot.getElementById('sqc-match-from'),
      rejectMatchToEl: shadowRoot.getElementById('sqc-match-to'),
      rejectMatchReasonsEl: shadowRoot.getElementById('sqc-reject-reasons'),
      rejectAttrRowsEl: shadowRoot.getElementById('sqc-reject-attr-rows'),
      rejectAddAttrBtnEl: shadowRoot.getElementById('sqc-reject-add-attr'),
      rejectGroupCommentsEl: shadowRoot.getElementById('sqc-reject-comments'),
      rejectGroupNotesEl: shadowRoot.getElementById('sqc-reject-notes'),
      rejectNoteInputEl: shadowRoot.getElementById('sqc-reject-note-input'),
      rejectGroupReasonEl: shadowRoot.getElementById('sqc-reject-reason'),
      rejectGroupSearchEl: shadowRoot.getElementById('sqc-reject-search'),
      rejectGroupPolicyEl: shadowRoot.getElementById('sqc-reject-policy'),
      rejectChecksRowsEl: shadowRoot.getElementById('sqc-reject-checks'),
      rejectBulletsChkEl: shadowRoot.getElementById('sqc-reject-bullets'),
      rejectCustomEl: shadowRoot.getElementById('sqc-reject-custom'),

      approveChecklistEl: shadowRoot.getElementById('sqc-approve-checklist'),
      approveTemplatesEl: shadowRoot.getElementById('sqc-approve-templates'),
      approveCustomEl: shadowRoot.getElementById('sqc-approve-custom'),

      fixTemplateGridEl: shadowRoot.getElementById('sqc-fix-templates'),
      fixHintEl: shadowRoot.getElementById('sqc-fix-hint'),
      fixNewCvGuideEl: shadowRoot.getElementById('sqc-fix-newcv'),
      fixAttrsBoxEl: shadowRoot.getElementById('sqc-fix-attrs-box'),
      fixAttrRowsEl: shadowRoot.getElementById('sqc-fix-attr-rows'),
      fixAddAttrBtnEl: shadowRoot.getElementById('sqc-fix-add-attr'),
      fixOosWmEl: shadowRoot.getElementById('sqc-fix-oos-wm'),
      fixOosOcEl: shadowRoot.getElementById('sqc-fix-oos-oc'),
      fixSingleEl: shadowRoot.getElementById('sqc-fix-single'),
      fixExtraDetailEl: shadowRoot.getElementById('sqc-fix-extra'),
      fixCommentPreviewEl: shadowRoot.getElementById('sqc-fix-comment-preview'),
      fixResetCommentBtnEl: shadowRoot.getElementById('sqc-fix-reset-comment'),
      fixPasteCommentBtnEl: shadowRoot.getElementById('sqc-fix-paste-comment'),
      fixCopyCommentBtnEl: shadowRoot.getElementById('sqc-fix-copy-comment'),
      fixNotePreviewEl: shadowRoot.getElementById('sqc-fix-note-preview'),
      fixResetNoteBtnEl: shadowRoot.getElementById('sqc-fix-reset-note'),
      fixPasteNoteBtnEl: shadowRoot.getElementById('sqc-fix-paste-note'),
      fixCopyNoteBtnEl: shadowRoot.getElementById('sqc-fix-copy-note'),
      fixExplanationPreviewEl: shadowRoot.getElementById('sqc-fix-exp-preview'),
      fixResetExpBtnEl: shadowRoot.getElementById('sqc-fix-reset-exp'),
      fixPasteExpBtnEl: shadowRoot.getElementById('sqc-fix-paste-exp'),
      fixCopyExpBtnEl: shadowRoot.getElementById('sqc-fix-copy-exp'),

      qcOutputBoxEl: shadowRoot.getElementById('sqc-output-box'),
      qcPreviewEl: shadowRoot.getElementById('sqc-qc-preview'),
      qcRegenBtnEl: shadowRoot.getElementById('sqc-qc-regenerate'),
      qcClearBtnEl: shadowRoot.getElementById('sqc-qc-clear'),
      optCloseEl: shadowRoot.getElementById('sqc-opt-close'),
      pasteQcBtnEl: shadowRoot.getElementById('sqc-paste-qc'),
      copyQcBtnEl: shadowRoot.getElementById('sqc-copy-qc'),
      statusEl: shadowRoot.getElementById('sqc-status'),
    };

    setupDragging(shadowRoot.querySelector('[data-drag-handle]'));

    refs.closeBtnEl.addEventListener('click', () => hidePanel(true));
    refs.auditBtnEl.addEventListener('click', runLiveAudit);

    // Reassign events
    refs.reassignResubmitChkEl.addEventListener('change', (e) => {
      state.reassignIncludeResubmit = Boolean(e.target.checked);
      syncQcCommentPreview(true);
    });
    refs.reassignCustomEl.addEventListener('input', (e) => {
      state.reassignCustomNote = e.target.value;
      syncQcCommentPreview(true);
    });

    // Reject events
    refs.auditApplyAllBtnEl.addEventListener('click', () => {
      if (!state.auditResult) return;
      const rejectFindings = state.auditResult.findings.filter((f) => f.fixAction && f.fixAction.tab === 'reject');
      for (const f of rejectFindings) {
        applyAuditFinding(f, false);
      }
      setStatus(`✓ ${rejectFindings.length} corrección(es) agregadas al comentario QC.`);
    });
    refs.rejectMatchFromEl.addEventListener('change', (e) => {
      state.rejectMatchFrom = e.target.value;
      syncQcCommentPreview(true);
    });
    refs.rejectMatchToEl.addEventListener('change', (e) => {
      state.rejectMatchTo = e.target.value;
      syncQcCommentPreview(true);
    });
    refs.rejectAddAttrBtnEl.addEventListener('click', () => {
      state.rejectAttributes.push({ attr: '', wm: '', oc: '' });
      renderRejectPane();
      syncQcCommentPreview(true);
    });
    refs.rejectNoteInputEl.addEventListener('input', (e) => {
      state.rejectCorrectedNote = e.target.value;
      syncQcCommentPreview(true);
    });
    refs.rejectBulletsChkEl.addEventListener('change', (e) => {
      state.rejectFormatStyle = e.target.checked ? 'bullets' : 'paragraph';
      syncQcCommentPreview(true);
    });
    refs.rejectCustomEl.addEventListener('input', (e) => {
      state.rejectCustomNote = e.target.value;
      syncQcCommentPreview(true);
    });

    // Approve events
    refs.approveCustomEl.addEventListener('input', (e) => {
      state.approveCustomNote = e.target.value;
      syncQcCommentPreview(true);
    });

    // Fix events
    refs.fixAddAttrBtnEl.addEventListener('click', () => {
      state.fixAttributes.push({ attr: '', wm: '', oc: '' });
      renderFixPane();
      syncFixPreviews({ forceComment: true, forceNote: true, forceExplanation: true });
    });
    refs.fixOosWmEl.addEventListener('change', (e) => {
      state.fixOosWm = Boolean(e.target.checked);
      syncFixPreviews({ forceComment: true, forceNote: false, forceExplanation: true });
    });
    refs.fixOosOcEl.addEventListener('change', (e) => {
      state.fixOosOc = Boolean(e.target.checked);
      syncFixPreviews({ forceComment: true, forceNote: false, forceExplanation: true });
    });
    refs.fixSingleEl.addEventListener('change', (e) => {
      state.fixStyle = e.target.checked ? 'single' : 'multi';
      syncFixPreviews({ forceComment: true, forceNote: false, forceExplanation: false });
    });
    refs.fixExtraDetailEl.addEventListener('input', (e) => {
      state.fixExtraDetail = e.target.value;
      syncFixPreviews({ forceComment: true, forceNote: false, forceExplanation: true });
    });
    refs.fixCommentPreviewEl.addEventListener('input', () => {
      state.fixCommentEdited = true;
    });
    refs.fixNotePreviewEl.addEventListener('input', () => {
      state.fixNoteEdited = true;
    });
    refs.fixExplanationPreviewEl.addEventListener('input', () => {
      state.fixExplanationEdited = true;
    });
    refs.fixResetCommentBtnEl.addEventListener('click', () => {
      state.fixCommentEdited = false;
      syncFixPreviews({ forceComment: true, forceNote: false, forceExplanation: false });
    });
    refs.fixResetNoteBtnEl.addEventListener('click', () => {
      state.fixNoteEdited = false;
      syncFixPreviews({ forceComment: false, forceNote: true, forceExplanation: false });
    });
    refs.fixResetExpBtnEl.addEventListener('click', () => {
      state.fixExplanationEdited = false;
      syncFixPreviews({ forceComment: false, forceNote: false, forceExplanation: true });
    });
    refs.fixPasteCommentBtnEl.addEventListener('click', () => {
      pasteIntoCosmoOrActive({
        fieldKey: 'match_type_comments',
        text: refs.fixCommentPreviewEl.value,
        label: 'Match type comments',
      });
    });
    refs.fixCopyCommentBtnEl.addEventListener('click', () => {
      copyOnly({ text: refs.fixCommentPreviewEl.value, label: 'Match type comments' });
    });
    refs.fixPasteNoteBtnEl.addEventListener('click', () => {
      pasteIntoCosmoOrActive({
        fieldKey: 'notes',
        text: refs.fixNotePreviewEl.value,
        label: 'Notes',
      });
    });
    refs.fixCopyNoteBtnEl.addEventListener('click', () => {
      copyOnly({ text: refs.fixNotePreviewEl.value, label: 'Notes' });
    });
    refs.fixPasteExpBtnEl.addEventListener('click', () => {
      pasteIntoCosmoOrActive({
        fieldKey: 'explanation',
        text: refs.fixExplanationPreviewEl.value,
        label: 'Explanation',
      });
    });
    refs.fixCopyExpBtnEl.addEventListener('click', () => {
      copyOnly({ text: refs.fixExplanationPreviewEl.value, label: 'Explanation' });
    });

    // Shared QC output events
    refs.qcPreviewEl.addEventListener('input', () => {
      state.qcCommentEditedManually = true;
    });
    refs.qcRegenBtnEl.addEventListener('click', () => {
      state.qcCommentEditedManually = false;
      syncQcCommentPreview(true);
    });
    refs.qcClearBtnEl.addEventListener('click', () => {
      if (state.activeTab === 'reassign') {
        state.reassignIssues = [];
        state.reassignPopups = [];
        state.reassignExtraRecs = [];
        state.reassignCustomNote = '';
        refs.reassignCustomEl.value = '';
      } else if (state.activeTab === 'reject') {
        state.rejectMatchReasons = [];
        state.rejectIssues = [];
        state.rejectAttributes = [];
        state.rejectCorrectedNote = '';
        state.rejectCustomNote = '';
        state.rejectMatchTo = '';
        for (const f of Catalog.CHECK_FIELDS) {
          state.rejectChecks[f.id].to = '';
        }
        refs.rejectCustomEl.value = '';
      } else if (state.activeTab === 'approve') {
        state.approveCustomNote = '';
        refs.approveCustomEl.value = '';
      }
      state.qcCommentEditedManually = false;
      renderActivePane();
      syncQcCommentPreview(true);
    });
    refs.optCloseEl.addEventListener('change', (e) => {
      state.closeOnPaste = Boolean(e.target.checked);
    });
    refs.pasteQcBtnEl.addEventListener('click', () => {
      pasteIntoCosmoOrActive({
        fieldKey: 'qc_comments',
        text: refs.qcPreviewEl.value,
        label: 'QC comments',
        closeIfConfigured: true,
      });
    });
    refs.copyQcBtnEl.addEventListener('click', () => {
      copyOnly({ text: refs.qcPreviewEl.value, label: 'QC comments' });
    });

    panelEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        hidePanel(true);
        return;
      }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        e.stopPropagation();
        if (state.activeTab === 'fix') {
          pasteIntoCosmoOrActive({
            fieldKey: 'match_type_comments',
            text: refs.fixCommentPreviewEl.value,
            label: 'Match type comments',
          });
        } else {
          pasteIntoCosmoOrActive({
            fieldKey: 'qc_comments',
            text: refs.qcPreviewEl.value,
            label: 'QC comments',
            closeIfConfigured: true,
          });
        }
        return;
      }
      e.stopPropagation();
    });
    panelEl.addEventListener('keyup', (e) => e.stopPropagation());
    panelEl.addEventListener('keypress', (e) => e.stopPropagation());

    if (!hostEl.isConnected) {
      (document.body || document.documentElement).appendChild(hostEl);
    }
  }

  function showPanel(options = {}) {
    const active = document.activeElement;
    if (active && Adapter.isEditableElement(active)) {
      lastEditableTarget = active;
    }

    buildDom();

    if (options.initialTab && ['reassign', 'reject', 'approve', 'fix'].includes(options.initialTab)) {
      state.activeTab = options.initialTab;
    }

    state.snapshot = Adapter.extractCosmoTaskSnapshot();
    if (state.snapshot?.matchType && !state.rejectMatchFrom) {
      state.rejectMatchFrom = state.snapshot.matchType;
    }

    refs.optCloseEl.checked = state.closeOnPaste;
    renderTabs();
    renderActivePane();
    syncQcCommentPreview(true);
    updateHeaderBadge();

    panelEl.classList.remove('hidden');
    isVisible = true;
    updateLauncherVisibility();
  }

  function hidePanel(restoreFocus = false) {
    if (panelEl) {
      panelEl.classList.add('hidden');
    }
    isVisible = false;
    updateLauncherVisibility();
    if (restoreFocus && lastEditableTarget && lastEditableTarget.isConnected) {
      try {
        lastEditableTarget.focus({ preventScroll: true });
      } catch {
        // ignorar
      }
    }
  }

  document.addEventListener(
    'focusin',
    (e) => {
      const target = (typeof e.composedPath === 'function' && e.composedPath()[0]) || e.target;
      if (Adapter.isEditableElement(target)) {
        lastEditableTarget = target;
        if (isVisible) {
          updateHeaderBadge();
        }
      }
    },
    { capture: true, passive: true }
  );

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || !message.type) return false;
    if (message.type === 'PING_QC_PANEL') {
      sendResponse({ ok: true, isCosmo: Adapter.isCosmoPage() });
      return false;
    }
    if (message.type === 'SET_LAUNCHER_VISIBLE') {
      showFloatingLauncher = Boolean(message.visible);
      buildDom();
      updateLauncherVisibility();
      sendResponse({ ok: true });
      return false;
    }
    if (message.type === 'TOGGLE_QC_PANEL') {
      if (isVisible) {
        hidePanel(true);
        sendResponse({ ok: true, visible: false });
      } else {
        showPanel({ initialTab: message.initialTab });
        sendResponse({ ok: true, visible: true });
      }
      return false;
    }
    if (message.type === 'OPEN_QC_PANEL') {
      showPanel({ initialTab: message.initialTab });
      sendResponse({ ok: true, visible: true });
      return false;
    }
    return false;
  });

  // Inicializar lanzador flotante en Cosmo si está habilitado
  function initLauncher() {
    try {
      chrome.storage?.local?.get({ showFloatingLauncher: true }, (res) => {
        showFloatingLauncher = res?.showFloatingLauncher !== false;
        if (Adapter.isCosmoPage()) {
          buildDom();
          updateLauncherVisibility();
        }
      });
    } catch {
      if (Adapter.isCosmoPage()) {
        buildDom();
        updateLauncherVisibility();
      }
    }
  }

  initLauncher();
})();
