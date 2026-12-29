import {
  generateResumeWithAI,
  getStoredApiKey,
  getStoredModel,
  setStoredApiKey,
  setStoredModel,
} from '../services/aiService.js';
import { store } from '../store/resumeStore.js';
import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';
import { closeModal } from './modals.js';
import { showToast } from './toast.js';

const ROLE_PRESETS = [
  'Software Engineer',
  'Frontend Developer',
  'Full-Stack Developer',
  'Data Analyst',
  'Python Developer',
  'UI/UX Designer',
  'Software Intern',
  'QA / Test Engineer',
];

let lastOptions = {
  targetPages: 1,
  tone: 'ats',
  selectedRole: '',
  jobTarget: '',
};

/**
 * Unified "Generate" AI modal:
 * 1. User selects a target role / job (chip or custom text), sheet size & writing style
 * 2. Once a target role or job description is selected/entered, the two buttons appear:
 *    - "Generate & Fit to Page"
 *    - "Generate & Preview"
 */
export function openAiGenerateModal({ onApplied, navigate } = {}) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return;

  let currentResult = null;
  let isLoading = false;
  let showSettings = !getStoredApiKey();
  let errorMsg = '';
  let activeAbort = null;
  let timerInterval = null;
  let progressInfo = { model: '', chars: 0, elapsedMs: 0, attempt: 1, totalAttempts: 5 };

  const stopTimer = () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  };

  const cleanupAndClose = () => {
    stopTimer();
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    document.removeEventListener('keydown', onEsc);
    closeModal();
  };

  const hasSelectedTarget = () =>
    Boolean(lastOptions.selectedRole.trim() || lastOptions.jobTarget.trim());

  const updateLoadingDom = () => {
    const elTimer = root.querySelector('#ai-elapsed-sec');
    const elChars = root.querySelector('#ai-stream-status');
    const elBar = root.querySelector('#ai-stream-bar');
    const elModel = root.querySelector('#ai-active-model');
    if (elTimer) elTimer.textContent = `${(progressInfo.elapsedMs / 1000).toFixed(1)}s`;
    if (elModel) elModel.textContent = (progressInfo.model || getStoredModel()).replace(':free', '');
    if (elChars) {
      elChars.textContent =
        progressInfo.chars > 0
          ? `Streaming response… ${progressInfo.chars} chars received`
          : `Connecting to fast free model (${progressInfo.attempt}/${progressInfo.totalAttempts})…`;
    }
    if (elBar) {
      const pct =
        progressInfo.chars > 0
          ? Math.min(95, 18 + Math.round((progressInfo.chars / 900) * 77))
          : 12;
      elBar.style.width = `${pct}%`;
    }
  };

  const syncFooterUnlock = () => {
    const unlocked = hasSelectedTarget();
    const actionWrap = root.querySelector('#ai-unlocked-actions');
    const lockHint = root.querySelector('#ai-locked-hint');
    if (actionWrap) actionWrap.hidden = !unlocked;
    if (lockHint) lockHint.hidden = unlocked;
  };

  const render = () => {
    const { data } = store.getSnapshot();
    const apiKey = getStoredApiKey();
    const model = getStoredModel();
    const maskedKey = apiKey ? `${apiKey.slice(0, 10)}••••••••${apiKey.slice(-4)}` : 'Not set';
    const unlocked = hasSelectedTarget();

    let bodyHtml = '';
    let footerHtml = '';

    if (isLoading) {
      bodyHtml = `
        <div class="ai-loading">
          <div class="ai-spinner" aria-hidden="true"></div>
          <h3 style="font-size:17px;font-weight:700;">Generating with AI… <span id="ai-elapsed-sec" class="tabular-nums text-pen">0.0s</span></h3>
          <p id="ai-stream-status" class="text-muted" style="font-size:14px;max-width:44ch;">
            Connecting to fast free model…
          </p>
          <div class="progress-bar" style="max-width:300px;width:100%;">
            <div id="ai-stream-bar" class="progress-bar__fill" style="width:12%;transition:width 180ms ease;"></div>
          </div>
          <span class="pill pill--subtle">Model: <span id="ai-active-model">${escapeHtml(model.replace(':free', ''))}</span></span>
        </div>
      `;
      footerHtml = `<button type="button" class="btn btn--secondary btn--sm" data-ai-close>Cancel</button>`;
    } else if (currentResult) {
      const expPreview = (currentResult.experience || [])
        .map(
          (e) => `
          <div class="ai-preview-item">
            <strong>${escapeHtml(e.role || 'Role')} · ${escapeHtml(e.company || 'Company')}</strong>
            <ul>${(e.points || []).map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}</ul>
          </div>
        `
        )
        .join('');

      const projPreview = (currentResult.projects || [])
        .map(
          (p) => `
          <div class="ai-preview-item">
            <strong>${escapeHtml(p.title || 'Project')}</strong>
            <ul>${(p.points || []).map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}</ul>
          </div>
        `
        )
        .join('');

      bodyHtml = `
        <div class="form-stack" style="gap:14px;">
          <div class="banner banner--ok">
            <div class="banner__body">
              ${icon('checkCircle')}
              <div>
                <strong>AI suggestion ready</strong>
                <div style="font-size:13px;margin-top:2px;">${escapeHtml(currentResult.notes)}</div>
              </div>
            </div>
          </div>

          <div class="ai-meta-strip">
            <span class="pill pill--pen">Role: ${escapeHtml(lastOptions.selectedRole || 'Custom')}</span>
            <span class="pill pill--subtle">Density: ${escapeHtml(currentResult.density)}</span>
            <span class="pill pill--subtle">Target: ${lastOptions.targetPages} A4 page${lastOptions.targetPages > 1 ? 's' : ''}</span>
          </div>

          <div class="ai-review-scroll">
            <div class="ai-preview-block">
              <h4>Polished Summary</h4>
              <p>${escapeHtml(currentResult.summary)}</p>
            </div>
            ${expPreview ? `<div class="ai-preview-block"><h4>Experience Descriptions</h4>${expPreview}</div>` : ''}
            ${projPreview ? `<div class="ai-preview-block"><h4>Project Explanations</h4>${projPreview}</div>` : ''}
            <div class="ai-preview-block">
              <h4>Prioritized Skills (${(currentResult.skills || []).length})</h4>
              <p>${escapeHtml((currentResult.skills || []).join(', '))}</p>
            </div>
            ${
              (currentResult.hobbies || []).length
                ? `<div class="ai-preview-block"><h4>Hobbies</h4><p>${escapeHtml(currentResult.hobbies.join(' · '))}</p></div>`
                : ''
            }
          </div>

          <p class="field__hint">Review carefully before applying. You can also click <strong>Undo AI</strong> anytime to restore your previous draft.</p>
        </div>
      `;

      footerHtml = `
        <button type="button" class="btn btn--ghost btn--sm" id="ai-back-config">Regenerate</button>
        <button type="button" class="btn btn--secondary btn--sm" data-ai-close>Discard</button>
        <button type="button" class="btn btn--soft btn--sm" id="ai-apply-preview-btn">
          ${icon('eye')}<span>Apply &amp; Open Preview</span>
        </button>
        <button type="button" class="btn btn--ai btn--sm" id="ai-apply-btn">
          ${icon('fit')}<span>Apply &amp; Fit to ${lastOptions.targetPages} Page${lastOptions.targetPages > 1 ? 's' : ''}</span>
        </button>
      `;
    } else {
      const hasBasicInfo =
        data.summary.trim() ||
        data.experience.some((e) => e.company || e.role) ||
        data.projects.some((p) => p.title) ||
        data.skills.length > 0;

      bodyHtml = `
        <div class="form-stack" style="gap:14px;">
          <p style="font-size:14px;color:var(--ink-muted);">
            Select your <strong>target role</strong> or paste a job description below — then choose <strong>Generate &amp; Fit to Page</strong> or <strong>Generate &amp; Preview</strong>.
          </p>

          ${
            !hasBasicInfo
              ? `<div class="banner banner--caution"><div class="banner__body">${icon('alert')}<span>Tip: Add at least a degree, project, or skill first so AI has real facts to expand!</span></div></div>`
              : ''
          }
          ${
            errorMsg
              ? `<div class="banner banner--warn"><div class="banner__body">${icon('error')}<span>${escapeHtml(errorMsg)}</span></div></div>`
              : ''
          }

          <div class="field">
            <span class="field__label">
              <span>1. Select target role</span>
              <span class="field__req">Required to continue</span>
            </span>
            <div class="chip-row">
              ${ROLE_PRESETS.map((r) => {
                const active = lastOptions.selectedRole === r;
                return `<button type="button" class="chip ${active ? 'chip--active' : ''}" data-pick-role="${escapeHtml(r)}">${active ? '✓ ' : ''}${escapeHtml(r)}</button>`;
              }).join('')}
            </div>
          </div>

          <label class="field">
            <span class="field__label">
              <span>2. Job description or custom role</span>
              <span class="field__opt">Optional if role selected above</span>
            </span>
            <textarea
              id="ai-job-target"
              class="field__textarea"
              rows="3"
              placeholder="Paste a job description or type your exact target role (e.g. Junior React Developer)..."
            >${escapeHtml(lastOptions.jobTarget)}</textarea>
          </label>

          <div class="form-grid-2">
            <label class="field">
              <span class="field__label">Target sheet size</span>
              <select id="ai-target-pages" class="field__select">
                <option value="1" ${lastOptions.targetPages === 1 ? 'selected' : ''}>1 A4 Page (Recommended)</option>
                <option value="2" ${lastOptions.targetPages === 2 ? 'selected' : ''}>2 A4 Pages (Detailed)</option>
              </select>
            </label>

            <label class="field">
              <span class="field__label">Writing style</span>
              <select id="ai-tone" class="field__select">
                <option value="ats" ${lastOptions.tone === 'ats' ? 'selected' : ''}>ATS Professional</option>
                <option value="fresher" ${lastOptions.tone === 'fresher' ? 'selected' : ''}>Fresher / Graduate</option>
                <option value="impact" ${lastOptions.tone === 'impact' ? 'selected' : ''}>Clear Impact &amp; Explanation</option>
                <option value="concise" ${lastOptions.tone === 'concise' ? 'selected' : ''}>Ultra-Concise</option>
              </select>
            </label>
          </div>

          <div id="ai-locked-hint" class="banner banner--info" style="padding:10px 12px;" ${unlocked ? 'hidden' : ''}>
            <div class="banner__body" style="font-size:13px;">
              ${icon('arrowUp')}
              <span>Pick a <strong>target role chip</strong> or type a <strong>job role/description</strong> above to unlock Generate &amp; Fit and Generate &amp; Preview.</span>
            </div>
          </div>

          <div style="border-top:1px solid var(--outline-variant);padding-top:10px;">
            <button type="button" class="btn btn--ghost btn--xs" id="ai-toggle-settings">
              ${icon('settings')}<span>API Settings (${escapeHtml(maskedKey)} · ${escapeHtml(model)})</span>
            </button>
            ${
              showSettings
                ? `
              <div class="form-stack" style="gap:10px;margin-top:10px;padding:12px;background:#f7f9fc;border-radius:8px;border:1px solid var(--outline-variant);">
                <label class="field">
                  <span class="field__label">OpenRouter API Key</span>
                  <input id="ai-key-input" type="password" class="field__input" value="${escapeHtml(apiKey)}" placeholder="sk-or-v1-..." />
                  <span class="field__hint">Stored locally in your browser. Move behind a server function before public deployment.</span>
                </label>
                <label class="field">
                  <span class="field__label">Model</span>
                  <input id="ai-model-input" type="text" class="field__input" value="${escapeHtml(model)}" placeholder="openrouter/free" />
                </label>
                <div>
                  <button type="button" class="btn btn--secondary btn--xs" id="ai-save-settings">Save settings</button>
                </div>
              </div>
            `
                : ''
            }
          </div>
        </div>
      `;

      footerHtml = `
        <button type="button" class="btn btn--secondary btn--sm" data-ai-close>Cancel</button>
        <div id="ai-unlocked-actions" style="display:flex;flex-wrap:wrap;gap:8px;" ${unlocked ? '' : 'hidden'}>
          <button type="button" class="btn btn--soft btn--sm" id="ai-run-btn">
            ${icon('eye')}<span>Generate &amp; Preview</span>
          </button>
          <button type="button" class="btn btn--ai btn--sm" id="ai-run-fit-btn">
            ${icon('fit')}<span>Generate &amp; Fit to Page</span>
          </button>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ai-modal-title">
        <div class="modal" style="max-width:660px;">
          <div class="modal__header">
            <h2 id="ai-modal-title" style="display:flex;align-items:center;gap:8px;">
              ${icon('wand')}<span>Generate with AI</span>
            </h2>
            <button type="button" class="icon-btn icon-btn--ghost" data-ai-close aria-label="Close dialog">
              ${icon('close')}
            </button>
          </div>
          <div class="modal__body">${bodyHtml}</div>
          <div class="modal__footer">${footerHtml}</div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-ai-close]').forEach((b) =>
      b.addEventListener('click', cleanupAndClose)
    );
    root.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) cleanupAndClose();
    });

    root.querySelectorAll('[data-pick-role]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const picked = chip.dataset.pickRole;
        lastOptions.selectedRole = lastOptions.selectedRole === picked ? '' : picked;
        // Preserve any typed text before re-rendering
        const jobEl = root.querySelector('#ai-job-target');
        if (jobEl) lastOptions.jobTarget = jobEl.value;
        const targetEl = root.querySelector('#ai-target-pages');
        if (targetEl) lastOptions.targetPages = Number(targetEl.value || 1);
        const toneEl = root.querySelector('#ai-tone');
        if (toneEl) lastOptions.tone = toneEl.value || 'ats';
        render();
      });
    });

    root.querySelector('#ai-job-target')?.addEventListener('input', (e) => {
      lastOptions.jobTarget = e.target.value;
      syncFooterUnlock();
    });

    root.querySelector('#ai-toggle-settings')?.addEventListener('click', () => {
      const jobEl = root.querySelector('#ai-job-target');
      if (jobEl) lastOptions.jobTarget = jobEl.value;
      const targetEl = root.querySelector('#ai-target-pages');
      if (targetEl) lastOptions.targetPages = Number(targetEl.value || 1);
      const toneEl = root.querySelector('#ai-tone');
      if (toneEl) lastOptions.tone = toneEl.value || 'ats';
      showSettings = !showSettings;
      render();
    });

    root.querySelector('#ai-save-settings')?.addEventListener('click', () => {
      const jobEl = root.querySelector('#ai-job-target');
      if (jobEl) lastOptions.jobTarget = jobEl.value;
      const targetEl = root.querySelector('#ai-target-pages');
      if (targetEl) lastOptions.targetPages = Number(targetEl.value || 1);
      const toneEl = root.querySelector('#ai-tone');
      if (toneEl) lastOptions.tone = toneEl.value || 'ats';
      const k = root.querySelector('#ai-key-input')?.value || '';
      const m = root.querySelector('#ai-model-input')?.value || 'openrouter/free';
      setStoredApiKey(k);
      setStoredModel(m);
      errorMsg = '';
      if (k.trim()) showSettings = false;
      showToast(k.trim() ? 'API key saved locally — ready to generate!' : 'API key cleared', 'ok');
      render();
    });

    const executeGenerate = async (applyImmediately = false) => {
      const targetEl = root.querySelector('#ai-target-pages');
      const toneEl = root.querySelector('#ai-tone');
      const jobEl = root.querySelector('#ai-job-target');
      if (targetEl) lastOptions.targetPages = Number(targetEl.value || 1);
      if (toneEl) lastOptions.tone = toneEl.value || 'ats';
      if (jobEl) lastOptions.jobTarget = jobEl.value || '';

      const combinedTarget = [lastOptions.selectedRole, lastOptions.jobTarget]
        .map((s) => s.trim())
        .filter(Boolean)
        .join(' — ');

      errorMsg = '';
      isLoading = true;
      const startTs = Date.now();
      activeAbort = new AbortController();
      progressInfo = { model: getStoredModel(), chars: 0, elapsedMs: 0, attempt: 1, totalAttempts: 5 };
      render();

      stopTimer();
      timerInterval = setInterval(() => {
        progressInfo.elapsedMs = Date.now() - startTs;
        updateLoadingDom();
      }, 150);

      try {
        const res = await generateResumeWithAI(store.getSnapshot().data, {
          targetPages: lastOptions.targetPages,
          tone: lastOptions.tone,
          jobTarget: combinedTarget,
          mode: 'rich',
          signal: activeAbort.signal,
          onProgress: (info) => {
            progressInfo = { ...progressInfo, ...info };
            updateLoadingDom();
          },
        });
        stopTimer();
        activeAbort = null;
        if (applyImmediately) {
          store.applyAiResult(res, lastOptions.targetPages);
          cleanupAndClose();
          if (typeof onApplied === 'function') onApplied(lastOptions.targetPages, false);
          return;
        }
        currentResult = res;
      } catch (err) {
        stopTimer();
        activeAbort = null;
        if (err?.message === 'Generation cancelled.') return;
        errorMsg = err?.message || 'Failed to generate resume improvements.';
        if (/api key|401/i.test(errorMsg)) showSettings = true;
        currentResult = null;
      } finally {
        stopTimer();
        isLoading = false;
        if (root.innerHTML) render();
      }
    };

    root.querySelector('#ai-run-btn')?.addEventListener('click', () => executeGenerate(false));
    root.querySelector('#ai-run-fit-btn')?.addEventListener('click', () => executeGenerate(true));

    root.querySelector('#ai-back-config')?.addEventListener('click', () => {
      currentResult = null;
      render();
    });

    root.querySelector('#ai-apply-btn')?.addEventListener('click', () => {
      if (!currentResult) return;
      store.applyAiResult(currentResult, lastOptions.targetPages);
      cleanupAndClose();
      if (typeof onApplied === 'function') onApplied(lastOptions.targetPages, false);
    });

    root.querySelector('#ai-apply-preview-btn')?.addEventListener('click', () => {
      if (!currentResult) return;
      store.applyAiResult(currentResult, lastOptions.targetPages);
      cleanupAndClose();
      if (typeof onApplied === 'function') onApplied(lastOptions.targetPages, true);
      if (typeof navigate === 'function') navigate('download');
    });
  };

  const onEsc = (e) => {
    if (e.key === 'Escape') cleanupAndClose();
  };
  document.addEventListener('keydown', onEsc);

  render();
}
