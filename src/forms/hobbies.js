import { HOBBY_SUGGESTIONS } from '../data/samples.js';
import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function renderHobbiesForm(data) {
  const hobbies = data.hobbies || [];

  const chipsHtml = hobbies.length
    ? hobbies
        .map(
          (hobby, idx) => `
          <span class="chip chip--active chip--static">
            <span>${escapeHtml(hobby)}</span>
            <button
              type="button"
              class="chip__remove"
              data-action="remove-hobby"
              data-index="${idx}"
              aria-label="Remove ${escapeHtml(hobby)}"
              title="Remove"
            >×</button>
          </span>
        `
        )
        .join('')
    : '<p class="field__hint">No hobbies added yet. Add a few interests that show your personality or curiosity.</p>';

  const suggestionsHtml = HOBBY_SUGGESTIONS.map((item) => {
    const already = hobbies.some((h) => h.toLowerCase() === item.toLowerCase());
    return `
      <button
        type="button"
        class="chip ${already ? 'chip--active' : ''}"
        data-action="quick-hobby"
        data-hobby="${escapeHtml(item)}"
        ${already ? 'disabled' : ''}
      >${already ? '✓ ' : '+ '}${escapeHtml(item)}</button>
    `;
  }).join('');

  return `
    <div class="form-header">
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <h1>Hobbies &amp; Interests</h1>
          <span class="pill pill--subtle">Optional</span>
        </div>
        <p>Keep it short and genuine — 3 to 5 hobbies add a human touch without crowding the page.</p>
      </div>
      <span class="pill pill--subtle">Step 7 of 8</span>
    </div>

    <div class="form-stack">
      <div class="field">
        <label for="quick-hobby-input" class="field__label">Add a hobby or interest</label>
        <div class="inline-add-row">
          <input
            id="quick-hobby-input"
            type="text"
            class="field__input"
            placeholder="Type a hobby (e.g. Photography) and press Enter"
          />
          <button type="button" class="btn btn--primary btn--sm" data-action="add-hobby-input">
            ${icon('plus')}<span>Add</span>
          </button>
        </div>
      </div>

      <div class="field">
        <span class="field__label">
          <span>Your hobbies</span>
          <span class="field__opt tabular-nums">${hobbies.length} added</span>
        </span>
        <div class="chip-row">${chipsHtml}</div>
      </div>

      <label class="field">
        <span class="field__label">
          <span>Bulk edit (comma-separated)</span>
          <span class="field__opt">Paste or edit list</span>
        </span>
        <textarea
          id="input-hobbies-bulk"
          class="field__textarea"
          rows="2"
          data-bind="hobbies-bulk"
          placeholder="Reading, Chess, Photography, Hiking"
        >${escapeHtml(hobbies.join(', '))}</textarea>
      </label>

      <div class="card" style="padding:16px;background:#f7f9fc;display:flex;flex-direction:column;gap:10px;">
        <span style="font-size:13.5px;font-weight:700;color:var(--ink);">Quick suggestions</span>
        <div class="chip-row">${suggestionsHtml}</div>
      </div>
    </div>
  `;
}

