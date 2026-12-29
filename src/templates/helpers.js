import {
  displayUrl,
  escapeHtml,
  formatDateRange,
  safeUrl,
} from '../utils/escape.js';

export function getContactParts(data) {
  const p = data.personal || {};
  return [p.city, p.email, p.phone]
    .map((v) => String(v ?? '').trim())
    .filter(Boolean);
}

export function getLinksItems(data) {
  return (data.personal?.links || [])
    .map((l) => {
      const href = safeUrl(l.url);
      const label = (l.label || '').trim() || displayUrl(l.url);
      if (!label) return null;
      return { href, label };
    })
    .filter(Boolean);
}

export function renderPhoto() {
  return '';
}

export function renderHeader(data) {
  const p = data.personal || {};
  const name = escapeHtml(p.name?.trim() || 'Your Name');
  const contactParts = getContactParts(data).map((v) => escapeHtml(v));
  const linksHtml = getLinksItems(data)
    .map((l) =>
      l.href
        ? `<a href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`
        : `<span>${escapeHtml(l.label)}</span>`
    )
    .join(' <span aria-hidden="true">·</span> ');

  return `
    <header class="r-header">
      <div class="r-header__info">
        <h1 class="r-name">${name}</h1>
        ${contactParts.length ? `<p class="r-contact">${contactParts.join(' · ')}</p>` : ''}
        ${linksHtml ? `<p class="r-links">${linksHtml}</p>` : ''}
      </div>
    </header>
  `;
}

export function renderSummarySection(data) {
  const text = String(data.summary ?? '').trim();
  if (!text) return '';
  return `
    <section class="r-section">
      <h2 class="r-heading">Summary</h2>
      <p class="r-text">${escapeHtml(text)}</p>
    </section>
  `;
}

