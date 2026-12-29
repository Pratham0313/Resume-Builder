import { openAiGenerateModal } from '../components/aiModal.js';
import { renderAppHeader } from '../components/header.js';
import { autoFitToTargetPages, observePreviewContainer, updateScaledPreview } from '../components/preview.js';
import { showToast } from '../components/toast.js';
import { exportResumeAsJpg, exportResumeAsWord } from '../services/exportService.js';
import { matchJobDescription, store } from '../store/resumeStore.js';
import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

let savedJdText = '';

export function mountDownloadPage(container, navigate, triggerPrint) {
  let pageCount = 1;
  let exportingJpg = false;

  const render = () => {
    const snap = store.getSnapshot();
    const { data, prefs } = snap;
    const v = store.validate(data);
    const tmplLabel =
      (data.template || 'modern').charAt(0).toUpperCase() + (data.template || 'modern').slice(1);
    const match = savedJdText.trim() ? matchJobDescription(savedJdText, data) : null;

    const scoreClass =
      v.score >= 80 ? '' : v.score >= 55 ? 'score-badge--mid' : 'score-badge--low';

    container.innerHTML = `
      ${renderAppHeader('download')}
      <main id="main-content" class="page-main" style="gap:24px;">
        <div class="download-grid">
          <!-- Left Column: Checklist, PDF / JPG / Word Downloads, AI Generate & JD Matcher -->
          <section class="card" style="display:flex;flex-direction:column;gap:20px;">
            <div>
              <h1 style="font-size:24px;font-weight:700;letter-spacing:-0.015em;">Ready to download</h1>
              <p class="text-muted" style="font-size:14.5px;margin-top:4px;">
                Download your resume in <strong>PDF</strong>, <strong>JPG</strong>, or <strong>Word (.doc)</strong> — free, with no watermarks.
              </p>
            </div>

            <!-- ATS Readiness Score -->
            <div class="score-ring-card">
              <div class="score-badge ${scoreClass} tabular-nums">${v.score}%</div>
              <div>
                <strong style="display:block;font-size:15px;">Resume readiness score</strong>
                <span class="text-muted" style="font-size:13.5px;">
                  ${
                    v.score >= 85
                      ? 'Strong, ATS-friendly and ready to send!'
                      : v.score >= 60
                      ? 'Good foundation — review tips below to boost impact.'
                      : 'Add the required details and more content for best results.'
                  }
                </span>
              </div>
            </div>

            <!-- Pre-download Checklist -->
            <div style="display:flex;flex-direction:column;gap:8px;">
              <h2 style="font-size:16px;font-weight:700;">Pre-download checklist</h2>
              <ul class="checklist">
                <li class="checklist__item ${
                  v.hasName && v.hasContact && v.emailFormatOk
                    ? 'checklist__item--ok'
                    : v.hasName && v.hasContact
                    ? 'checklist__item--warn'
                    : 'checklist__item--error'
                }">
                  ${icon(v.hasName && v.hasContact ? (v.emailFormatOk ? 'checkCircle' : 'alert') : 'error')}
                  <div>
                    <strong>${
                      v.hasName && v.hasContact
                        ? v.emailFormatOk
                          ? 'Contact details complete'
                          : 'Check email format'
                        : 'Missing required contact info'
                    }</strong>
                    <span>${
                      !v.hasName
                        ? 'Full name is required.'
                        : !v.hasContact
                        ? 'Add at least an email or phone number.'
                        : !v.emailFormatOk
                        ? 'Your email address looks incomplete.'
                        : 'Name and contact details are ready.'
                    }</span>
                  </div>
                </li>

                <li class="checklist__item ${
                  pageCount <= 1 ? 'checklist__item--ok' : 'checklist__item--warn'
                }" id="dl-page-check">
                  ${icon(pageCount <= 1 ? 'checkCircle' : 'alert')}
                  <div>
                    <strong id="dl-page-check-title">${
                      pageCount <= 1 ? 'Fits cleanly on 1 A4 page' : `Spans ${pageCount} A4 pages`
                    }</strong>
                    <span id="dl-page-check-sub">${
                      pageCount <= 1
                        ? 'Margins and spacing checked for clean printing.'
                        : 'Click "Auto-fit 1 page" below to tighten cleanly.'
                    }</span>
                  </div>
                </li>

                ${
                  v.warnings.length > 0 && v.warnings[0]
                    ? `
                  <li class="checklist__item checklist__item--warn">
                    ${icon('alert')}
                    <div>
                      <strong>Helpful tip</strong>
                      <span>${escapeHtml(v.warnings[0])}</span>
                    </div>
                  </li>
                `
                    : ''
                }
              </ul>
            </div>

            <!-- Downloads: PDF, JPG, and Word (.doc) ONLY -->
            <div style="display:flex;flex-direction:column;gap:10px;">
              <h2 style="font-size:15px;font-weight:700;">Download format</h2>

              <button type="button" class="btn btn--primary btn--full" id="btn-save-pdf">
                ${icon('pdf')}<span>Download PDF</span>
              </button>

              <div class="export-grid">
                <button type="button" class="btn btn--secondary btn--sm" id="btn-export-jpg" ${exportingJpg ? 'disabled' : ''}>
                  ${icon('image')}<span>${exportingJpg ? 'Creating JPG…' : 'Download JPG'}</span>
                </button>
                <button type="button" class="btn btn--secondary btn--sm" id="btn-export-word">
                  ${icon('fileText')}<span>Download Word</span>
                </button>
              </div>

              <p class="field__hint" style="text-align:center;">
                PDF uses selectable text (in print dialog choose <strong>"Save as PDF"</strong> · A4). Word opens cleanly in MS Word &amp; Google Docs.
              </p>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:6px;">
                <button type="button" class="btn btn--ai btn--sm" id="btn-dl-ai">
                  ${icon('wand')}<span>Generate</span>
                </button>
                <button type="button" class="btn btn--secondary btn--sm" id="btn-dl-fit">
                  ${icon('fit')}<span>Auto-fit 1 page</span>
                </button>
              </div>

              <a href="#editor" class="btn btn--ghost btn--full" style="margin-top:2px;">
                ${icon('arrowBack')}<span>Back to Editor</span>
              </a>
            </div>

            <!-- Bonus Feature: Job Description Keyword Matcher -->
            <div class="jd-box">
              <div>
                <h2 style="font-size:15px;font-weight:700;display:flex;align-items:center;gap:6px;">
                  ${icon('search')}<span>Job keyword match</span>
                  <span class="pill pill--subtle">Bonus</span>
                </h2>
                <p class="text-muted" style="font-size:13px;margin-top:2px;">
                  Paste a job description to see which keywords your resume already covers.
                </p>
              </div>
              <textarea
                id="jd-input"
                class="field__textarea"
                rows="3"
                placeholder="Paste job requirements or description here..."
              >${escapeHtml(savedJdText)}</textarea>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn--soft btn--sm" id="btn-match-jd">Check match</button>
                ${
                  savedJdText
                    ? `<button type="button" class="btn btn--ghost btn--sm" id="btn-clear-jd">Clear</button>`
                    : ''
                }
              </div>

              ${
                match && match.total > 0
                  ? `
                <div style="display:flex;flex-direction:column;gap:10px;background:#f7f9fc;padding:12px;border-radius:8px;border:1px solid var(--outline-variant);">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:13.5px;">
                    <strong>Keyword coverage</strong>
                    <span class="tabular-nums" style="font-weight:700;color:${
                      match.percent >= 65 ? 'var(--ok)' : 'var(--warn)'
                    };">${match.percent}% (${match.matched.length}/${match.total})</span>
                  </div>
                  ${
                    match.matched.length
                      ? `
                    <div>
                      <span style="font-size:12px;font-weight:600;color:var(--ok);">Matched</span>
                      <div class="chip-row" style="margin-top:4px;">
                        ${match.matched.map((k) => `<span class="chip chip--ok">✓ ${escapeHtml(k)}</span>`).join('')}
                      </div>
                    </div>
                  `
                      : ''
                  }
                  ${
                    match.missing.length
                      ? `
                    <div>
                      <span style="font-size:12px;font-weight:600;color:var(--warn);">Missing — click to add to Skills</span>
                      <div class="chip-row" style="margin-top:4px;">
                        ${match.missing
                          .map(
                            (k) =>
                              `<button type="button" class="chip chip--miss" data-add-missing="${escapeHtml(k)}">+ ${escapeHtml(k)}</button>`
                          )
                          .join('')}
                      </div>
                    </div>
                  `
                      : '<p style="font-size:13px;color:var(--ok);font-weight:600;">Great — all top keywords are covered!</p>'
                  }
                </div>
              `
                  : ''
              }
            </div>
          </section>

          <!-- Right Column: Final Scaled A4 Preview -->
          <aside aria-label="Final A4 resume preview" style="display:flex;flex-direction:column;gap:8px;min-width:0;">
            <div class="preview-toolbar">
              <span>Final A4 preview · <strong>${tmplLabel}</strong> template</span>
              <span id="dl-page-label" class="tabular-nums" style="font-weight:600;color:${
                pageCount <= 1 ? 'var(--ok)' : 'var(--caution)'
              };">${pageCount} ${pageCount === 1 ? 'page' : 'pages'}</span>
            </div>
            <div id="dl-a4-viewport" class="a4-viewport"></div>
          </aside>
        </div>
      </main>
    `;

    const viewport = container.querySelector('#dl-a4-viewport');
    const syncPageMeta = (pages) => {
      pageCount = pages;
      const lbl = container.querySelector('#dl-page-label');
      if (lbl) {
        lbl.textContent = `${pages} ${pages === 1 ? 'page' : 'pages'}`;
        lbl.style.color = pages <= 1 ? 'var(--ok)' : 'var(--caution)';
      }
      const checkItem = container.querySelector('#dl-page-check');
      const checkTitle = container.querySelector('#dl-page-check-title');
      const checkSub = container.querySelector('#dl-page-check-sub');
      if (checkItem && checkTitle && checkSub) {
        checkItem.className = `checklist__item ${
          pages <= 1 ? 'checklist__item--ok' : 'checklist__item--warn'
        }`;
        checkTitle.textContent =
          pages <= 1 ? 'Fits cleanly on 1 A4 page' : `Spans ${pages} A4 pages`;
        checkSub.textContent =
          pages <= 1
            ? 'Margins and spacing checked for clean printing.'
            : 'Click "Auto-fit 1 page" below to tighten cleanly.';
      }
    };

    const drawPreview = () =>
      updateScaledPreview(viewport, store.getSnapshot().data, store.getSnapshot().prefs, syncPageMeta);
    drawPreview();
    observePreviewContainer(viewport, drawPreview);

    container.querySelector('#btn-save-pdf')?.addEventListener('click', () => {
      if (!v.hasName || !v.hasContact) {
        showToast('Tip: Add your name and email/phone before printing', 'warn', 3600);
      }
      triggerPrint();
    });

    container.querySelector('#btn-export-jpg')?.addEventListener('click', async () => {
      if (exportingJpg) return;
      exportingJpg = true;
      const btn = container.querySelector('#btn-export-jpg');
      if (btn) {
        btn.disabled = true;
        btn.querySelector('span:last-child').textContent = 'Creating JPG…';
      }
      try {
        const snapNow = store.getSnapshot();
        const fname = await exportResumeAsJpg(snapNow.data, snapNow.prefs);
        showToast(`Downloaded ${fname}`, 'ok');
      } catch (err) {
        showToast(err?.message || 'Could not generate JPG', 'warn');
      } finally {
        exportingJpg = false;
        const btnNow = container.querySelector('#btn-export-jpg');
        if (btnNow) {
          btnNow.disabled = false;
          btnNow.querySelector('span:last-child').textContent = 'Download JPG';
        }
      }
    });

    container.querySelector('#btn-export-word')?.addEventListener('click', () => {
      try {
        const snapNow = store.getSnapshot();
        const fname = exportResumeAsWord(snapNow.data, snapNow.prefs);
        showToast(`Downloaded ${fname}`, 'ok');
      } catch (err) {
        showToast(err?.message || 'Could not export Word document', 'warn');
      }
    });

    container.querySelector('#btn-dl-ai')?.addEventListener('click', () => {
      openAiGenerateModal({
        navigate,
        onApplied: (targetPages) => {
          const res = autoFitToTargetPages(targetPages);
          render();
          showToast(
            `AI enhanced & fitted ~${res.fillPct}% of ${targetPages} page${targetPages > 1 ? 's' : ''} (${res.density}, ${Math.round(res.fontScale * 100)}% font)!`,
            'ok',
            4000
          );
        },
      });
    });

    container.querySelector('#btn-dl-fit')?.addEventListener('click', () => {
      const res = autoFitToTargetPages(1);
      render();
      showToast(
        res.fit
          ? `Fitted & filled ~${res.fillPct}% of 1 A4 page (${res.density}, ${Math.round(res.fontScale * 100)}% font)`
          : 'Compacted as much as possible — trim a few bullets for 1 page',
        res.fit ? 'ok' : 'warn'
      );
    });

    container.querySelector('#btn-match-jd')?.addEventListener('click', () => {
      savedJdText = container.querySelector('#jd-input')?.value || '';
      render();
    });

    container.querySelector('#btn-clear-jd')?.addEventListener('click', () => {
      savedJdText = '';
      render();
    });

    container.querySelectorAll('[data-add-missing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kw = btn.dataset.addMissing;
        const formatted = kw.length <= 4 ? kw.toUpperCase() : kw.charAt(0).toUpperCase() + kw.slice(1);
        store.addSkill(formatted);
        showToast(`Added "${formatted}" to Skills`, 'ok');
        render();
      });
    });
  };

  render();
}
