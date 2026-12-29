import { renderAppHeader } from '../components/header.js';
import { observePreviewContainer } from '../components/preview.js';
import { showToast } from '../components/toast.js';
import { SAMPLE_EXPERIENCED, SAMPLE_FRESHER } from '../data/samples.js';
import { store, TEMPLATE_LIST } from '../store/resumeStore.js';
import { renderResume } from '../templates/renderTemplate.js';
import { icon } from '../utils/icons.js';

let useSamplePreview = false;

export function mountTemplatesPage(container, navigate) {
  const render = () => {
    const { data, prefs } = store.getSnapshot();
    const activeTmpl = data.template || 'modern';

    container.innerHTML = `
      ${renderAppHeader('templates')}
      <main id="main-content" class="page-main" style="gap:24px;">
        <div class="template-toolbar">
          <div style="display:flex;flex-direction:column;gap:4px;">
            <h1 style="font-size:26px;font-weight:700;letter-spacing:-0.015em;">Choose a template</h1>
            <p class="text-muted" style="max-width:60ch;font-size:15px;">
              Choose between <strong>Classic</strong> and <strong>Fresher</strong> — switch anytime without losing your data. <strong>Modern</strong> is coming soon!
            </p>
          </div>

          <label class="toggle-card" style="padding:8px 14px;background:var(--paper);gap:10px;">
            <span style="font-size:13.5px;font-weight:600;">Preview with sample data</span>
            <input type="checkbox" id="tmpl-sample-toggle" ${useSamplePreview ? 'checked' : ''} />
          </label>
        </div>

        <div class="templates-grid">
          ${TEMPLATE_LIST.map((t) => {
            if (t.comingSoon) {
              return `
                <article class="template-card" style="opacity:0.82;border-style:dashed;" data-template="${t.id}" aria-disabled="true">
                  <div style="display:flex;flex-direction:column;gap:16px;">
                    <header class="template-card__head">
                      <div>
                        <h2>${t.name}</h2>
                        <p class="text-muted" style="font-size:13.5px;">${t.subtitle}</p>
                      </div>
                      <span class="pill pill--pen">Coming Soon</span>
                    </header>

                    <div class="template-card__preview-box">
                      <div style="aspect-ratio:210/260;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:var(--paper);border:1px dashed var(--outline-variant);border-radius:3px;padding:24px;text-align:center;">
                        <div style="width:48px;height:48px;border-radius:12px;background:var(--pen-container);color:var(--pen);display:inline-flex;align-items:center;justify-content:center;">
                          ${icon('spark')}
                        </div>
                        <strong style="font-size:16px;color:var(--ink);">Coming Soon</strong>
                        <p style="font-size:13.5px;color:var(--ink-muted);max-width:26ch;">
                          We're polishing a cleaner, more compact Modern layout for A4 sheets.
                        </p>
                      </div>
                    </div>

                    <p style="font-size:14.5px;color:var(--ink-muted);">${t.description}</p>
                  </div>

                  <footer>
                    <button type="button" class="btn btn--secondary btn--full" disabled>
                      <span>Coming Soon</span>
                    </button>
                  </footer>
                </article>
              `;
            }

            const isSelected = t.id === activeTmpl;
            const previewData = useSamplePreview
              ? t.id === 'fresher'
                ? SAMPLE_FRESHER
                : SAMPLE_EXPERIENCED
              : data;

            return `
              <article class="template-card ${isSelected ? 'template-card--selected' : ''}" data-template="${t.id}">
                <div style="display:flex;flex-direction:column;gap:16px;">
                  <header class="template-card__head">
                    <div>
                      <h2>${t.name}</h2>
                      <p class="text-muted" style="font-size:13.5px;">${t.subtitle}</p>
                    </div>
                    ${
                      isSelected
                        ? `<span class="pill pill--pen">${icon('check')}<span>Selected</span></span>`
                        : ''
                    }
                  </header>

                  <div class="template-card__preview-box">
                    <div class="template-card__preview-scale" data-tmpl-scale="${t.id}">
                      <div class="template-card__preview-inner">
                        ${renderResume(previewData, prefs, { forceTemplate: t.id })}
                      </div>
                    </div>
                  </div>

                  <p style="font-size:14.5px;color:var(--ink);">${t.description}</p>
                </div>

                <footer>
                  <button
                    type="button"
                    class="btn ${isSelected ? 'btn--primary' : 'btn--secondary'} btn--full"
                    data-select-template="${t.id}"
                  >
                    <span>${isSelected ? 'Selected · Open Editor' : `Use ${t.name}`}</span>
                  </button>
                </footer>
              </article>
            `;
          }).join('')}
        </div>
      </main>
    `;

    // Scale each miniature live A4 preview cleanly
    const scaleAll = () => {
      container.querySelectorAll('[data-tmpl-scale]').forEach((box) => {
        const inner = box.querySelector('.template-card__preview-inner');
        if (!inner) return;
        const w = box.clientWidth;
        if (w > 0) {
          inner.style.transform = `scale(${w / 794})`;
        }
      });
    };
    requestAnimationFrame(scaleAll);
    const firstBox = container.querySelector('[data-tmpl-scale]');
    if (firstBox) observePreviewContainer(firstBox, scaleAll);

    container.querySelector('#tmpl-sample-toggle')?.addEventListener('change', (e) => {
      useSamplePreview = e.target.checked;
      render();
    });

    container.querySelectorAll('[data-select-template]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.selectTemplate;
        store.setTemplate(id);
        showToast(`Using ${id.charAt(0).toUpperCase() + id.slice(1)} template`, 'ok');
        navigate('editor');
      });
    });
  };

  render();
}

