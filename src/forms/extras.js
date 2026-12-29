import { renderEntryCard } from '../components/entryCard.js';
import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

const EXTRA_TEMPLATES = [
  { label: 'Certification', text: 'Certification: AWS Cloud Practitioner (2025)' },
  { label: 'Award / Hackathon', text: 'Winner: Smart India Hackathon Finalist (2024)' },
  { label: 'Languages', text: 'Languages: English (Fluent), Hindi (Native)' },
  { label: 'Volunteer', text: 'Volunteer: Mentored 20+ junior students in web basics' },
];

export function renderExtrasForm(data) {
  const list = data.extras || [];

  const cards = list.length
    ? list
        .map((item, idx) => {
          const title = String(item).trim().slice(0, 44) || `Item ${idx + 1}`;
          const bodyHtml = `
            <label class="field">
              <span class="field__label sr-only">Extra item ${idx + 1}</span>
              <input
                type="text"
                class="field__input"
                data-entry-section="extras"
                data-entry-index="${idx}"
                data-entry-field="value"
                value="${escapeHtml(item)}"
                placeholder="e.g. Certification: Google Data Analytics, 2024"
              />
            </label>
          `;
          return renderEntryCard({
            section: 'extras',
            index: idx,
            total: list.length,
            title,
            bodyHtml,
          });
        })
        .join('')
    : `
      <div class="empty-state">
        ${icon('star')}
        <p>No extras added yet. Add certifications, awards, languages, or volunteer work.</p>
      </div>
    `;

  return `
    <div class="form-header">
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <h1>Certifications &amp; Extras</h1>
          <span class="pill pill--subtle">Optional</span>
        </div>
        <p>Achievements, certifications, languages, coursework, or volunteering.</p>
      </div>
      <span class="pill pill--subtle">Step 8 of 8</span>
    </div>

    <div class="entry-list">${cards}</div>

    <div>
      <button type="button" class="btn btn--soft btn--full" data-action="add-entry" data-section="extras">
        ${icon('plus')}<span>Add item</span>
      </button>
    </div>

    <div class="field">
      <span class="field__hint">Quick add examples:</span>
      <div class="chip-row">
        ${EXTRA_TEMPLATES.map(
          (t) =>
            `<button type="button" class="chip" data-action="add-extra-preset" data-text="${escapeHtml(t.text)}">+ ${escapeHtml(t.label)}</button>`
        ).join('')}
      </div>
    </div>

    <div class="ai-callout">
      <div style="display:flex;gap:12px;align-items:flex-start;">
        <div class="ai-callout__icon">${icon('wand')}</div>
        <div style="flex:1;min-width:0;">
          <h2 style="font-size:15.5px;font-weight:700;color:var(--ink);">All done entering your details?</h2>
          <p style="font-size:13.5px;color:var(--ink-muted);margin-top:2px;">
            Let AI write fuller descriptions, add helpful extra lines, and automatically raise or adjust font size &amp; spacing so your resume fills the A4 page cleanly.
          </p>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button type="button" class="btn btn--ai btn--sm" data-action="open-ai-generate">
          ${icon('wand')}<span>Generate</span>
        </button>
        <button type="button" class="btn btn--secondary btn--sm" data-action="fit-sheet">
          ${icon('fit')}<span>Auto-fit 1 page</span>
        </button>
      </div>
    </div>
  `;
}

