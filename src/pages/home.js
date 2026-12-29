import { renderAppHeader } from '../components/header.js';
import { openImportJsonModal } from '../components/modals.js';
import { showToast } from '../components/toast.js';
import { store } from '../store/resumeStore.js';
import { renderResume } from '../templates/renderTemplate.js';
import { escapeHtml, sanitizeFilename, triggerDownload } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function mountHomePage(container, navigate) {
  const snap = store.getSnapshot();
  const { data, prefs, profile, profiles, hasCustomSave } = snap;
  const tmplLabel =
    (data.template || 'classic').charAt(0).toUpperCase() + (data.template || 'classic').slice(1);
  const hasName = Boolean(data.personal.name.trim());
  const displayName = hasName ? data.personal.name.trim() : (hasCustomSave ? profile.title : '');

  container.innerHTML = `
    ${renderAppHeader('home')}
    <main id="main-content" class="page-main">
      <!-- Hero Section -->
      <section class="home-hero">
        <div class="home-hero__copy">
          <div class="pill pill--ok">
            ${icon('verified')}
            <span>Free PDF · No login to start · Works on phones</span>
          </div>

          <h1 class="hero-title">Write a clear resume.<br/>Download a free PDF.</h1>

          <p class="hero-subtitle">
            Start typing right away—your work autosaves privately on this device, with clean ATS-friendly templates, AI polish, and free PDF, JPG &amp; Word downloads.
          </p>

          <div class="hero-cta-row">
            <button type="button" class="btn btn--primary" id="btn-create-blank">
              ${icon('edit')}
              <span>Create resume</span>
            </button>
            <a href="#editor" class="btn btn--secondary">
              <span>Continue editing</span>
            </a>
          </div>

          <div class="draft-status-card" role="status">
            ${icon('checkCircle')}
            <span>
              ${
                displayName
                  ? `Local draft saved: <strong>${escapeHtml(displayName)}</strong> · ${tmplLabel} template${
                      profiles.length > 1 ? ` · ${profiles.length} saved` : ''
                    }`
                  : `Ready to start · Blank draft · ${tmplLabel} template`
              }
            </span>
          </div>
        </div>

        <div class="home-hero__preview">
          <div
            role="button"
            tabindex="0"
            class="hero-paper-card"
            id="hero-preview-card"
            aria-label="Open live resume preview in editor"
          >
            ${renderResume(data, prefs, { embedded: true })}
          </div>
        </div>
      </section>

      <!-- Privacy Notice Strip (explicitly required by spec Section 7) -->
      <section class="privacy-strip" aria-labelledby="privacy-heading">
        <div class="privacy-strip__content">
          <div class="privacy-strip__icon">${icon('shield')}</div>
          <div>
            <h2 id="privacy-heading" style="font-size:16px;font-weight:700;margin-bottom:3px;">Your data stays on your device</h2>
            <p style="font-size:14px;color:var(--ink-muted);max-width:60ch;">
              In Version 1 there is no backend or tracking—everything saves in your browser's local storage. Clearing browser data will delete it, so download a JSON backup anytime.
            </p>
          </div>
        </div>
        <div class="privacy-strip__actions">
          <button type="button" class="btn btn--secondary btn--sm" id="home-export-json">
            ${icon('download')}<span>Export backup</span>
          </button>
          <button type="button" class="btn btn--soft btn--sm" id="home-import-json">
            ${icon('upload')}<span>Import JSON</span>
          </button>
        </div>
      </section>

      <!-- Template Samples -->
      <section aria-labelledby="templates-heading" style="display:flex;flex-direction:column;gap:20px;">
        <div class="section-heading-row">
          <div>
            <h2 id="templates-heading">Template samples</h2>
            <p class="text-muted" style="font-size:15px;">Two ready-to-use layouts (Classic &amp; Fresher), with Modern coming soon.</p>
          </div>
          <a href="#templates" class="btn btn--ghost btn--sm" style="color:var(--pen);">
            <span>Compare all templates</span>
            ${icon('arrowForward')}
          </a>
        </div>

        <div class="template-samples-grid">
          <button type="button" class="sample-card" data-pick-template="classic">
            <div class="sample-card__thumb">
              <div class="mini-sheet mini-sheet--classic">
                <div class="mini-double-rule">
                  <div class="mini-sheet__name">Your Name</div>
                  <div class="mini-sheet__meta">City · email@example.com</div>
                </div>
                <div style="padding-top:4px;">
                  <div class="mini-sheet__h" style="border-bottom:1px solid #aeb8c7;">Experience</div>
                  <div class="mini-sheet__line">Role Title · Company Name</div>
                </div>
              </div>
            </div>
            <div>
              <h3 style="font-size:18px;font-weight:700;">Classic</h3>
              <p class="text-muted" style="font-size:13.5px;">Executive Serif · Centered double-rule</p>
            </div>
            <p style="font-size:14.5px;color:var(--ink);">Formal centered serif layout with classic horizontal rules for academic, legal, and corporate roles.</p>
          </button>

          <div class="sample-card" style="opacity:0.78;cursor:default;border-style:dashed;" aria-disabled="true">
            <div class="sample-card__thumb">
              <div style="min-height:132px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:var(--paper);border:1px dashed var(--outline-variant);border-radius:3px;padding:12px;text-align:center;">
                <span class="pill pill--subtle" style="font-weight:700;color:var(--pen);background:var(--pen-container);">Coming Soon</span>
                <span style="font-size:12px;color:var(--ink-muted);">Modern two-column layout<br/>is being refined</span>
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div>
                <h3 style="font-size:18px;font-weight:700;">Modern</h3>
                <p class="text-muted" style="font-size:13.5px;">Coming soon</p>
              </div>
            </div>
            <p style="font-size:14.5px;color:var(--ink-muted);">Refreshed compact two-column template launching soon. Try Classic or Fresher for now!</p>
          </div>

          <button type="button" class="sample-card" data-pick-template="fresher">
            <div class="sample-card__thumb">
              <div class="mini-banner-layout">
                <div class="mini-banner-layout__top">
                  <div class="mini-sheet__name" style="color:#fff;font-size:14px;">Your Name</div>
                  <div style="font-size:9.5px;color:rgba(255,255,255,0.88);">City | email@example.com</div>
                </div>
                <div class="mini-banner-layout__body">
                  <div class="mini-sheet__h mini-sheet__h--pen">Education · Projects</div>
                  <div class="mini-card-pair">
                    <div class="mini-proj-box"><strong>Project One</strong><br/>Tech stack</div>
                    <div class="mini-proj-box"><strong>Project Two</strong><br/>Tech stack</div>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h3 style="font-size:18px;font-weight:700;">Fresher</h3>
              <p class="text-muted" style="font-size:13.5px;">Bold Banner · Timeline &amp; Project Grid</p>
            </div>
            <p style="font-size:14.5px;color:var(--ink);">Eye-catching banner, education timeline, and 2-column project cards built for graduates.</p>
          </button>
        </div>
      </section>

      <!-- Extra Built-in Features -->
      <section aria-labelledby="features-heading" style="display:flex;flex-direction:column;gap:16px;">
        <h2 id="features-heading" style="font-size:20px;font-weight:700;">Everything included — free</h2>
        <div class="features-grid">
          <div class="feature-item">
            <div class="feature-item__icon">${icon('pdf')}</div>
            <h3>Selectable-text PDF</h3>
            <p>Prints real A4 vector text via your browser—no watermarks, no blurry canvas images.</p>
          </div>
          <div class="feature-item">
            <div class="feature-item__icon">${icon('search')}</div>
            <h3>Job keyword match</h3>
            <p>Paste a job description on the Download page to spot missing keywords before applying.</p>
          </div>
          <div class="feature-item">
            <div class="feature-item__icon">${icon('layers')}</div>
            <h3>Multiple drafts</h3>
            <p>Tailor separate resumes for different roles and switch between them anytime locally.</p>
          </div>
          <div class="feature-item">
            <div class="feature-item__icon">${icon('json')}</div>
            <h3>JSON &amp; text export</h3>
            <p>Save portable backups, restore on another browser, or copy clean plain text for portals.</p>
          </div>
        </div>
      </section>
    </main>
    <footer class="app-footer">
      <div class="app-footer__inner">
        <span><strong>DraftPaper</strong> · Minimalist ATS Resume Builder</span>
        <span>Built with HTML, CSS &amp; JavaScript · Data stays on your device</span>
      </div>
    </footer>
  `;

  container.querySelector('#hero-preview-card')?.addEventListener('click', () => {
    navigate('editor');
  });
  container.querySelector('#hero-preview-card')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate('editor');
    }
  });

  container.querySelector('#btn-create-blank')?.addEventListener('click', () => {
    store.createNewResume('blank', 'New Resume');
    showToast('Started a fresh resume', 'ok');
    navigate('templates');
  });

  container.querySelectorAll('[data-pick-template]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tmpl = btn.dataset.pickTemplate;
      store.setTemplate(tmpl);
      showToast(`Selected ${tmpl.charAt(0).toUpperCase() + tmpl.slice(1)} template`, 'ok');
      navigate('editor');
    });
  });

  container.querySelector('#home-export-json')?.addEventListener('click', () => {
    const exp = store.getExportObject();
    const fname = `${sanitizeFilename(exp.personal.name, 'DraftPaper')}_Resume_Backup.json`;
    triggerDownload(JSON.stringify(exp, null, 2), fname, 'application/json');
    showToast(`Exported ${fname}`, 'ok');
  });

  container.querySelector('#home-import-json')?.addEventListener('click', () => {
    openImportJsonModal(() => navigate('editor'));
  });
}

