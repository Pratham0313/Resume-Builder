import './styles/tokens.css';
import './styles/app.css';
import './styles/templates.css';
import './styles/print.css';

import { cleanupPreviewObservers } from './components/preview.js';
import { mountDownloadPage } from './pages/download.js';
import { mountEditorPage } from './pages/editor.js';
import { mountHomePage } from './pages/home.js';
import { mountTemplatesPage } from './pages/templates.js';
import { store } from './store/resumeStore.js';
import { renderResume } from './templates/renderTemplate.js';
import { sanitizeFilename } from './utils/escape.js';

const appEl = document.getElementById('app');
const printRoot = document.getElementById('print-root');
let currentPageCleanup = null;

function syncPrintRoot() {
  const { data, prefs } = store.getSnapshot();
  if (printRoot) {
    printRoot.innerHTML = renderResume(data, prefs);
  }
}

function triggerPrint() {
  syncPrintRoot();
  const { data } = store.getSnapshot();
  const prevTitle = document.title;
  const pdfTitle = `${sanitizeFilename(data.personal.name, 'Resume')}_Resume`;
  document.title = pdfTitle;

  const restore = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);

  // Small frame delay lets browser lay out fonts & images cleanly
  setTimeout(() => {
    window.print();
    setTimeout(restore, 1500);
  }, 60);
}

// Also keep #print-root fresh if the user hits Ctrl+P / Cmd+P directly
window.addEventListener('beforeprint', syncPrintRoot);

function parseRoute() {
  const hash = (window.location.hash || '#home').replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (['home', 'templates', 'editor', 'download'].includes(hash)) {
    return hash;
  }
  return 'home';
}

function navigate(route) {
  if (parseRoute() === route) {
    renderRoute(route);
  } else {
    window.location.hash = `#${route}`;
  }
}

function renderRoute(route) {
  if (currentPageCleanup) {
    currentPageCleanup();
    currentPageCleanup = null;
  }
  cleanupPreviewObservers();
  window.scrollTo({ top: 0, behavior: 'instant' });

  const titles = {
    home: 'DraftPaper — Free ATS Resume Builder',
    templates: 'Templates — DraftPaper',
    editor: 'Editor — DraftPaper',
    download: 'Download PDF — DraftPaper',
  };
  document.title = titles[route] || titles.home;

  if (route === 'templates') {
    currentPageCleanup = mountTemplatesPage(appEl, navigate);
  } else if (route === 'editor') {
    currentPageCleanup = mountEditorPage(appEl, navigate, triggerPrint);
  } else if (route === 'download') {
    currentPageCleanup = mountDownloadPage(appEl, navigate, triggerPrint);
  } else {
    currentPageCleanup = mountHomePage(appEl, navigate);
  }

  syncPrintRoot();
}

window.addEventListener('hashchange', () => renderRoute(parseRoute()));

// Boot app
renderRoute(parseRoute());

