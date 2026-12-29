import {
  renderEducationSection,
  renderExperienceSection,
  renderExtrasSection,
  renderHeader,
  renderHobbiesSection,
  renderOrderedSections,
  renderProjectsSection,
  renderSkillsSection,
  renderSummarySection,
  wrapSheet,
} from './helpers.js';

export function renderClassic(data, prefs = {}, options = {}) {
  const defaultOrder = ['summary', 'experience', 'education', 'projects', 'skills', 'extras', 'hobbies'];
  const order = Array.isArray(prefs.sectionOrder) && prefs.sectionOrder.length ? prefs.sectionOrder : defaultOrder;
  const d = { ...data, _order: order };

  const sections = renderOrderedSections(d, defaultOrder, {
    summary: () => renderSummarySection(data),
    experience: () => renderExperienceSection(data),
    education: () => renderEducationSection(data),
    projects: () => renderProjectsSection(data),
    skills: () => renderSkillsSection(data),
    hobbies: () => renderHobbiesSection(data),
    extras: () => renderExtrasSection(data),
  });

  const content = `${renderHeader(data, prefs)}${sections ? `<div class="r-body">${sections}</div>` : ''}`;
  return wrapSheet('classic', content, prefs, options);
}
