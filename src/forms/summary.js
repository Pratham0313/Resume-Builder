import { SUMMARY_STARTERS } from '../data/samples.js';
import { escapeHtml } from '../utils/escape.js';

export function renderSummaryForm(data) {
  const summary = data.summary || '';
  const words = summary.trim() ? summary.trim().split(/\s+/).length : 0;

  return `
    <div class="form-header">
      <div>
        <h1>Professional summary</h1>
        <p>Two or three plain sentences about your role, strengths, and focus.</p>
      </div>
      <span class="pill pill--subtle">Step 2 of 8</span>
    </div>

    <div class="form-stack">
      <label class="field">
        <span class="field__label">
          <span>Summary</span>
          <span class="field__opt tabular-nums" id="summary-word-count">${words} words · aim for 25–55</span>
        </span>
        <textarea
          id="input-summary"
          class="field__textarea"
          rows="5"
          data-bind="summary"
          placeholder="Detail-oriented software engineer with experience building accessible web apps..."
        >${escapeHtml(summary)}</textarea>
        <span class="field__hint">Keep it specific and skip buzzwords like "hardworking rockstar".</span>
      </label>

      <div class="field">
        <span class="field__label">Need a starting point? Click to insert &amp; customize:</span>
        <div class="chip-row">
          ${SUMMARY_STARTERS.map(
            (st, idx) => `
            <button
              type="button"
              class="chip"
              data-action="insert-summary"
              data-index="${idx}"
            >${escapeHtml(st.label)}</button>
          `
          ).join('')}
        </div>
      </div>
    </div>
  `;
}

