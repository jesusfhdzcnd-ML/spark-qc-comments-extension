const RESTRICTED_PREFIXES = [
  'chrome://',
  'chrome-extension://',
  'edge://',
  'about:',
  'view-source:',
  'devtools://',
];

function isRestrictedTabUrl(url) {
  if (!url) return true;
  const lower = String(url).toLowerCase();
  if (RESTRICTED_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return true;
  }
  if (
    lower.startsWith('https://chrome.google.com/webstore') ||
    lower.startsWith('https://chromewebstore.google.com') ||
    lower.startsWith('https://microsoftedge.microsoft.com/addons')
  ) {
    return true;
  }
  return false;
}

async function ensureContentScripts(tabId) {
  try {
    const pong = await chrome.tabs.sendMessage(tabId, { type: 'PING_QC_PANEL' });
    if (pong?.ok) return;
  } catch {
    // El content script aún no está cargado en esta pestaña
  }

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['shared/qc-catalog.js', 'content/cosmo-adapter.js', 'content/qc-panel.js'],
  });
}

async function openOrTogglePanelInTab(tab, { mode = 'TOGGLE_QC_PANEL', initialTab = null } = {}) {
  if (!tab?.id || isRestrictedTabUrl(tab.url)) {
    throw new Error('Esta página interna del navegador no permite inyectar el panel flotante.');
  }
  await ensureContentScripts(tab.id);
  return chrome.tabs.sendMessage(tab.id, {
    type: mode,
    initialTab,
  });
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'toggle-qc-panel') return;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    await openOrTogglePanelInTab(tab, { mode: 'TOGGLE_QC_PANEL' });
  } catch {
    // Ignorar en pestañas restringidas
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== 'OPEN_QC_PANEL_FROM_POPUP') return false;

  (async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab) {
        sendResponse({ ok: false, error: 'No se encontró una pestaña activa.' });
        return;
      }
      const res = await openOrTogglePanelInTab(tab, {
        mode: 'OPEN_QC_PANEL',
        initialTab: message.initialTab || null,
      });
      sendResponse({ ok: true, res });
    } catch (err) {
      sendResponse({ ok: false, error: err?.message || String(err) });
    }
  })();

  return true;
});
