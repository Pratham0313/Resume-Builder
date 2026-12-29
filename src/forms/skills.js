import { SKILL_SUGGESTIONS } from '../data/samples.js';
import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function renderSkillsForm(data) {
  const skills = data.skills || [];

  const chipsHtml = skills.length
    ? skills
        .map(
          (skill, idx) => `
          <span class="chip chip--active chip--static">
            <span>${escapeHtml(skill)}</span>
            <button
              type="button"
              class="chip__remove"
              data-action="remove-skill"
              data-index="${idx}"
              aria-label="Remove ${escapeHtml(skill)}"
              title="Remove"
            >×</button>
          </span>
        `
        )
        .join('')
    : '<p class="field__hint">No skills added yet. Add a skill above or paste a comma-separated list below.</p>';

  const suggestionsHtml = Object.entries(SKILL_SUGGESTIONS)
    .map(([group, items]) => {
      return `
        <div style="display:flex;flex-direction:column;gap:6px;">
          <span style="font-size:12.5px;font-weight:600;color:var(--ink-muted);">${escapeHtml(group)}</span>
          <div class="chip-row">
            ${items
              .map((item) => {
                const already = skills.some((s) => s.toLowerCase() === item.toLowerCase());
                return `
                  <button
                    type="button"
                    class="chip ${already ? 'chip--active' : ''}"
                    data-action="quick-skill"
                    data-skill="${escapeHtml(item)}"
                    ${already ? 'disabled' : ''}
                  >${already ? '✓ ' : '+ '}${escapeHtml(item)}</button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="form-header">
      <div>
        <h1>Skills</h1>
        <p>Plain text lists with no rating bars so ATS software parses every skill accurately.</p>
      </div>
      <span class="pill pill--subtle">Step 6 of 8</span>
    </div>

    <div class="form-stack">
      <div class="field">
        <label for="quick-skill-input" class="field__label">Add a skill</label>
        <div class="inline-add-row">
          <input
            id="quick-skill-input"
            type="text"
            class="field__input"
            placeholder="Type a skill (e.g. React) and press Enter"
          />
          <button type="button" class="btn btn--primary btn--sm" data-action="add-skill-input">
            ${icon('plus')}<span>Add</span>
          </button>
        </div>
      </div>

      <div class="field">
        <span class="field__label">
          <span>Your skills</span>
          <span class="field__opt tabular-nums">${skills.length} added</span>
        </span>
        <div class="chip-row">${chipsHtml}</div>
      </div>

      <label class="field">
        <span class="field__label">
          <span>Bulk edit (comma-separated)</span>
          <span class="field__opt">Paste a list anytime</span>
        </span>
        <textarea
          id="input-skills-bulk"
          class="field__textarea"
          rows="3"
          data-bind="skills-bulk"
          placeholder="TypeScript, React, HTML/CSS, Node.js, SQL, Git"
        >${escapeHtml(skills.join(', '))}</textarea>
      </label>

      <div class="card" style="padding:16px;background:#f7f9fc;display:flex;flex-direction:column;gap:12px;">
        <span style="font-size:13.5px;font-weight:700;color:var(--ink);">Popular skill suggestions</span>
        ${suggestionsHtml}
      </div>
    </div>
  `;
}

