import { store } from '../store/resumeStore.js';
import { escapeHtml, formatRelativeTime } from '../utils/escape.js';
import { icon } from '../utils/icons.js';
import { showToast } from './toast.js';

let activeCleanup = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

function mountModal(title, bodyHtml, footerHtml = '', onMount) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return;

  const prevFocus = document.activeElement;
  root.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal">
        <div class="modal__header">
          <h2 id="modal-title">${escapeHtml(title)}</h2>
          <button type="button" class="icon-btn icon-btn--ghost" data-modal-close aria-label="Close dialog">
            ${icon('close')}
          </button>
        </div>
        <div class="modal__body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal__footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;

  const backdrop = root.querySelector('.modal-backdrop');
  const onKey = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  activeCleanup = () => {
    document.removeEventListener('keydown', onKey);
    if (prevFocus && typeof prevFocus.focus === 'function') {
      try {
        prevFocus.focus();
      } catch {
        // ignore
      }
    }
  };

  if (typeof onMount === 'function') onMount(root);
  const firstBtn = root.querySelector('input, textarea, button:not([data-modal-close])');
  if (firstBtn) firstBtn.focus();
}

export function openConfirmModal({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
  mountModal(
    title,
    `<p style="color:var(--ink-muted);line-height:1.55;">${escapeHtml(message)}</p>`,
    `
      <button type="button" class="btn btn--secondary btn--sm" data-modal-close>Cancel</button>
      <button type="button" class="btn ${danger ? 'btn--danger-outline' : 'btn--primary'} btn--sm" id="modal-confirm-btn">${escapeHtml(confirmLabel)}</button>
    `,
    (root) => {
      root.querySelector('#modal-confirm-btn')?.addEventListener('click', () => {
        closeModal();
        onConfirm?.();
      });
    }
  );
}

export function openResumesModal() {
  const renderList = (root) => {
    const { profiles, activeId } = store.getSnapshot();
    const listHtml = profiles
      .map((p) => {
        const isActive = p.id === activeId;
        const tmpl = (p.data.template || 'modern');
        const tmplLabel = tmpl.charAt(0).toUpperCase() + tmpl.slice(1);
        return `
          <div class="draft-item ${isActive ? 'draft-item--active' : ''}">
            <div class="draft-item__info">
              <strong>${escapeHtml(p.title)} ${isActive ? '<span class="pill pill--pen" style="font-size:11px;padding:1px 7px;margin-left:4px;">Active</span>' : ''}</strong>
              <span>${tmplLabel} template · Updated ${formatRelativeTime(p.updatedAt)}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${
                isActive
                  ? ''
                  : `<button type="button" class="btn btn--soft btn--xs" data-switch="${p.id}">Open</button>`
              }
              <button type="button" class="btn btn--secondary btn--xs" data-rename="${p.id}" data-title="${escapeHtml(p.title)}">Rename</button>
              <button type="button" class="icon-btn icon-btn--danger" style="min-width:32px;min-height:32px;" data-del="${p.id}" aria-label="Delete ${escapeHtml(p.title)}">${icon('trash')}</button>
            </div>
          </div>
        `;
      })
      .join('');

    const container = root.querySelector('#draft-list-wrap');
    if (container) container.innerHTML = listHtml;

    root.querySelectorAll('[data-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.switchProfile(btn.dataset.switch);
        showToast('Switched resume', 'ok');
        closeModal();
      });
    });
    root.querySelectorAll('[data-rename]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = window.prompt('Rename this resume:', btn.dataset.title || '');
        if (next && next.trim()) {
          store.renameProfile(btn.dataset.rename, next.trim());
          renderList(root);
        }
      });
    });
    root.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.del;
        store.deleteProfile(id);
        showToast('Resume removed', 'default');
        renderList(root);
      });
    });
  };

  mountModal(
    'Saved resumes on this device',
    `
      <p style="font-size:14px;color:var(--ink-muted);margin-bottom:14px;">
        Manage multiple versions of your resume (e.g., Frontend, Data Analyst, Internship). Everything is stored privately in your browser.
      </p>
      <div id="draft-list-wrap" class="draft-list"></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;">
        <button type="button" class="btn btn--primary btn--sm" id="new-blank-res">${icon('plus')}<span>New blank</span></button>
        <button type="button" class="btn btn--soft btn--sm" id="dup-res">${icon('copy')}<span>Duplicate current</span></button>
        <button type="button" class="btn btn--secondary btn--sm" id="new-fresher-res">Load Fresher sample</button>
      </div>
    `,
    `<button type="button" class="btn btn--secondary btn--sm" data-modal-close>Done</button>`,
    (root) => {
      renderList(root);
      root.querySelector('#new-blank-res')?.addEventListener('click', () => {
        store.createNewResume('blank', 'New Resume');
        showToast('Created blank resume', 'ok');
        closeModal();
      });
      root.querySelector('#dup-res')?.addEventListener('click', () => {
        store.duplicateActiveResume();
        showToast('Duplicated current resume', 'ok');
        renderList(root);
      });
      root.querySelector('#new-fresher-res')?.addEventListener('click', () => {
        store.createNewResume('fresher', 'Arjun Mehta — Fresher');
        showToast('Loaded Fresher sample', 'ok');
        closeModal();
      });
    }
  );
}

export function openImportJsonModal(onSuccess) {
  mountModal(
    'Import JSON backup',
    `
      <div class="form-stack">
        <p style="font-size:14px;color:var(--ink-muted);">
          Restore a previously exported DraftPaper JSON file. You can pick a <code>.json</code> file or paste the JSON below.
        </p>
        <label class="field">
          <span class="field__label">Choose a .json file</span>
          <input id="import-file-input" type="file" accept=".json,application/json" class="field__input" style="padding:8px;" />
        </label>
        <label class="field">
          <span class="field__label">Or paste JSON data</span>
          <textarea id="import-json-text" class="field__textarea" rows="6" placeholder='{ "template": "modern", "personal": { "name": "..." }, ... }'></textarea>
        </label>
        <label style="display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;">
          <input type="checkbox" id="import-as-new" checked style="width:18px;height:18px;accent-color:var(--pen);" />
          <span>Save as a new resume (keeps my current draft safe)</span>
        </label>
        <div id="import-error" class="field__error" hidden>${icon('error')}<span></span></div>
      </div>
    `,
    `
      <button type="button" class="btn btn--secondary btn--sm" data-modal-close>Cancel</button>
      <button type="button" class="btn btn--primary btn--sm" id="do-import-btn">${icon('upload')}<span>Import resume</span></button>
    `,
    (root) => {
      const fileInput = root.querySelector('#import-file-input');
      const textarea = root.querySelector('#import-json-text');
      const errBox = root.querySelector('#import-error');
      const errText = errBox.querySelector('span');

      fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          textarea.value = String(reader.result || '');
          errBox.hidden = true;
        };
        reader.onerror = () => {
          errText.textContent = 'Could not read that file.';
          errBox.hidden = false;
        };
        reader.readAsText(file);
      });

      root.querySelector('#do-import-btn').addEventListener('click', () => {
        const raw = textarea.value.trim();
        if (!raw) {
          errText.textContent = 'Please select a JSON file or paste JSON first.';
          errBox.hidden = false;
          return;
        }
        const asNew = root.querySelector('#import-as-new').checked;
        const res = store.importJsonString(raw, asNew);
        if (!res.ok) {
          errText.textContent = res.error;
          errBox.hidden = false;
          return;
        }
        closeModal();
        showToast(`Imported "${res.name}"`, 'ok');
        onSuccess?.();
      });
    }
  );
}

