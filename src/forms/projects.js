import { renderBulletsEditor, renderEntryCard } from '../components/entryCard.js';
import { ACTION_VERBS } from '../data/samples.js';
import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function renderProjectsForm(data) {
  const list = data.projects || [];

  const cards = list.length
    ? list
        .map((proj, idx) => {
          const title = proj.title.trim() || `Project ${idx + 1}`;
          const subtitle = proj.tech.trim();

          const bodyHtml = `
            <div class="form-stack" style="gap:12px;">
              <div class="form-grid-2">
                <label class="field">
                  <span class="field__label">Project title</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="projects"
                    data-entry-index="${idx}"
                    data-entry-field="title"
                    value="${escapeHtml(proj.title)}"
                    placeholder="PlainForm Validator"
                  />
                </label>

                <label class="field">
                  <span class="field__label">Tech stack</span>
                  <input
                    type="text"
                    class="field__input"
                    data-entry-section="projects"
                    data-entry-index="${idx}"
                    data-entry-field="tech"
                    value="${escapeHtml(proj.tech)}"
                    placeholder="HTML, CSS, JavaScript"
                  />
                </label>
              </div>

              <label class="field">
                <span class="field__label">
                  <span>Live demo or GitHub URL</span>
                  <span class="field__opt">Optional</span>
                </span>
                <input
                  type="url"
                  class="field__input"
                  data-entry-section="projects"
                  data-entry-index="${idx}"
                  data-entry-field="link"
                  value="${escapeHtml(proj.link)}"
                  placeholder="https://github.com/username/project"
                />
              </label>

              ${renderBulletsEditor(
                'projects',
                idx,
                proj.points,
                'Built a responsive web app that solved X and achieved Y.'
              )}

              <div class="field" style="gap:4px;">
                <span class="field__hint">Quick action verbs:</span>
                <div class="chip-row">
                  ${ACTION_VERBS.slice(0, 6)
                    .map(
                      (v) =>
                        `<button type="button" class="chip" data-action="add-verb-bullet" data-section="projects" data-index="${idx}" data-verb="${v}">${v}…</button>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
          `;

          return renderEntryCard({
            section: 'projects',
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
        ${icon('folder')}
        <p>No projects added yet. Showcase personal, academic, or open-source work.</p>
      </div>
    `;

  return `
    <div class="form-header">
      <div>
        <h1>Projects</h1>
        <p>Highlight hands-on work with clear tools and measurable results.</p>
      </div>
      <span class="pill pill--subtle">Step 5 of 8</span>
    </div>

    <div class="entry-list">${cards}</div>

    <div>
      <button type="button" class="btn btn--soft btn--full" data-action="add-entry" data-section="projects">
        ${icon('plus')}<span>Add project</span>
      </button>
    </div>
  `;
}