export function renderExperienceSection(data) {
  const items = (data.experience || []).filter(
    (e) => e.company?.trim() || e.role?.trim() || (e.points || []).some((p) => p.trim())
  );
  if (!items.length) return '';

  const html = items
    .map((e) => {
      const role = escapeHtml(e.role?.trim() || '');
      const company = escapeHtml(e.company?.trim() || '');
      const titleLine =
        role && company
          ? `${role} <span class="r-entry__org">· ${company}</span>`
          : role || company || 'Role';
      const dates = escapeHtml(formatDateRange(e.start, e.end));
      const bullets = (e.points || [])
        .map((pt) => String(pt ?? '').trim())
        .filter(Boolean)
        .map((pt) => `<li>${escapeHtml(pt)}</li>`)
        .join('');

      return `
        <div class="r-entry">
          <div class="r-entry__top">
            <div class="r-entry__title">${titleLine}</div>
            ${dates ? `<div class="r-entry__date">${dates}</div>` : ''}
          </div>
          ${bullets ? `<ul class="r-bullets">${bullets}</ul>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <section class="r-section">
      <h2 class="r-heading">Experience</h2>
      <div class="r-entries">${html}</div>
    </section>
  `;
}

export function renderEducationSection(data, opts = {}) {
  const items = (data.education || []).filter(
    (e) => e.school?.trim() || e.degree?.trim() || e.score?.trim()
  );
  if (!items.length) return '';

  const html = items
    .map((e) => {
      const degree = escapeHtml(e.degree?.trim() || '');
      const school = escapeHtml(e.school?.trim() || '');
      const dates = escapeHtml(formatDateRange(e.start, e.end));
      const score = escapeHtml(e.score?.trim() || '');

      if (opts.compact) {
        return `
          <div class="r-entry r-entry--compact">
            <div class="r-entry__title">${degree || school || 'Education'}</div>
            ${school && degree ? `<div class="r-entry__sub">${school}</div>` : ''}
            ${dates || score ? `<div class="r-entry__sub">${[dates, score].filter(Boolean).join(' · ')}</div>` : ''}
          </div>
        `;
      }

      const titleLine =
        degree && school
          ? `${degree} <span class="r-entry__org">· ${school}</span>`
          : degree || school || 'Education';

      return `
        <div class="r-entry ${opts.timeline ? 'r-timeline-item' : ''}">
          <div class="r-entry__top">
            <div class="r-entry__title">${titleLine}</div>
            ${dates ? `<div class="r-entry__date">${dates}</div>` : ''}
          </div>
          ${score ? `<div class="r-entry__sub">${score}</div>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <section class="r-section">
      <h2 class="r-heading">Education</h2>
      <div class="r-entries ${opts.timeline ? 'r-timeline' : ''}">${html}</div>
    </section>
  `;
}

export function renderProjectsSection(data, opts = {}) {
  const items = (data.projects || []).filter(
    (p) => p.title?.trim() || p.tech?.trim() || (p.points || []).some((pt) => pt.trim())
  );
  if (!items.length) return '';

  const html = items
    .map((p) => {
      const title = escapeHtml(p.title?.trim() || 'Project');
      const tech = escapeHtml(p.tech?.trim() || '');
      const href = safeUrl(p.link);
      const linkHtml = href
        ? `<a class="r-entry__link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(displayUrl(p.link))}</a>`
        : '';
      const bullets = (p.points || [])
        .map((pt) => String(pt ?? '').trim())
        .filter(Boolean)
        .map((pt) => `<li>${escapeHtml(pt)}</li>`)
        .join('');

      if (opts.cards) {
        return `
          <div class="r-entry r-project-card">
            <div class="r-project-card__head">
              <div class="r-entry__title">${title}</div>
              ${linkHtml}
            </div>
            ${tech ? `<div class="r-tech-line">${tech}</div>` : ''}
            ${bullets ? `<ul class="r-bullets">${bullets}</ul>` : ''}
          </div>
        `;
      }

      return `
        <div class="r-entry">
          <div class="r-entry__top">
            <div class="r-entry__title">
              ${title}${tech ? ` <span class="r-entry__org">· ${tech}</span>` : ''}
            </div>
            ${linkHtml ? `<div class="r-entry__date">${linkHtml}</div>` : ''}
          </div>
          ${bullets ? `<ul class="r-bullets">${bullets}</ul>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <section class="r-section">
      <h2 class="r-heading">Projects</h2>
      <div class="${opts.cards ? 'r-projects-grid' : 'r-entries'}">${html}</div>
    </section>
  `;
}

export function renderSkillsSection(data, opts = {}) {
  const skills = (data.skills || []).map((s) => String(s ?? '').trim()).filter(Boolean);
  if (!skills.length) return '';

  if (opts.tags) {
    return `
      <section class="r-section">
        <h2 class="r-heading">Skills</h2>
        <div class="r-tag-list">
          ${skills.map((s) => `<span class="r-tag">${escapeHtml(s)}</span>`).join('')}
        </div>
      </section>
    `;
  }

  return `
    <section class="r-section">
      <h2 class="r-heading">Skills</h2>
      <p class="r-text">${skills.map((s) => escapeHtml(s)).join(', ')}</p>
    </section>
  `;
}

export function renderHobbiesSection(data, opts = {}) {
  const hobbies = (data.hobbies || []).map((h) => String(h ?? '').trim()).filter(Boolean);
  if (!hobbies.length) return '';

  if (opts.tags) {
    return `
      <section class="r-section">
        <h2 class="r-heading">Hobbies</h2>
        <div class="r-tag-list">
          ${hobbies.map((h) => `<span class="r-tag r-tag--subtle">${escapeHtml(h)}</span>`).join('')}
        </div>
      </section>
    `;
  }

  return `
    <section class="r-section">
      <h2 class="r-heading">Hobbies &amp; Interests</h2>
      <p class="r-text">${hobbies.map((h) => escapeHtml(h)).join(' · ')}</p>
    </section>
  `;
}

export function renderExtrasSection(data) {
  const extras = (data.extras || []).map((x) => String(x ?? '').trim()).filter(Boolean);
  if (!extras.length) return '';
  const items = extras.map((x) => `<li>${escapeHtml(x)}</li>`).join('');
  return `
    <section class="r-section">
      <h2 class="r-heading">Certifications &amp; Extras</h2>
      <ul class="r-extras-list">${items}</ul>
    </section>
  `;
}

export function renderOrderedSections(data, defaultOrder, sectionMap) {
  const custom = Array.isArray(data?._order) ? data._order : null;
  const order = custom && custom.length ? custom : defaultOrder;
  const seen = new Set();
  const parts = [];
  for (const key of [...order, ...defaultOrder]) {
    if (seen.has(key)) continue;
    seen.add(key);
    if (sectionMap[key]) {
      const html = sectionMap[key]();
      if (html) parts.push(html);
    }
  }
  return parts.join('');
}

export function wrapSheet(templateName, bodyHtml, prefs = {}, options = {}) {
  const density = prefs.density || 'normal';
  const accent = prefs.accent || '#2447B3';
  const fontScale = Number(prefs.fontScale) || 1;
  const gapScale = Number(prefs.gapScale) || 1;
  const embedded = options.embedded ? ' resume-sheet--embedded' : '';
  const emptyMsg = !bodyHtml.trim()
    ? '<div class="r-empty-placeholder">Start filling in your details on the left to see your live A4 resume preview here.</div>'
    : '';
  return `
    <article
      class="resume-sheet resume-sheet--${templateName} resume-sheet--${density}${embedded}"
      style="--resume-accent: ${escapeHtml(accent)}; --resume-font-scale: ${fontScale}; --resume-gap-scale: ${gapScale};"
    >
      ${bodyHtml}
      ${emptyMsg}
    </article>
  `;
}
