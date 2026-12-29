import { renderBulletsEditor, renderEntryCard } from '../components/entryCard.js';
import { ACTION_VERBS } from '../data/samples.js';
import { escapeHtml, formatDateRange } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function renderExperienceForm(data) {
  const list = data.experience || [];

  const cards = list.length
    ? list
        .map((exp, idx) => {
          const title = exp.role.trim() || exp.company.trim() || `Experience ${idx + 1}`;
          const subtitle = [exp.company.trim(), formatDateRange(exp.start, exp.end)]
            .filter(Boolean)
            .join(' · ');

          const bodyHtml = `
            <div class="form-stack" style="gap:12px;">
              <div class="form-grid-2">
                <label class="field">
                  <span class="field__label">Job title / role</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="experience"
                    data-entry-index="${idx}"
                    data-entry-field="role"
                    value="${escapeHtml(exp.role)}"
                    placeholder="Software Engineer"
                  />
                </label>

                <label class="field">
                  <span class="field__label">Company / organization</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="experience"
                    data-entry-index="${idx}"
                    data-entry-field="company"
                    value="${escapeHtml(exp.company)}"
                    placeholder="Northwind Health"
                  />
                </label>
              </div>

              <div class="form-grid-2">
                <label class="field">
                  <span class="field__label">Start date</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="experience"
                    data-entry-index="${idx}"
                    data-entry-field="start"
                    value="${escapeHtml(exp.start)}"
                    placeholder="Jun 2023"
                  />
                </label>

                <label class="field">
                  <span class="field__label">End date</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="experience"
                    data-entry-index="${idx}"
                    data-entry-field="end"
                    value="${escapeHtml(exp.end)}"
                    placeholder="Present"
                  />
                </label>
              </div>

              ${renderBulletsEditor(
                'experience',
                idx,
                exp.points,
                'Built accessible patient forms in React, cutting completion time by 28%.'
              )}

              <div class="field" style="gap:4px;">
                <span class="field__hint">Quick action verbs (click to start a new bullet):</span>
                <div class="chip-row">
                  ${ACTION_VERBS.slice(0, 8)
                    .map(
                      (v) =>
                        `<button type="button" class="chip" data-action="add-verb-bullet" data-section="experience" data-index="${idx}" data-verb="${v}">${v}…</button>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
          `;

          return renderEntryCard({
            section: 'experience',
            index: idx,
            total: list.length,
            title,
            subtitle,
            bodyHtml,
          });
        })
        .join('')
    : `
      <div class="empty-state">
        ${icon('work')}
        <p><strong>No work experience added.</strong></p>
        <p style="max-width:42ch;">This section is optional — perfect if you are a student or fresher. Try switching to the <strong>Fresher</strong> template to put Education and Projects first.</p>
      </div>
    `;

  return `
    <div class="form-header">
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <h1>Experience</h1>
          <span class="pill pill--subtle">Optional</span>
        </div>
        <p>List internships or full-time roles, most recent first.</p>
      </div>
      <span class="pill pill--subtle">Step 4 of 8</span>
    </div>

    <div class="entry-list">${cards}</div>

    <div>
      <button type="button" class="btn btn--soft btn--full" data-action="add-entry" data-section="experience">
        ${icon('plus')}<span>Add experience</span>
      </button>
    </div>
  `;
}

