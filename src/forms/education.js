import { renderEntryCard } from '../components/entryCard.js';
import { escapeHtml, formatDateRange } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function renderEducationForm(data) {
  const list = data.education || [];

  const cards = list.length
    ? list
        .map((edu, idx) => {
          const title = edu.school.trim() || edu.degree.trim() || `Education ${idx + 1}`;
          const subtitle = [edu.degree.trim(), formatDateRange(edu.start, edu.end)]
            .filter(Boolean)
            .join(' · ');

          const bodyHtml = `
            <div class="form-stack" style="gap:12px;">
              <label class="field">
                <span class="field__label">College, university, or school</span>
                <input
                  type="text"
                  class="field__input"
                  data-entry-section="education"
                  data-entry-index="${idx}"
                  data-entry-field="school"
                  value="${escapeHtml(edu.school)}"
                  placeholder="University of Washington"
                />
              </label>

              <label class="field">
                <span class="field__label">Degree / program</span>
                <input
                  type="text"
                  class="field__input"
                  data-entry-section="education"
                  data-entry-index="${idx}"
                  data-entry-field="degree"
                  value="${escapeHtml(edu.degree)}"
                  placeholder="B.S. in Computer Science"
                />
              </label>

              <div class="form-grid-2">
                <label class="field">
                  <span class="field__label">Start year</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="education"
                    data-entry-index="${idx}"
                    data-entry-field="start"
                    value="${escapeHtml(edu.start)}"
                    placeholder="2021"
                  />
                </label>

                <label class="field">
                  <span class="field__label">End year / expected</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="education"
                    data-entry-index="${idx}"
                    data-entry-field="end"
                    value="${escapeHtml(edu.end)}"
                    placeholder="2025"
                  />
                </label>
              </div>

              <label class="field">
                <span class="field__label">
                  <span>CGPA / GPA / Percentage</span>
                  <span class="field__opt">Optional</span>
                </span>
                <input
                  type="text"
                  class="field__input"
                  data-entry-section="education"
                  data-entry-index="${idx}"
                  data-entry-field="score"
                  value="${escapeHtml(edu.score)}"
                  placeholder="CGPA: 8.7 / 10 or GPA: 3.8 / 4.0"
                />
              </label>
            </div>
          `;

          return renderEntryCard({
            section: 'education',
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
        ${icon('school')}
        <p>No education entries yet. Add your most recent degree or school.</p>
      </div>
    `;

  return `
    <div class="form-header">
      <div>
        <h1>Education</h1>
        <p>Most recent first. Use the arrow buttons to reorder entries.</p>
      </div>
      <span class="pill pill--subtle">Step 3 of 8</span>
    </div>

    <div class="entry-list">${cards}</div>

    <div>
      <button type="button" class="btn btn--soft btn--full" data-action="add-entry" data-section="education">
        ${icon('plus')}<span>Add education</span>
      </button>
    </div>
  `;
}

