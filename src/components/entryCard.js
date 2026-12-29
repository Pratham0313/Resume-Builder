import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function renderEntryCard({
  section,
  index,
  total,
  title,
  subtitle = '',
  bodyHtml,
}) {
  const isFirst = index === 0;
  const isLast = index === total - 1;
  return `
    <article class="entry-card" data-entry-section="${section}" data-entry-index="${index}">
      <header class="entry-card__header">
        <div style="min-width:0;flex:1;">
          <div class="entry-card__title">${escapeHtml(title)}</div>
          ${subtitle ? `<div class="entry-card__subtitle">${escapeHtml(subtitle)}</div>` : ''}
        </div>
        <div class="entry-card__actions">
          <button
            type="button"
            class="icon-btn"
            data-action="move-entry"
            data-section="${section}"
            data-index="${index}"
            data-delta="-1"
            aria-label="Move entry up"
            title="Move up"
            ${isFirst ? 'disabled' : ''}
          >${icon('arrowUp')}</button>
          <button
            type="button"
            class="icon-btn"
            data-action="move-entry"
            data-section="${section}"
            data-index="${index}"
            data-delta="1"
            aria-label="Move entry down"
            title="Move down"
            ${isLast ? 'disabled' : ''}
          >${icon('arrowDown')}</button>
          <button
            type="button"
            class="icon-btn icon-btn--danger"
            data-action="remove-entry"
            data-section="${section}"
            data-index="${index}"
            aria-label="Delete entry"
            title="Delete"
          >${icon('trash')}</button>
        </div>
      </header>
      ${bodyHtml}
    </article>
  `;
}

export function renderBulletsEditor(section, entryIndex, points = [], placeholder = 'Built feature X using Y, improving Z by 25%.') {
  const rows = (points.length ? points : [''])
    .map((pt, bIdx, arr) => {
      return `
        <div class="bullet-row">
          <span class="bullet-row__marker" aria-hidden="true">•</span>
          <textarea
            class="field__textarea"
            rows="2"
            data-bullet-section="${section}"
            data-entry-index="${entryIndex}"
            data-bullet-index="${bIdx}"
            placeholder="${escapeHtml(placeholder)}"
            aria-label="Bullet point ${bIdx + 1}"
          >${escapeHtml(pt)}</textarea>
          <div class="bullet-row__btns">
            <button
              type="button"
              class="icon-btn"
              style="min-width:30px;min-height:30px;"
              data-action="move-bullet"
              data-section="${section}"
              data-index="${entryIndex}"
              data-bindex="${bIdx}"
              data-delta="-1"
              aria-label="Move bullet up"
              title="Move up"
              ${bIdx === 0 ? 'disabled' : ''}
            >${icon('arrowUp')}</button>
            <button
              type="button"
              class="icon-btn"
              style="min-width:30px;min-height:30px;"
              data-action="move-bullet"
              data-section="${section}"
              data-index="${entryIndex}"
              data-bindex="${bIdx}"
              data-delta="1"
              aria-label="Move bullet down"
              title="Move down"
              ${bIdx === arr.length - 1 ? 'disabled' : ''}
            >${icon('arrowDown')}</button>
            <button
              type="button"
              class="icon-btn icon-btn--danger"
              style="min-width:30px;min-height:30px;"
              data-action="remove-bullet"
              data-section="${section}"
              data-index="${entryIndex}"
              data-bindex="${bIdx}"
              aria-label="Remove bullet"
              title="Remove bullet"
            >${icon('close')}</button>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="bullets-box">
      <div class="field__label">
        <span>Key points / achievements</span>
        <span class="field__opt">Press Ctrl+Enter to add bullet</span>
      </div>
      ${rows}
      <div>
        <button
          type="button"
          class="btn btn--soft btn--xs"
          data-action="add-bullet"
          data-section="${section}"
          data-index="${entryIndex}"
        >${icon('plus')}<span>Add bullet</span></button>
      </div>
    </div>
  `;
}

