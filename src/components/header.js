import { icon } from '../utils/icons.js';

export function renderAppHeader(activeRoute) {
  const nav = [
    { id: 'home', label: 'Home', href: '#home' },
    { id: 'templates', label: 'Templates', href: '#templates' },
    { id: 'editor', label: 'Editor', href: '#editor' },
    { id: 'download', label: 'Download', href: '#download' },
  ];

  return `
    <header class="app-header">
      <div class="app-header__inner">
        <a href="#home" class="brand" aria-label="DraftPaper Home">
          ${icon('description')}
          <span>DraftPaper</span>
        </a>
        <nav class="header-nav" aria-label="Primary">
          ${nav
            .map(
              (item) => `
            <a
              href="${item.href}"
              class="nav-link"
              ${activeRoute === item.id ? 'aria-current="page"' : ''}
            >${item.label}</a>
          `
            )
            .join('')}
        </nav>
      </div>
    </header>
  `;
}

export function renderSaveBadge(status) {
  if (status.state === 'saving') {
    return `<div id="save-badge" role="status" aria-live="polite" class="save-badge save-badge--saving">${icon('spark')}<span>Saving…</span></div>`;
  }
  if (status.state === 'error') {
    return `<div id="save-badge" role="alert" class="save-badge save-badge--error">${icon('alert')}<span>Not saved</span></div>`;
  }
  return `<div id="save-badge" role="status" aria-live="polite" class="save-badge">${icon('check')}<span>Saved</span></div>`;
}

