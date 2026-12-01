(() => {
  'use strict';

  const Catalog = globalThis.SparkQcCatalog;
  const tabStatusEl = document.getElementById('tabStatus');
  const popupStatusEl = document.getElementById('popupStatus');
  const btnOpenPanel = document.getElementById('btnOpenPanel');
  const optFloatingLauncher = document.getElementById('optFloatingLauncher');

  function setStatus(msg, isError = false) {
    if (!popupStatusEl) return;
    popupStatusEl.textContent = msg;
    popupStatusEl.classList.toggle('is-error', Boolean(isError));
  }

  async function copyQuick(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(`✓ ${label} copiado al portapapeles.`);
    } catch {
      setStatus(`No se pudo copiar ${label}.`, true);
    }
  }

  async function openPanel(initialTab = null) {
    setStatus('Abriendo panel...');
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'OPEN_QC_PANEL_FROM_POPUP',
        initialTab,
      });
      if (res?.ok) {
        window.close();
      } else {
        setStatus(res?.error || 'No se pudo abrir el panel en esta pestaña.', true);
      }
    } catch (err) {
      setStatus(err?.message || 'Error al abrir el panel.', true);
    }
  }

  async function init() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const url = tab?.url || '';
      const isCosmo = url.includes('cosmo.deccanexperts.ai');
      if (tabStatusEl) {
        tabStatusEl.textContent = isCosmo ? 'Cosmo QC detectado' : (tab?.title || 'Pestaña activa');
        tabStatusEl.classList.toggle('is-cosmo', isCosmo);
      }
    } catch {
      if (tabStatusEl) tabStatusEl.textContent = 'Pestaña activa';
    }

    try {
      const stored = await chrome.storage.local.get({ showFloatingLauncher: true });
      if (optFloatingLauncher) {
        optFloatingLauncher.checked = stored.showFloatingLauncher !== false;
      }
    } catch {
      // ignorar
    }
  }

  btnOpenPanel?.addEventListener('click', () => openPanel(null));

  document.querySelectorAll('.tab-pill[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => openPanel(btn.dataset.tab));
  });

  optFloatingLauncher?.addEventListener('change', async (e) => {
    const visible = Boolean(e.target.checked);
    await chrome.storage.local.set({ showFloatingLauncher: visible });
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.tabs.sendMessage(tab.id, { type: 'SET_LAUNCHER_VISIBLE', visible });
      }
    } catch {
      // pestaña sin content script
    }
    setStatus(visible ? 'Botón flotante activado en Cosmo.' : 'Botón flotante oculto.');
  });

  document.getElementById('copyExactComment')?.addEventListener('click', () => {
    copyQuick('Product and its attributes are matching', 'Punto 5 Exact Match');
  });
  document.getElementById('copyExactNote')?.addEventListener('click', () => {
    copyQuick('N/A', 'Note N/A');
  });
  document.getElementById('copyComp404')?.addEventListener('click', () => {
    copyQuick('Competitor 404 error', 'Competitor 404 error');
  });
  document.getElementById('copyWm404')?.addEventListener('click', () => {
    copyQuick('Walmart 404 error', 'Walmart 404 error');
  });
  document.getElementById('copyReassignSpanish')?.addEventListener('click', () => {
    const text = Catalog.buildReassignComment({
      issueIds: ['spanish_ss'],
      includeResubmitReminder: true,
    });
    copyQuick(text, 'Reasignación (SS español)');
  });
  document.getElementById('copyReassignTimestamp')?.addEventListener('click', () => {
    const text = Catalog.buildReassignComment({
      issueIds: ['missing_timestamp'],
      includeResubmitReminder: true,
    });
    copyQuick(text, 'Reasignación (Sin timestamp)');
  });
  document.getElementById('copyReassignPopup')?.addEventListener('click', () => {
    const text = Catalog.buildReassignComment({
      issueIds: ['popups_blocking'],
      popupIds: ['zip', 'cookies'],
      includeResubmitReminder: true,
    });
    copyQuick(text, 'Reasignación (Pop-ups)');
  });
  document.getElementById('copyReassignExtraVariant')?.addEventListener('click', () => {
    const text = Catalog.buildReassignComment({
      issueIds: ['extra_ss_variant'],
      includeResubmitReminder: false,
    });
    copyQuick(text, 'Reasignación (Capturas de más · Variante)');
  });
  document.getElementById('copyReassignMenus')?.addEventListener('click', () => {
    const text = Catalog.buildReassignComment({
      issueIds: ['unexpanded_menus'],
      includeResubmitReminder: true,
    });
    copyQuick(text, 'Reasignación (Menús sin desplegar)');
  });

  init();
})();
