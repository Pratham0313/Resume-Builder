import { escapeHtml, isValidEmail } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function renderPersonalForm(data) {
  const p = data.personal || {};
  const emailBad = p.email.trim().length > 0 && !isValidEmail(p.email);
  const missingContact = !p.email.trim() && !p.phone.trim();
  const missingName = !p.name.trim();

  const linksHtml = (p.links || [])
    .map(
      (link, idx) => `
      <div class="link-row">
        <input
          type="text"
          class="field__input link-row__label"
          data-link-index="${idx}"
          data-link-field="label"
          value="${escapeHtml(link.label)}"
          placeholder="Label (e.g. LinkedIn)"
          aria-label="Link ${idx + 1} label"
        />
        <input
          type="url"
          class="field__input"
          data-link-index="${idx}"
          data-link-field="url"
          value="${escapeHtml(link.url)}"
          placeholder="https://linkedin.com/in/yourname"
          aria-label="Link ${idx + 1} URL"
        />
        <button
          type="button"
          class="icon-btn icon-btn--danger"
          data-action="remove-link"
          data-index="${idx}"
          aria-label="Remove link ${idx + 1}"
          title="Remove link"
        >${icon('trash')}</button>
      </div>
    `
    )
    .join('');

  return `
    <div class="form-header">
      <div>
        <h1>Personal details</h1>
        <p>How employers can reach you. Name and email or phone are required.</p>
      </div>
      <span class="pill pill--subtle">Step 1 of 8</span>
    </div>

    <div class="form-stack">
      <label class="field">
        <span class="field__label">
          <span>Full name</span>
          <span class="field__req">Required</span>
        </span>
        <input
          id="input-name"
          type="text"
          class="field__input ${missingName ? 'field__input--warn' : ''}"
          data-bind="personal.name"
          value="${escapeHtml(p.name)}"
          placeholder="Your full name"
          autocomplete="name"
        />
        ${
          missingName
            ? `<span class="field__error">${icon('error')}<span>Enter your full name to prepare a PDF.</span></span>`
            : `<span class="field__hint">Shown at the top of your resume.</span>`
        }
      </label>

      <div class="form-grid-2">
        <label class="field">
          <span class="field__label">
            <span>Email</span>
            <span class="field__opt">${missingContact ? 'Email or phone req.' : ''}</span>
          </span>
          <input
            id="input-email"
            type="email"
            inputmode="email"
            class="field__input ${emailBad ? 'field__input--warn' : ''}"
            data-bind="personal.email"
            value="${escapeHtml(p.email)}"
            placeholder="name@example.com"
            autocomplete="email"
          />
          <span id="email-error" class="field__error" ${emailBad ? '' : 'hidden'}>
            ${icon('error')}<span>Enter a valid email like name@example.com</span>
          </span>
        </label>

        <label class="field">
          <span class="field__label">
            <span>Phone</span>
            <span class="field__opt">${missingContact ? 'Email or phone req.' : 'Optional'}</span>
          </span>
          <input
            id="input-phone"
            type="tel"
            inputmode="tel"
            class="field__input"
            data-bind="personal.phone"
            value="${escapeHtml(p.phone)}"
            placeholder="(206) 555-0194"
            autocomplete="tel"
          />
        </label>
      </div>

      ${
        missingContact
          ? `<div class="banner banner--caution"><div class="banner__body">${icon('alert')}<span>Add at least an <strong>email address</strong> or a <strong>phone number</strong> so recruiters can reach you.</span></div></div>`
          : ''
      }

      <label class="field">
        <span class="field__label">
          <span>City and state / country</span>
          <span class="field__opt">Recommended</span>
        </span>
        <input
          id="input-city"
          type="text"
          class="field__input"
          data-bind="personal.city"
          value="${escapeHtml(p.city)}"
          placeholder="Seattle, WA"
          autocomplete="address-level2"
        />
        <span class="field__hint">No full street address needed for privacy.</span>
      </label>

      <div class="field">
        <div class="field__label">
          <span>Links</span>
          <span class="field__opt">LinkedIn, GitHub, Portfolio</span>
        </div>
        <div class="entry-list" style="gap:8px;">
          ${linksHtml || '<p class="field__hint">No links added yet.</p>'}
        </div>
        <div style="margin-top:6px;">
          <button type="button" class="btn btn--soft btn--sm" data-action="add-link">
            ${icon('plus')}<span>Add link</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

