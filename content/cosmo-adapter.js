(function (root) {
  'use strict';

  const HOST_ID = '__spark_qc_panel_host__';
  const EDITABLE_INPUT_TYPES = new Set(['', 'text', 'search', 'url', 'tel', 'email', 'number']);

  function isInsideOurHost(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.id === HOST_ID) return true;
    const host = document.getElementById(HOST_ID);
    if (!host) return false;
    if (host.contains(el)) return true;
    try {
      if (el.getRootNode && el.getRootNode().host === host) return true;
    } catch {
      // ignorar
    }
    return false;
  }

  function isEditableElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (isInsideOurHost(el)) return false;
    if (el.disabled || el.readOnly) return false;
    const tag = el.tagName;
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      const inputType = String(el.type || 'text').toLowerCase();
      return EDITABLE_INPUT_TYPES.has(inputType);
    }
    if (el.isContentEditable) return true;
    return false;
  }

  function isCosmoPage() {
    try {
      return location.hostname.includes('deccanexperts.ai') || Boolean(document.body?.innerText?.includes('Annotated answers'));
    } catch {
      return false;
    }
  }

  function normalizeSpace(str) {
    return String(str || '').replace(/\s+/g, ' ').trim();
  }

  function isVisibleElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 || rect.height > 0;
  }

  function getFieldLabelText(control) {
    if (!control) return '';
    if (control.id) {
      const explicitLabel = document.querySelector(`label[for="${CSS.escape(control.id)}"]`);
      if (explicitLabel && !isInsideOurHost(explicitLabel)) {
        return normalizeSpace(explicitLabel.textContent);
      }
    }
    const aria = control.getAttribute('aria-label') || control.getAttribute('name') || control.getAttribute('placeholder') || '';
    if (aria) return normalizeSpace(aria);
    return '';
  }

  /**
   * Busca un bloque contenedor cuyo encabezado coincida con `labelPatterns` y devuelve los controles internos.
   */
  function findSectionContainerByHeading(labelPatterns, maxTextLength = 600) {
    const candidates = document.querySelectorAll('label, h1, h2, h3, h4, h5, span, p, div');
    for (const el of candidates) {
      if (isInsideOurHost(el)) continue;
      // Solo elementos hoja o encabezados cortos
      const ownText = normalizeSpace(el.textContent);
      if (!ownText || ownText.length > 65) continue;
      const matched = labelPatterns.some((rx) => rx.test(ownText));
      if (!matched) continue;

      let container = el.parentElement;
      for (let depth = 0; depth < 4 && container && container !== document.body; depth++) {
        if (isInsideOurHost(container)) break;
        const containerText = normalizeSpace(container.textContent);
        const hasControls = container.querySelector('input, textarea, select, [contenteditable="true"], img, button');
        if (hasControls && containerText.length <= maxTextLength) {
          return container;
        }
        container = container.parentElement;
      }
    }
    return null;
  }

  function findControlBySectionLabels(labelPatterns, selector = 'textarea, input[type="text"], input:not([type]), input[type="url"]') {
    const allControls = Array.from(document.querySelectorAll(selector)).filter(
      (el) => !isInsideOurHost(el) && isVisibleElement(el)
    );

    // 1. Coincidencia directa por placeholder / aria-label / label[for]
    for (const ctrl of allControls) {
      const lbl = getFieldLabelText(ctrl);
      if (lbl && labelPatterns.some((rx) => rx.test(lbl))) {
        return ctrl;
      }
    }

    // 2. Coincidencia por encabezado cercano en el mismo contenedor de campo
    const container = findSectionContainerByHeading(labelPatterns, 900);
    if (container) {
      const found = Array.from(container.querySelectorAll(selector)).find(
        (el) => !isInsideOurHost(el) && isVisibleElement(el)
      );
      if (found) return found;
    }

    return null;
  }

  function findTargetField(fieldKey) {
    switch (fieldKey) {
      case 'qc_comments':
        return findControlBySectionLabels(
          [/explain what you corrected/i, /^qc\s*comments?$/i, /qc\s*comments/i],
          'textarea, [contenteditable="true"]'
        );
      case 'match_type_comments':
        return findControlBySectionLabels(
          [/^match\s*type\s*comments?$/i, /match\s*type\s*comments/i],
          'textarea, input[type="text"], input:not([type])'
        );
      case 'notes':
        return findControlBySectionLabels(
          [/^notes?$/i],
          'textarea, input[type="text"], input:not([type])'
        );
      case 'explanation':
        return findControlBySectionLabels(
          [/explanation\s*\/\s*supporting\s*comments/i, /^explanation/i],
          'textarea, [contenteditable="true"]'
        );
      case 'search_keyword':
        return findControlBySectionLabels(
          [/^search\s*keyword$/i, /search\s*keyword/i],
          'input[type="text"], input:not([type]), textarea'
        );
      case 'competitor_url':
        return findControlBySectionLabels(
          [/^competitor\s*url$/i, /competitor\s*url/i],
          'input[type="text"], input[type="url"], input:not([type]), textarea'
        );
      default:
        return null;
    }
  }

  function readRadioGroupValue(labelPatterns) {
    const container = findSectionContainerByHeading(labelPatterns, 450);
    if (!container) return '';
    const radios = Array.from(container.querySelectorAll('input[type="radio"]')).filter((r) => !isInsideOurHost(r));
    const checked = radios.find((r) => r.checked);
    if (!checked) return '';

    const parentLabel = checked.closest('label');
    if (parentLabel) return normalizeSpace(parentLabel.textContent);
    if (checked.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(checked.id)}"]`);
      if (lbl) return normalizeSpace(lbl.textContent);
    }
    if (checked.nextSibling) {
      return normalizeSpace(checked.nextSibling.textContent || checked.value);
    }
    return normalizeSpace(checked.value);
  }

  function readCheckboxGroupValues(labelPatterns) {
    const container = findSectionContainerByHeading(labelPatterns, 600);
    if (!container) return [];
    const boxes = Array.from(container.querySelectorAll('input[type="checkbox"]')).filter((c) => !isInsideOurHost(c));
    const values = [];
    for (const box of boxes) {
      if (!box.checked) continue;
      const parentLabel = box.closest('label');
      if (parentLabel) {
        values.push(normalizeSpace(parentLabel.textContent));
        continue;
      }
      if (box.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(box.id)}"]`);
        if (lbl) {
          values.push(normalizeSpace(lbl.textContent));
          continue;
        }
      }
      if (box.value) values.push(normalizeSpace(box.value));
    }
    return values.filter(Boolean);
  }

  function readControlValue(ctrl) {
    if (!ctrl) return '';
    if (typeof ctrl.value === 'string') return normalizeSpace(ctrl.value);
    return normalizeSpace(ctrl.textContent);
  }

  function countListingImages(headingPatterns) {
    const container = findSectionContainerByHeading(headingPatterns, 2500);
    if (!container) return null;

    // En Cosmo aparece una barra de paginación tipo "< Prev   1  2   Next >"
    const pageButtons = Array.from(container.querySelectorAll('button')).filter((btn) => {
      if (isInsideOurHost(btn)) return false;
      const txt = normalizeSpace(btn.textContent);
      return /^\d+$/.test(txt);
    });
    if (pageButtons.length > 0) {
      const nums = pageButtons.map((b) => parseInt(normalizeSpace(b.textContent), 10)).filter((n) => !Number.isNaN(n));
      if (nums.length > 0) return Math.max(...nums);
    }

    // Respaldo: contar imágenes visibles dentro de la tarjeta
    const imgs = Array.from(container.querySelectorAll('img')).filter((img) => !isInsideOurHost(img));
    if (imgs.length > 0) return imgs.length;

    const text = normalizeSpace(container.textContent);
    if (/no\s+images?|no\s+screenshots?|0\s+images?/i.test(text)) return 0;
    return null;
  }

  function extractTaskHeaderInfo() {
    const bodyText = document.body ? document.body.innerText : '';
    const taskMatch = bodyText.match(/Task\s*ID\s*:\s*([A-Za-z0-9_-]+)/i);
    const taskId = taskMatch ? taskMatch[1] : '';

    let workflowLabel = '';
    if (/\bSpark\s*CV\b/i.test(bodyText)) workflowLabel = 'Spark CV';
    else if (/\bSpark\s*Val\b/i.test(bodyText)) workflowLabel = 'Spark Val';
    else if (/\bNEM\b/.test(bodyText)) workflowLabel = 'NEM';

    return { taskId, workflowLabel };
  }

  function extractCosmoTaskSnapshot() {
    const header = extractTaskHeaderInfo();

    return {
      isCosmo: isCosmoPage(),
      taskId: header.taskId,
      workflowLabel: header.workflowLabel,
      matchType: readRadioGroupValue([/^match\s*type$/i]),
      competitorUrl: readControlValue(findTargetField('competitor_url')),
      matchTypeComments: readControlValue(findTargetField('match_type_comments')),
      notes: readControlValue(findTargetField('notes')),
      sourcesOfSearch: readCheckboxGroupValues([/^source\s*of\s*search$/i]),
      searchKeyword: readControlValue(findTargetField('search_keyword')),
      availability: readRadioGroupValue([/^availability$/i]),
      pricePoint: readRadioGroupValue([/^price\s*point\s*availability$/i]),
      brandCheck: readRadioGroupValue([/^brand\s*check$/i]),
      sellerPublisher: readRadioGroupValue([/^seller\s*\/\s*publisher$/i]),
      reasonCodes: readCheckboxGroupValues([/^reason\s*code\s*tags?$/i]),
      explanation: readControlValue(findTargetField('explanation')),
      refImageCount: countListingImages([/reference\s*listing\s*images/i]),
      compImageCount: countListingImages([/competitor\s*listing\s*images/i]),
    };
  }

  function dispatchInputEvents(target, text) {
    try {
      target.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          cancelable: false,
          inputType: 'insertText',
          data: text,
        })
      );
    } catch {
      target.dispatchEvent(new Event('input', { bubbles: true }));
    }
    target.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function insertTextIntoElement(target, text) {
    if (!target || !target.isConnected || !isEditableElement(target)) {
      return { inserted: false, reason: 'no-target' };
    }

    try {
      target.focus({ preventScroll: true });
    } catch {
      target.focus();
    }

    const tag = target.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT') {
      const proto = tag === 'TEXTAREA' ? window.HTMLTextAreaElement?.prototype : window.HTMLInputElement?.prototype;
      const descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
      if (descriptor && typeof descriptor.set === 'function') {
        descriptor.set.call(target, text);
      } else {
        target.value = text;
      }
      try {
        if (typeof target.setSelectionRange === 'function') {
          target.setSelectionRange(text.length, text.length);
        }
      } catch {
        // algunos tipos no permiten setSelectionRange
      }
      dispatchInputEvents(target, text);
      return { inserted: true, method: 'value-setter' };
    }

    if (target.isContentEditable) {
      let usedExec = false;
      try {
        const range = document.createRange();
        range.selectNodeContents(target);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
          usedExec = document.execCommand('insertText', false, text);
        }
      } catch {
        usedExec = false;
      }

      if (!usedExec || target.textContent !== text) {
        target.textContent = text;
        try {
          const range = document.createRange();
          range.selectNodeContents(target);
          range.collapse(false);
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(range);
          }
        } catch {
          // ignorar
        }
        dispatchInputEvents(target, text);
      }
      return { inserted: true, method: 'contenteditable' };
    }

    return { inserted: false, reason: 'unsupported' };
  }

  async function copyTextToClipboard(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // usar respaldo
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.setAttribute('translate', 'no');
      ta.className = 'notranslate';
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
      document.body.appendChild(ta);
      ta.select();
      const copied = document.execCommand('copy');
      ta.remove();
      return copied;
    } catch {
      return false;
    }
  }

  function describeElement(el) {
    if (!el || !el.isConnected) return 'Ninguno (solo copiará al portapapeles)';
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const label = getFieldLabelText(el);
    const detail = label ? ` (${label.slice(0, 28)})` : '';
    return `<${tag}${id}>${detail}`;
  }

  const api = {
    HOST_ID,
    isInsideOurHost,
    isEditableElement,
    isCosmoPage,
    findTargetField,
    extractCosmoTaskSnapshot,
    insertTextIntoElement,
    copyTextToClipboard,
    describeElement,
  };

  root.SparkCosmoAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
