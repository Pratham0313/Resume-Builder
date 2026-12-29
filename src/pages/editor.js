import { openAiGenerateModal } from '../components/aiModal.js';
import { renderSaveBadge } from '../components/header.js';
import { openConfirmModal, openImportJsonModal, openResumesModal } from '../components/modals.js';
import { autoFitToTargetPages, observePreviewContainer, updateScaledPreview } from '../components/preview.js';
import { renderStepper } from '../components/stepper.js';
import { showToast } from '../components/toast.js';
import { ACCENT_PRESETS, SUMMARY_STARTERS } from '../data/samples.js';
import { renderEducationForm } from '../forms/education.js';
import { renderExperienceForm } from '../forms/experience.js';
import { renderExtrasForm } from '../forms/extras.js';
import { renderHobbiesForm } from '../forms/hobbies.js';
import { renderPersonalForm } from '../forms/personal.js';
import { renderProjectsForm } from '../forms/projects.js';
import { renderSkillsForm } from '../forms/skills.js';
import { renderSummaryForm } from '../forms/summary.js';
import { STEPS, store, TEMPLATE_LIST } from '../store/resumeStore.js';
import {
  escapeHtml,
  isValidEmail,
  sanitizeFilename,
  triggerDownload,
} from '../utils/escape.js';
import { icon } from '../utils/icons.js';

let currentStep = 'personal';
let mobileView = 'edit'; // 'edit' | 'preview'
let menuOpen = false;
let tmplMenuOpen = false;

function renderStepForm(stepId, data, prefs) {
  switch (stepId) {
    case 'personal':
      return renderPersonalForm(data, prefs);
    case 'summary':
      return renderSummaryForm(data);
    case 'education':
      return renderEducationForm(data);
    case 'experience':
      return renderExperienceForm(data);
    case 'projects':
      return renderProjectsForm(data);
    case 'skills':
      return renderSkillsForm(data);
    case 'hobbies':
      return renderHobbiesForm(data);
    case 'extras':
      return renderExtrasForm(data);
    default:
      return renderPersonalForm(data, prefs);
  }
}

