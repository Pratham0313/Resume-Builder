import { store } from '../store/resumeStore.js';
import { renderResume } from '../templates/renderTemplate.js';

const A4_WIDTH_PX = 794; // 210mm @ 96dpi
const A4_HEIGHT_PX = 1123; // 297mm @ 96dpi

const observers = new Set();

export function cleanupPreviewObservers() {
  for (const obs of observers) {
    obs.disconnect();
  }
  observers.clear();
}

/**
 * Mounts and scales an A4 resume sheet cleanly into a container element,
 * computes approximate page count, and optionally renders visual page-break markers.
 */
export function updateScaledPreview(viewportEl, data, prefs = {}, onPageInfo) {
  if (!viewportEl) return;
  let scaler = viewportEl.querySelector('.a4-scaler');
  if (!scaler) {
    scaler = document.createElement('div');
    scaler.className = 'a4-scaler';
    viewportEl.innerHTML = '';
    viewportEl.appendChild(scaler);
  }

  scaler.innerHTML = renderResume(data, prefs);

  const measureAndScale = () => {
    const availableWidth = viewportEl.clientWidth;
    if (!availableWidth || availableWidth <= 0) return;
    const scale = Math.min(availableWidth / A4_WIDTH_PX, 1.05);
    const sheetEl = scaler.querySelector('.resume-sheet');
    const naturalHeight = Math.max(sheetEl ? sheetEl.scrollHeight : scaler.scrollHeight, A4_HEIGHT_PX);

    // Measure exact overflow against logical A4 height (tolerance of 8px)
    const pages = Math.max(1, Math.ceil((naturalHeight - 8) / A4_HEIGHT_PX));

    // Visual page break lines (hidden in print)
    scaler.querySelectorAll('.page-break-line').forEach((n) => n.remove());
    if (prefs.showPageBreaks !== false && pages > 1) {
      for (let p = 1; p < pages; p++) {
        const marker = document.createElement('div');
        marker.className = 'page-break-line';
        marker.style.top = `${p * A4_HEIGHT_PX}px`;
        marker.innerHTML = `<span>Page ${p + 1} starts here (approx.)</span>`;
        scaler.appendChild(marker);
      }
    }

    scaler.style.transform = `scale(${scale})`;
    viewportEl.style.height = `${Math.round(naturalHeight * scale)}px`;

    if (typeof onPageInfo === 'function') {
      onPageInfo(pages, naturalHeight);
    }
  };

  requestAnimationFrame(measureAndScale);
}

/**
 * Smart Two-Way "Fill & Fit" A4 Engine:
 * - If content is SHORT / sparse: raises font size (up to 124%) AND increases section/entry spacing
 *   so the resume looks full, bold, and fills ~92%–97% of the A4 sheet cleanly!
 * - If content is TOO TALL: steps down density, spacing, and font size (down to 82%)
 *   so it fits cleanly on the exact target number of A4 pages without awkward overflow.
 */
export function autoFitToTargetPages(targetPages = 1) {
  const targetHeight = targetPages * A4_HEIGHT_PX;
  const maxSafeHeight = targetHeight - 8;
  const snap = store.getSnapshot();
  const data = snap.data;

  // Measure offscreen at logical 794px width so result is accurate regardless of screen size
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px;visibility:hidden;pointer-events:none;';
  document.body.appendChild(probe);

  const measure = (density, fontScale, gapScale) => {
    probe.innerHTML = renderResume(data, {
      ...snap.prefs,
      density,
      fontScale,
      gapScale,
    });
    const sheet = probe.querySelector('.resume-sheet');
    if (!sheet) return A4_HEIGHT_PX;
    sheet.style.minHeight = '0px';
    const grid = sheet.querySelector('.m-grid');
    if (grid) grid.style.minHeight = '0px';
    return sheet.scrollHeight;
  };

  // Ordered from largest/fullest to most compact so we pick the FIRST preset that fills nicely without overflowing!
  const candidates =
    targetPages === 1
      ? [
          { density: 'spacious', fontScale: 1.22, gapScale: 1.55 },
          { density: 'spacious', fontScale: 1.18, gapScale: 1.45 },
          { density: 'spacious', fontScale: 1.14, gapScale: 1.35 },
          { density: 'spacious', fontScale: 1.10, gapScale: 1.25 },
          { density: 'spacious', fontScale: 1.06, gapScale: 1.15 },
          { density: 'spacious', fontScale: 1.02, gapScale: 1.05 },
          { density: 'normal', fontScale: 1.08, gapScale: 1.15 },
          { density: 'normal', fontScale: 1.04, gapScale: 1.05 },
          { density: 'normal', fontScale: 1.0, gapScale: 1.0 },
          { density: 'compact', fontScale: 1.02, gapScale: 1.0 },
          { density: 'compact', fontScale: 0.98, gapScale: 0.92 },
          { density: 'compact', fontScale: 0.94, gapScale: 0.86 },
          { density: 'compact', fontScale: 0.9, gapScale: 0.82 },
          { density: 'compact', fontScale: 0.86, gapScale: 0.8 },
          { density: 'compact', fontScale: 0.82, gapScale: 0.78 },
        ]
      : [
          { density: 'spacious', fontScale: 1.12, gapScale: 1.35 },
          { density: 'spacious', fontScale: 1.05, gapScale: 1.15 },
          { density: 'normal', fontScale: 1.04, gapScale: 1.1 },
          { density: 'normal', fontScale: 1.0, gapScale: 1.0 },
          { density: 'compact', fontScale: 0.96, gapScale: 0.92 },
          { density: 'compact', fontScale: 0.9, gapScale: 0.85 },
          { density: 'compact', fontScale: 0.84, gapScale: 0.8 },
        ];

  let chosen = { density: 'compact', fontScale: 0.82, gapScale: 0.78 };
  let chosenHeight = 0;
  let found = false;

  for (const c of candidates) {
    const h = measure(c.density, c.fontScale, c.gapScale);
    if (h <= maxSafeHeight) {
      chosen = c;
      chosenHeight = h;
      found = true;
      break;
    }
  }
  if (!found) {
    chosenHeight = measure(chosen.density, chosen.fontScale, chosen.gapScale);
  }

  document.body.removeChild(probe);
  store.setPref('density', chosen.density);
  store.setPref('fontScale', chosen.fontScale);
  store.setPref('gapScale', chosen.gapScale);

  const fillPct = Math.min(100, Math.round((chosenHeight / targetHeight) * 100));
  return {
    density: chosen.density,
    fontScale: chosen.fontScale,
    gapScale: chosen.gapScale,
    fillPct,
    fit: found,
  };
}

export function observePreviewContainer(viewportEl, callback) {
  if (!viewportEl || typeof ResizeObserver === 'undefined') return null;
  const obs = new ResizeObserver(() => callback());
  obs.observe(viewportEl);
  observers.add(obs);
  return obs;
}
