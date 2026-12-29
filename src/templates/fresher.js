import { escapeHtml } from '../utils/escape.js';
import {
  getContactParts,
  getLinksItems,
  renderEducationSection,
  renderExperienceSection,
  renderExtrasSection,
  renderHobbiesSection,
  renderOrderedSections,
  renderProjectsSection,
  renderSkillsSection,
  renderSummarySection,
  wrapSheet,
} from './helpers.js';

// FRESHER: Distinct Bold Banner + Education Timeline + 2-Column Project Cards + Footer Strip
export function renderFresher(data, prefs = {}, options = {}) {
  const p = data.personal || {};
  const name = escapeHtml(p.name?.trim() || 'Your Name');
  const contactLine = getContactParts(data)
    .map((v) => escapeHtml(v))
    .join('  |  ');
  const linksHtml = getLinksItems(data)
    .map((l) =>
      l.href
        ? `<a href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`
        : `<span>${escapeHtml(l.label)}</span>`
    )
    .join('  ·  ');

  const bannerHtml = `
    <header class="f-banner">
      <div class="f-banner__info">
        <h1 class="r-name">${name}</h1>
        ${contactLine ? `<p class="f-contact">${contactLine}</p>` : ''}
        ${linksHtml ? `<p class="f-links">${linksHtml}</p>` : ''}
      </div>
    </header>
  `;

  const skillsHtml = renderSkillsSection(data, { tags: true });
  const hobbiesHtml = renderHobbiesSection(data, { tags: true });
  const dualStrip =
    skillsHtml && hobbiesHtml
      ? `<div class="f-dual-strip">${skillsHtml}${hobbiesHtml}</div>`
      : skillsHtml || hobbiesHtml;

  const defaultOrder = ['summary', 'education', 'projects', 'experience', 'extras'];
  const aiOrder = Array.isArray(prefs.sectionOrder)
    ? prefs.sectionOrder.filter((s) => defaultOrder.includes(s))
    : defaultOrder;

  const bodySections = renderOrderedSections(
    { ...data, _order: aiOrder.length ? aiOrder : defaultOrder },
    defaultOrder,
    {
      summary: () => renderSummarySection(data),
      education: () => renderEducationSection(data, { timeline: true }),
      projects: () => renderProjectsSection(data, { cards: true }),
      experience: () => renderExperienceSection(data),
      extras: () => renderExtrasSection(data),
    }
  );

  const content = `
    ${bannerHtml}
    <div class="f-content">
      <div class="r-body">
        ${bodySections}
        ${dualStrip}
      </div>
    </div>
  `;

  return wrapSheet('fresher', content, prefs, options);
}