export function mountEditorPage(container, navigate, triggerPrint) {
  let pageCount = 1;

  const updateSaveUI = (status) => {
    const badgeWrap = container.querySelector('#editor-save-wrap');
    if (badgeWrap) badgeWrap.innerHTML = renderSaveBadge(status);

    const failBanner = container.querySelector('#storage-error-banner');
    if (failBanner) {
      failBanner.hidden = status.state !== 'error';
      const msg = failBanner.querySelector('#storage-error-msg');
      if (msg && status.error) msg.textContent = status.error;
    }
  };

  const refreshPreview = () => {
    const viewport = container.querySelector('#editor-a4-viewport');
    const snap = store.getSnapshot();
    updateScaledPreview(viewport, snap.data, snap.prefs, (pages) => {
      pageCount = pages;
      const lbl = container.querySelector('#editor-page-label');
      if (lbl) {
        lbl.textContent = `${pages} ${pages === 1 ? 'page' : 'pages'}`;
        lbl.style.color = pages <= 1 ? 'var(--ok)' : 'var(--caution)';
      }
    });
  };

  const refreshStepper = () => {
    const slot = container.querySelector('#editor-stepper-slot');
    if (slot) {
      slot.innerHTML = renderStepper(currentStep, store.getSnapshot().data);
    }
  };

  const renderFormPane = () => {
    const formPane = container.querySelector('#editor-form-pane');
    if (!formPane) return;
    const snap = store.getSnapshot();
    const stepIdx = STEPS.findIndex((s) => s.id === currentStep);
    const isFirst = stepIdx === 0;
    const isLast = stepIdx === STEPS.length - 1;

    const undoHtml = snap.undoEntry
      ? `
        <div class="banner banner--undo" role="status">
          <div class="banner__body"><span>${escapeHtml(snap.undoEntry.description)}</span></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn-undo" data-action="undo-delete">Undo</button>
            <button type="button" class="icon-btn icon-btn--ghost" style="color:#fff;min-width:30px;min-height:30px;" data-action="dismiss-undo" aria-label="Dismiss">${icon('close')}</button>
          </div>
        </div>
      `
      : '';

    const aiUndoHtml = snap.hasAiBackup
      ? `
        <div class="banner banner--info" role="status">
          <div class="banner__body">${icon('wand')}<span>AI enhanced and arranged this resume. Want to go back?</span></div>
          <button type="button" class="btn btn--secondary btn--xs" data-action="undo-ai">Undo AI</button>
        </div>
      `
      : '';

    formPane.innerHTML = `
      ${undoHtml}
      ${aiUndoHtml}
      ${renderStepForm(currentStep, snap.data, snap.prefs)}
      <div class="form-footer">
        <button
          type="button"
          class="btn btn--secondary"
          data-action="step-delta"
          data-delta="-1"
          ${isFirst ? 'disabled' : ''}
        >${icon('arrowBack')}<span>Back</span></button>

        ${
          isLast
            ? `
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn--ai btn--sm" data-action="open-ai-generate">${icon('wand')}<span>Generate</span></button>
                <a href="#download" class="btn btn--primary btn--sm"><span>Download</span>${icon('arrowForward')}</a>
              </div>
            `
            : `<button type="button" class="btn btn--primary" data-action="step-delta" data-delta="1"><span>Next</span>${icon('arrowForward')}</button>`
        }
      </div>
    `;

    // Sync mobile bottom bar + step indicator
    const stepLabel = container.querySelector('#mobile-step-label');
    if (stepLabel) stepLabel.textContent = `Step ${stepIdx + 1} of ${STEPS.length}`;
    const mBack = container.querySelector('#mobile-back-btn');
    const mNext = container.querySelector('#mobile-next-btn');
    if (mBack) mBack.textContent = isFirst ? 'Home' : 'Back';
    if (mNext) mNext.textContent = isLast ? 'Download' : 'Next';
  };

  const renderShell = () => {
    const snap = store.getSnapshot();
    const { data, prefs, profiles } = snap;
    const stepIdx = STEPS.findIndex((s) => s.id === currentStep);
    const activeTmpl = data.template || 'modern';
    const tmplLabel = activeTmpl.charAt(0).toUpperCase() + activeTmpl.slice(1);
    const saveStatus = store.getSaveStatus();

    container.innerHTML = `
      <header class="editor-topbar">
        <div class="app-header__inner app-header__inner--wide">
          <div class="header-left">
            <a href="#home" class="brand" aria-label="DraftPaper Home">
              ${icon('description')}
              <span class="brand-text">DraftPaper</span>
            </a>
            <div id="editor-save-wrap">${renderSaveBadge(saveStatus)}</div>
            <span id="mobile-step-label" class="pill pill--subtle show-mobile tabular-nums" style="display:none;">Step ${stepIdx + 1} of ${STEPS.length}</span>
          </div>

          <div class="header-actions">
            <!-- AI Generate Trigger -->
            <button type="button" class="btn btn--ai btn--sm" data-action="open-ai-generate" title="Select target role, then Generate & Fit or Generate & Preview">
              ${icon('wand')}<span class="hide-mobile">Generate</span>
            </button>

            <!-- Saved Resumes Switcher -->
            <button type="button" class="btn btn--ghost btn--sm hide-mobile" data-action="open-resumes" title="Manage saved resumes">
              ${icon('layers')}<span>Resumes (${profiles.length})</span>
            </button>

            <!-- Template Switcher Dropdown -->
            <div class="dropdown-wrap">
              <button
                type="button"
                class="btn btn--secondary btn--sm"
                id="btn-tmpl-menu"
                aria-haspopup="true"
                aria-expanded="${tmplMenuOpen ? 'true' : 'false'}"
              >
                ${icon('style')}<span><span class="hide-mobile">Template: </span>${tmplLabel}</span>
              </button>
              <div class="dropdown-menu" id="tmpl-dropdown" ${tmplMenuOpen ? '' : 'hidden'}>
                ${TEMPLATE_LIST.map((t) =>
                  t.comingSoon
                    ? `
                  <button type="button" class="dropdown-item" disabled style="opacity:0.55;cursor:not-allowed;justify-content:space-between;">
                    <span style="display:inline-flex;align-items:center;gap:8px;"><span class="icon"></span><span>${t.name}</span></span>
                    <span class="pill pill--subtle" style="font-size:10.5px;">Coming Soon</span>
                  </button>
                `
                    : `
                  <button
                    type="button"
                    class="dropdown-item ${t.id === activeTmpl ? 'dropdown-item--active' : ''}"
                    data-action="switch-template"
                    data-template="${t.id}"
                  >
                    ${t.id === activeTmpl ? icon('check') : '<span class="icon"></span>'}
                    <span>${t.name}</span>
                  </button>
                `
                ).join('')}
                <div class="dropdown-sep"></div>
                <a href="#templates" class="dropdown-item" style="text-decoration:none;color:var(--pen);">
                  ${icon('eye')}<span>Compare all visually</span>
                </a>
              </div>
            </div>

            <!-- More Actions Menu -->
            <div class="dropdown-wrap">
              <button
                type="button"
                class="icon-btn"
                id="btn-more-menu"
                aria-label="More options"
                aria-haspopup="true"
                aria-expanded="${menuOpen ? 'true' : 'false'}"
              >${icon('more')}</button>
              <div class="dropdown-menu" id="more-dropdown" ${menuOpen ? '' : 'hidden'}>
                <button type="button" class="dropdown-item" data-action="open-resumes">${icon('layers')}<span>My resumes (${profiles.length})</span></button>
                <button type="button" class="dropdown-item" data-action="export-json">${icon('download')}<span>Export JSON backup</span></button>
                <button type="button" class="dropdown-item" data-action="import-json">${icon('upload')}<span>Import JSON backup</span></button>
                <button type="button" class="dropdown-item" data-action="quick-print">${icon('print')}<span>Print / Save as PDF</span></button>
                <div class="dropdown-sep"></div>
                <button type="button" class="dropdown-item" data-action="load-sample" data-sample="experienced">${icon('description')}<span>Load Experienced sample</span></button>
                <button type="button" class="dropdown-item" data-action="load-sample" data-sample="fresher">${icon('school')}<span>Load Fresher sample</span></button>
                <button type="button" class="dropdown-item" data-action="reset-blank" style="color:var(--warn);">${icon('reset')}<span>Start blank resume</span></button>
              </div>
            </div>

            <a href="#download" class="btn btn--primary btn--sm">
              ${icon('download')}<span class="hide-mobile">Download</span>
            </a>
          </div>
        </div>

        <!-- Mobile Edit / Preview Segmented Toggle -->
        <div class="editor-mobile-toggle">
          <div class="segmented" role="tablist" aria-label="Editor view">
            <button
              type="button"
              role="tab"
              class="segmented__btn"
              data-mobile-tab="edit"
              aria-selected="${mobileView === 'edit' ? 'true' : 'false'}"
            >Edit</button>
            <button
              type="button"
              role="tab"
              class="segmented__btn"
              data-mobile-tab="preview"
              aria-selected="${mobileView === 'preview' ? 'true' : 'false'}"
            >Preview</button>
          </div>
        </div>
      </header>

      <!-- Storage Error Warning Banner (spec Section 6) -->
      <div
        id="storage-error-banner"
        class="banner banner--warn"
        role="alert"
        style="max-width:var(--max-w-editor);width:calc(100% - 32px);margin:14px auto 0;"
        ${saveStatus.state === 'error' ? '' : 'hidden'}
      >
        <div class="banner__body">
          ${icon('alert')}
          <span id="storage-error-msg">${escapeHtml(saveStatus.error || 'Autosave failed.')}</span>
        </div>
        <button type="button" class="btn btn--secondary btn--xs" data-action="export-json">
          ${icon('download')}<span>Export JSON</span>
        </button>
      </div>

      <!-- 3-pane Desktop / 2-col Tablet / 1-col Mobile Workspace -->
      <div id="editor-workspace" class="editor-workspace" data-mobile-view="${mobileView}">
        <div id="editor-stepper-slot">${renderStepper(currentStep, data)}</div>

        <main id="editor-form-pane" class="editor-form-pane"></main>

        <aside class="editor-preview-pane" aria-label="Live A4 resume preview">
          <div class="preview-toolbar">
            <span>Live A4 preview · Selectable text</span>
            <span id="editor-page-label" class="tabular-nums" style="font-weight:600;color:${
              pageCount <= 1 ? 'var(--ok)' : 'var(--caution)'
            };">${pageCount} ${pageCount === 1 ? 'page' : 'pages'}</span>
          </div>

          <div class="preview-style-bar">
            <div class="swatch-group" role="group" aria-label="Accent color">
              <span style="font-size:12px;color:var(--ink-muted);margin-right:2px;">Accent</span>
              ${ACCENT_PRESETS.map(
                (sw) => `
                <button
                  type="button"
                  class="swatch"
                  style="background:${sw.color};"
                  data-action="set-accent"
                  data-color="${sw.color}"
                  title="${sw.label}"
                  aria-label="${sw.label} accent color"
                  aria-pressed="${(prefs.accent || '#2447B3').toLowerCase() === sw.color.toLowerCase() ? 'true' : 'false'}"
                ></button>
              `
              ).join('')}
            </div>

            <div class="density-group" role="group" aria-label="Spacing density">
              ${['compact', 'normal', 'spacious']
                .map(
                  (d) => `
                <button
                  type="button"
                  class="density-btn"
                  data-action="set-density"
                  data-density="${d}"
                  aria-pressed="${(prefs.density || 'normal') === d ? 'true' : 'false'}"
                >${d.charAt(0).toUpperCase() + d.slice(1)}</button>
              `
                )
                .join('')}
            </div>

            <button type="button" class="btn btn--ghost btn--xs" data-action="fit-sheet" title="Auto-adjust spacing and font scale to fit 1 A4 page">
              ${icon('fit')}<span>Fit 1 page</span>
            </button>
          </div>

          <div id="editor-a4-viewport" class="a4-viewport"></div>
        </aside>
      </div>

      <!-- Fixed Mobile Bottom Navigation -->
      <footer class="mobile-bottom-bar">
        <button type="button" id="mobile-back-btn" class="btn btn--secondary btn--full">Back</button>
        <button type="button" id="mobile-next-btn" class="btn btn--primary btn--full">Next</button>
      </footer>
    `;

    renderFormPane();
    refreshPreview();
    const viewport = container.querySelector('#editor-a4-viewport');
    observePreviewContainer(viewport, refreshPreview);
  };

  renderShell();

  // Close open dropdowns when clicking outside
  const onDocClick = (e) => {
    if (!e.target.closest('.dropdown-wrap') && (menuOpen || tmplMenuOpen)) {
      menuOpen = false;
      tmplMenuOpen = false;
      const m = container.querySelector('#more-dropdown');
      const t = container.querySelector('#tmpl-dropdown');
      if (m) m.hidden = true;
      if (t) t.hidden = true;
      container.querySelector('#btn-more-menu')?.setAttribute('aria-expanded', 'false');
      container.querySelector('#btn-tmpl-menu')?.setAttribute('aria-expanded', 'false');
    }
  };
  document.addEventListener('click', onDocClick);

  // Store listeners (scoped to mount)
  const unsubStore = store.subscribe((_, reason) => {
    if (reason === 'preview') {
      refreshPreview();
      refreshStepper();
    } else if (reason === 'structure' || reason === 'undo') {
      renderFormPane();
      refreshPreview();
      refreshStepper();
    } else if (reason === 'template' || reason === 'prefs' || reason === 'profile') {
      renderShell();
    }
  });
  const unsubSave = store.subscribeSaveStatus(updateSaveUI);

  // Step switching helper
  const gotoStep = (stepId) => {
    if (!STEPS.some((s) => s.id === stepId)) return;
    currentStep = stepId;
    renderFormPane();
    refreshStepper();
    // Scroll active stepper pill into view on tablets
    container.querySelector(`.stepper__btn[data-step="${stepId}"]`)?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
    if (window.innerWidth <= 820) {
      mobileView = 'edit';
      const ws = container.querySelector('#editor-workspace');
      if (ws) ws.setAttribute('data-mobile-view', 'edit');
      container.querySelectorAll('[data-mobile-tab]').forEach((tab) => {
        tab.setAttribute('aria-selected', tab.dataset.mobileTab === 'edit' ? 'true' : 'false');
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Delegated input handling (NO full form re-render so typing never loses focus!)
  const onInput = (e) => {
    const el = e.target;

    // Personal & Summary direct bindings
    if (el.dataset.bind === 'personal.name') {
      store.setPersonalField('name', el.value);
      return;
    }
    if (el.dataset.bind === 'personal.email') {
      store.setPersonalField('email', el.value);
      const err = container.querySelector('#email-error');
      const ok = isValidEmail(el.value);
      if (err) err.hidden = ok;
      el.classList.toggle('field__input--warn', !ok);
      return;
    }
    if (el.dataset.bind === 'personal.phone') {
      store.setPersonalField('phone', el.value);
      return;
    }
    if (el.dataset.bind === 'personal.city') {
      store.setPersonalField('city', el.value);
      return;
    }
    if (el.dataset.bind === 'summary') {
      store.setSummary(el.value);
      const wc = container.querySelector('#summary-word-count');
      if (wc) {
        const words = el.value.trim() ? el.value.trim().split(/\s+/).length : 0;
        wc.textContent = `${words} words · aim for 25–55`;
      }
      return;
    }
    if (el.dataset.bind === 'skills-bulk') {
      store.setSkillsFromText(el.value);
      return;
    }
    if (el.dataset.bind === 'hobbies-bulk') {
      store.setHobbiesFromText(el.value);
      return;
    }

    // Personal links
    if (el.dataset.linkIndex !== undefined) {
      store.updateLink(Number(el.dataset.linkIndex), el.dataset.linkField, el.value);
      return;
    }

    // Bullet points
    if (el.dataset.bulletSection) {
      store.updateBullet(
        el.dataset.bulletSection,
        Number(el.dataset.entryIndex),
        Number(el.dataset.bulletIndex),
        el.value
      );
      return;
    }

    // Array entry fields
    if (el.dataset.entrySection && el.dataset.entryField !== undefined) {
      const section = el.dataset.entrySection;
      const idx = Number(el.dataset.entryIndex);
      const field = el.dataset.entryField;
      store.updateEntryField(section, idx, field, el.value);
      // Update card title live without stealing focus
      const card = el.closest('.entry-card');
      if (card) {
        const d = store.getSnapshot().data;
        const item = d[section]?.[idx];
        const titleEl = card.querySelector('.entry-card__title');
        if (titleEl && item !== undefined) {
          if (section === 'education') titleEl.textContent = item.school || item.degree || `Education ${idx + 1}`;
          if (section === 'experience') titleEl.textContent = item.role || item.company || `Experience ${idx + 1}`;
          if (section === 'projects') titleEl.textContent = item.title || `Project ${idx + 1}`;
          if (section === 'extras') titleEl.textContent = String(item).trim().slice(0, 44) || `Item ${idx + 1}`;
        }
      }
    }
  };

  // Change events (checkboxes / controls)
  const onChange = () => {};

  // Keyboard shortcuts inside form inputs (Enter to add skill, Ctrl+Enter to add bullet)
  const onKeyDown = (e) => {
    if (e.target.id === 'quick-skill-input' && e.key === 'Enter') {
      e.preventDefault();
      const val = e.target.value.trim();
      if (val) {
        const added = store.addSkill(val);
        e.target.value = '';
        if (!added) showToast('Skill already added', 'warn');
        requestAnimationFrame(() => container.querySelector('#quick-skill-input')?.focus());
      }
    }
    if (e.target.id === 'quick-hobby-input' && e.key === 'Enter') {
      e.preventDefault();
      const val = e.target.value.trim();
      if (val) {
        const added = store.addHobby(val);
        e.target.value = '';
        if (!added) showToast('Hobby already added', 'warn');
        requestAnimationFrame(() => container.querySelector('#quick-hobby-input')?.focus());
      }
    }
    if (e.target.dataset.bulletSection && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const sec = e.target.dataset.bulletSection;
      const idx = Number(e.target.dataset.entryIndex);
      store.addBullet(sec, idx, '');
      requestAnimationFrame(() => {
        const list = container.querySelectorAll(
          `textarea[data-bullet-section="${sec}"][data-entry-index="${idx}"]`
        );
        list[list.length - 1]?.focus();
      });
    }
  };

  // Delegated click handler
  const onClick = (e) => {
    // Toggle template menu
    if (e.target.closest('#btn-tmpl-menu')) {
      tmplMenuOpen = !tmplMenuOpen;
      menuOpen = false;
      container.querySelector('#tmpl-dropdown').hidden = !tmplMenuOpen;
      container.querySelector('#more-dropdown').hidden = true;
      container.querySelector('#btn-tmpl-menu').setAttribute('aria-expanded', String(tmplMenuOpen));
      container.querySelector('#btn-more-menu').setAttribute('aria-expanded', 'false');
      return;
    }
    // Toggle more menu
    if (e.target.closest('#btn-more-menu')) {
      menuOpen = !menuOpen;
      tmplMenuOpen = false;
      container.querySelector('#more-dropdown').hidden = !menuOpen;
      container.querySelector('#tmpl-dropdown').hidden = true;
      container.querySelector('#btn-more-menu').setAttribute('aria-expanded', String(menuOpen));
      container.querySelector('#btn-tmpl-menu').setAttribute('aria-expanded', 'false');
      return;
    }
    // Mobile Edit / Preview toggle
    const tabBtn = e.target.closest('[data-mobile-tab]');
    if (tabBtn) {
      mobileView = tabBtn.dataset.mobileTab;
      container.querySelector('#editor-workspace').setAttribute('data-mobile-view', mobileView);
      container.querySelectorAll('[data-mobile-tab]').forEach((t) => {
        t.setAttribute('aria-selected', t === tabBtn ? 'true' : 'false');
      });
      if (mobileView === 'preview') requestAnimationFrame(refreshPreview);
      return;
    }
    // Mobile bottom Back / Next
    if (e.target.closest('#mobile-back-btn')) {
      const idx = STEPS.findIndex((s) => s.id === currentStep);
      if (idx <= 0) navigate('home');
      else gotoStep(STEPS[idx - 1].id);
      return;
    }
    if (e.target.closest('#mobile-next-btn')) {
      const idx = STEPS.findIndex((s) => s.id === currentStep);
      if (idx >= STEPS.length - 1) navigate('download');
      else gotoStep(STEPS[idx + 1].id);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'goto-step') {
      gotoStep(actionEl.dataset.step);
    } else if (action === 'step-delta') {
      const idx = STEPS.findIndex((s) => s.id === currentStep);
      const next = Math.max(0, Math.min(STEPS.length - 1, idx + Number(actionEl.dataset.delta)));
      gotoStep(STEPS[next].id);
    } else if (action === 'switch-template') {
      tmplMenuOpen = false;
      store.setTemplate(actionEl.dataset.template);
      showToast(
        `Switched to ${actionEl.dataset.template.charAt(0).toUpperCase() + actionEl.dataset.template.slice(1)} template`,
        'ok'
      );
    } else if (action === 'set-accent') {
      store.setPref('accent', actionEl.dataset.color);
    } else if (action === 'set-density') {
      store.setPref('fontScale', 1);
      store.setPref('gapScale', 1);
      store.setPref('density', actionEl.dataset.density);
    } else if (action === 'fit-sheet') {
      const res = autoFitToTargetPages(1);
      showToast(
        res.fit
          ? `Fitted & filled ~${res.fillPct}% of 1 A4 page (${res.density}, ${Math.round(res.fontScale * 100)}% font)`
          : 'Compacted as much as possible — trim a few bullets for 1 page',
        res.fit ? 'ok' : 'warn',
        3600
      );
    } else if (action === 'open-ai-generate') {
      menuOpen = false;
      openAiGenerateModal({
        navigate,
        onApplied: (targetPages, goToDownload) => {
          requestAnimationFrame(() => {
            const fit = autoFitToTargetPages(targetPages);
            showToast(
              `AI enhanced & fitted ~${fit.fillPct}% of ${targetPages} page${targetPages > 1 ? 's' : ''} (${fit.density}, ${Math.round(fit.fontScale * 100)}% font)!`,
              'ok',
              4000
            );
            if (!goToDownload && window.innerWidth <= 820) {
              mobileView = 'preview';
              container.querySelector('#editor-workspace')?.setAttribute('data-mobile-view', 'preview');
              container.querySelectorAll('[data-mobile-tab]').forEach((tab) => {
                tab.setAttribute('aria-selected', tab.dataset.mobileTab === 'preview' ? 'true' : 'false');
              });
              requestAnimationFrame(refreshPreview);
            }
          });
        },
      });
    } else if (action === 'undo-ai') {
      store.revertLastAi();
      showToast('Restored your previous resume version', 'default');
    } else if (action === 'add-link') {
      store.addLink('', '');
    } else if (action === 'remove-link') {
      store.removeLink(Number(actionEl.dataset.index));
    } else if (action === 'insert-summary') {
      const starter = SUMMARY_STARTERS[Number(actionEl.dataset.index)];
      if (starter) {
        store.setSummary(starter.text);
        renderFormPane();
        refreshPreview();
        refreshStepper();
        showToast('Inserted summary template — make it yours!', 'ok');
      }
    } else if (action === 'add-entry') {
      store.addEntry(actionEl.dataset.section);
    } else if (action === 'move-entry') {
      store.moveEntry(
        actionEl.dataset.section,
        Number(actionEl.dataset.index),
        Number(actionEl.dataset.delta)
      );
    } else if (action === 'remove-entry') {
      store.removeEntry(actionEl.dataset.section, Number(actionEl.dataset.index));
    } else if (action === 'undo-delete') {
      store.undoLastDelete();
      showToast('Restored deleted entry', 'ok');
    } else if (action === 'dismiss-undo') {
      store.clearUndo();
    } else if (action === 'add-bullet') {
      const sec = actionEl.dataset.section;
      const idx = Number(actionEl.dataset.index);
      store.addBullet(sec, idx, '');
      requestAnimationFrame(() => {
        const list = container.querySelectorAll(
          `textarea[data-bullet-section="${sec}"][data-entry-index="${idx}"]`
        );
        list[list.length - 1]?.focus();
      });
    } else if (action === 'add-verb-bullet') {
      const sec = actionEl.dataset.section;
      const idx = Number(actionEl.dataset.index);
      store.addBullet(sec, idx, `${actionEl.dataset.verb} `);
      requestAnimationFrame(() => {
        const list = container.querySelectorAll(
          `textarea[data-bullet-section="${sec}"][data-entry-index="${idx}"]`
        );
        const last = list[list.length - 1];
        if (last) {
          last.focus();
          last.setSelectionRange(last.value.length, last.value.length);
        }
      });
    } else if (action === 'move-bullet') {
      store.moveBullet(
        actionEl.dataset.section,
        Number(actionEl.dataset.index),
        Number(actionEl.dataset.bindex),
        Number(actionEl.dataset.delta)
      );
    } else if (action === 'remove-bullet') {
      store.removeBullet(
        actionEl.dataset.section,
        Number(actionEl.dataset.index),
        Number(actionEl.dataset.bindex)
      );
    } else if (action === 'add-skill-input') {
      const input = container.querySelector('#quick-skill-input');
      if (input && input.value.trim()) {
        const added = store.addSkill(input.value.trim());
        input.value = '';
        if (!added) showToast('Skill already added', 'warn');
        requestAnimationFrame(() => container.querySelector('#quick-skill-input')?.focus());
      }
    } else if (action === 'quick-skill') {
      store.addSkill(actionEl.dataset.skill);
    } else if (action === 'remove-skill') {
      store.removeSkill(Number(actionEl.dataset.index));
    } else if (action === 'add-hobby-input') {
      const input = container.querySelector('#quick-hobby-input');
      if (input && input.value.trim()) {
        const added = store.addHobby(input.value.trim());
        input.value = '';
        if (!added) showToast('Hobby already added', 'warn');
        requestAnimationFrame(() => container.querySelector('#quick-hobby-input')?.focus());
      }
    } else if (action === 'quick-hobby') {
      store.addHobby(actionEl.dataset.hobby);
    } else if (action === 'remove-hobby') {
      store.removeHobby(Number(actionEl.dataset.index));
    } else if (action === 'add-extra-preset') {
      store.addEntry('extras', actionEl.dataset.text);
      showToast('Added item to Extras', 'ok');
    } else if (action === 'open-resumes') {
      menuOpen = false;
      openResumesModal();
    } else if (action === 'export-json') {
      menuOpen = false;
      const exp = store.getExportObject();
      const fname = `${sanitizeFilename(exp.personal.name, 'DraftPaper')}_Resume_Backup.json`;
      triggerDownload(JSON.stringify(exp, null, 2), fname, 'application/json');
      showToast(`Exported ${fname}`, 'ok');
    } else if (action === 'import-json') {
      menuOpen = false;
      openImportJsonModal();
    } else if (action === 'quick-print') {
      menuOpen = false;
      triggerPrint();
    } else if (action === 'load-sample') {
      menuOpen = false;
      const which = actionEl.dataset.sample;
      openConfirmModal({
        title: `Load ${which === 'fresher' ? 'Fresher' : 'Experienced'} sample?`,
        message: 'This will replace the content in your currently open resume draft. Export a JSON backup first if you want to keep it.',
        confirmLabel: 'Load sample',
        onConfirm: () => {
          store.loadSampleIntoActive(which);
          showToast('Loaded sample resume', 'ok');
        },
      });
    } else if (action === 'reset-blank') {
      menuOpen = false;
      openConfirmModal({
        title: 'Start a blank resume?',
        message: 'This clears the currently open resume draft. Consider exporting a JSON backup first.',
        confirmLabel: 'Clear & start blank',
        danger: true,
        onConfirm: () => {
          store.loadSampleIntoActive('blank');
          currentStep = 'personal';
          showToast('Started blank resume', 'default');
        },
      });
    }
  };

  container.addEventListener('input', onInput);
  container.addEventListener('change', onChange);
  container.addEventListener('keydown', onKeyDown);
  container.addEventListener('click', onClick);

  // Return cleanup function called on route change
  return () => {
    unsubStore();
    unsubSave();
    document.removeEventListener('click', onDocClick);
    container.removeEventListener('input', onInput);
    container.removeEventListener('change', onChange);
    container.removeEventListener('keydown', onKeyDown);
    container.removeEventListener('click', onClick);
  };
}
