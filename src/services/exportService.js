import html2canvas from 'html2canvas';
import { renderResume } from '../templates/renderTemplate.js';
import {
  displayUrl,
  escapeHtml,
  formatDateRange,
  safeUrl,
  sanitizeFilename,
} from '../utils/escape.js';

/**
 * Exports the active resume as a crisp high-DPI A4 JPG image using html2canvas.
 */
export async function exportResumeAsJpg(data, prefs = {}) {
  const wrapper = document.createElement('div');
  wrapper.style.cssText =
    'position:fixed;left:-10000px;top:0;width:794px;background:#ffffff;z-index:-1;';
  wrapper.innerHTML = renderResume(data, prefs);
  document.body.appendChild(wrapper);

  // Ensure fonts settle before capture
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const sheet = wrapper.querySelector('.resume-sheet') || wrapper;
  const targetHeight = Math.max(sheet.scrollHeight, 1123);

  try {
    const canvas = await html2canvas(sheet, {
      scale: 2, // 1588px crisp A4 resolution
      width: 794,
      height: targetHeight,
      windowWidth: 794,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    });

    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const filename = `${sanitizeFilename(data.personal?.name, 'Resume')}_Resume.jpg`;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return filename;
  } finally {
    document.body.removeChild(wrapper);
  }
}

/**
 * Builds clean Microsoft Word (.doc) compatible HTML with Word A4 page geometry
 * matching all 3 distinct template layouts (Classic serif, Modern 2-column table sidebar,
 * Fresher top accent banner + structured sections). Opens natively in Word, LibreOffice & Google Docs.
 */
export function buildWordDocumentHtml(data, prefs = {}) {
  const p = data.personal || {};
  const accent = prefs.accent || '#2447B3';
  const template = data.template || 'modern';
  const name = escapeHtml(p.name?.trim() || 'Your Name');
  const contactParts = [p.city, p.email, p.phone]
    .map((v) => String(v ?? '').trim())
    .filter(Boolean)
    .map((v) => escapeHtml(v));
  const links = (p.links || [])
    .map((l) => {
      const href = safeUrl(l.url);
      const label = (l.label || '').trim() || displayUrl(l.url);
      if (!label) return '';
      return href
        ? `<a href="${escapeHtml(href)}" style="color:${escapeHtml(template === 'fresher' ? '#FFFFFF' : accent)};text-decoration:none;">${escapeHtml(label)}</a>`
        : escapeHtml(label);
    })
    .filter(Boolean);

  const fontFamily =
    template === 'classic'
      ? "Georgia, 'Times New Roman', serif"
      : "Calibri, Arial, 'Segoe UI', sans-serif";

  const heading = (title) => {
    if (template === 'classic') {
      return `<h2 style="font-size:10.5pt;letter-spacing:1px;text-transform:uppercase;color:#1B2430;border-bottom:1pt solid #9AA4B4;padding-bottom:2pt;margin:12pt 0 5pt;font-weight:bold;">${title}</h2>`;
    }
    if (template === 'fresher') {
      return `<h2 style="font-size:10.5pt;letter-spacing:0.8px;text-transform:uppercase;color:${escapeHtml(accent)};border-bottom:1.5pt solid ${escapeHtml(accent)};padding-bottom:2pt;margin:11pt 0 5pt;font-weight:bold;">${title}</h2>`;
    }
    return `<h2 style="font-size:9.8pt;letter-spacing:0.8px;text-transform:uppercase;color:${escapeHtml(accent)};margin:10pt 0 4pt;font-weight:bold;">${title}</h2>`;
  };

  const renderSummary = () =>
    data.summary?.trim()
      ? `${heading('Summary')}<p style="margin:0 0 4pt;font-size:10pt;line-height:1.4;color:#1B2430;">${escapeHtml(data.summary.trim())}</p>`
      : '';

  const renderExperience = () => {
    const items = (data.experience || []).filter(
      (e) => e.company?.trim() || e.role?.trim() || (e.points || []).some((pt) => pt.trim())
    );
    if (!items.length) return '';
    return (
      heading('Experience') +
      items
        .map((e) => {
          const title = [e.role?.trim(), e.company?.trim()].filter(Boolean).map(escapeHtml).join(' · ');
          const dates = escapeHtml(formatDateRange(e.start, e.end));
          const bullets = (e.points || [])
            .map((pt) => pt.trim())
            .filter(Boolean)
            .map((pt) => `<li style="margin:1.5pt 0;font-size:9.8pt;line-height:1.36;">${escapeHtml(pt)}</li>`)
            .join('');
          return `
            <table style="width:100%;border-collapse:collapse;margin-top:5pt;">
              <tr>
                <td style="font-weight:bold;font-size:10pt;color:#1B2430;padding:0;">${title}</td>
                <td style="text-align:right;font-size:9.2pt;color:#565F6D;padding:0;${template === 'classic' ? 'font-style:italic;' : ''}">${dates}</td>
              </tr>
            </table>
            ${bullets ? `<ul style="margin:2pt 0 5pt 16pt;padding:0;">${bullets}</ul>` : ''}
          `;
        })
        .join('')
    );
  };

  const renderEducation = (compact = false) => {
    const items = (data.education || []).filter((e) => e.school?.trim() || e.degree?.trim());
    if (!items.length) return '';
    return (
      heading('Education') +
      items
        .map((e) => {
          const deg = escapeHtml(e.degree?.trim() || '');
          const sch = escapeHtml(e.school?.trim() || '');
          const dates = escapeHtml(formatDateRange(e.start, e.end));
          const score = escapeHtml(e.score?.trim() || '');
          if (compact) {
            return `
              <div style="margin:0 0 6pt;">
                <div style="font-weight:bold;font-size:9.3pt;color:#1B2430;">${deg || sch}</div>
                ${deg && sch ? `<div style="font-size:8.9pt;color:#4F5866;">${sch}</div>` : ''}
                ${dates || score ? `<div style="font-size:8.6pt;color:#565F6D;">${[dates, score].filter(Boolean).join(' · ')}</div>` : ''}
              </div>
            `;
          }
          return `
            <table style="width:100%;border-collapse:collapse;margin-top:4pt;">
              <tr>
                <td style="font-weight:bold;font-size:10pt;color:#1B2430;padding:0;">${[deg, sch].filter(Boolean).join(' · ')}</td>
                <td style="text-align:right;font-size:9.2pt;color:#565F6D;padding:0;${template === 'classic' ? 'font-style:italic;' : ''}">${dates}</td>
              </tr>
            </table>
            ${score ? `<p style="margin:1pt 0 4pt;font-size:9.2pt;color:#565F6D;">${score}</p>` : ''}
          `;
        })
        .join('')
    );
  };

  const renderProjects = () => {
    const items = (data.projects || []).filter((pr) => pr.title?.trim());
    if (!items.length) return '';
    return (
      heading('Projects') +
      items
        .map((pr) => {
          const tech = pr.tech?.trim() ? ` <span style="font-weight:normal;color:#4F5866;">· ${escapeHtml(pr.tech.trim())}</span>` : '';
          const href = safeUrl(pr.link);
          const linkHtml = href
            ? `<a href="${escapeHtml(href)}" style="color:${escapeHtml(accent)};font-size:9pt;text-decoration:none;">${escapeHtml(displayUrl(pr.link))}</a>`
            : '';
          const bullets = (pr.points || [])
            .map((pt) => pt.trim())
            .filter(Boolean)
            .map((pt) => `<li style="margin:1.5pt 0;font-size:9.6pt;line-height:1.35;">${escapeHtml(pt)}</li>`)
            .join('');
          return `
            <table style="width:100%;border-collapse:collapse;margin-top:5pt;">
              <tr>
                <td style="font-weight:bold;font-size:10pt;color:#1B2430;padding:0;">${escapeHtml(pr.title.trim())}${tech}</td>
                <td style="text-align:right;padding:0;">${linkHtml}</td>
              </tr>
            </table>
            ${bullets ? `<ul style="margin:2pt 0 5pt 16pt;padding:0;">${bullets}</ul>` : ''}
          `;
        })
        .join('')
    );
  };

  const renderSkills = (inline = true) => {
    const skills = (data.skills || []).map((s) => s.trim()).filter(Boolean);
    if (!skills.length) return '';
    return `${heading('Skills')}<p style="margin:0 0 4pt;font-size:${inline ? '9.8pt' : '9.2pt'};line-height:1.4;color:#1B2430;">${skills.map(escapeHtml).join(inline ? ', ' : ' · ')}</p>`;
  };

  const renderHobbies = () => {
    const hobbies = (data.hobbies || []).map((h) => h.trim()).filter(Boolean);
    if (!hobbies.length) return '';
    return `${heading('Hobbies & Interests')}<p style="margin:0 0 4pt;font-size:9.5pt;line-height:1.4;color:#1B2430;">${hobbies.map(escapeHtml).join(' · ')}</p>`;
  };

  const renderExtras = () => {
    const extras = (data.extras || []).map((x) => x.trim()).filter(Boolean);
    if (!extras.length) return '';
    return `${heading('Certifications & Extras')}<ul style="margin:2pt 0 4pt 16pt;padding:0;">${extras
      .map((x) => `<li style="margin:1.5pt 0;font-size:9.6pt;line-height:1.35;">${escapeHtml(x)}</li>`)
      .join('')}</ul>`;
  };

  let bodyInner = '';
  if (template === 'modern') {
    const roleHint = data.experience?.[0]?.role?.trim() || '';
    bodyInner = `
      <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
        <tr>
          <td style="width:30%;vertical-align:top;background:#F3F5FA;border-top:4pt solid ${escapeHtml(accent)};border-right:1pt solid #DCE2ED;padding:14pt 12pt;">
            ${heading('Contact')}
            <div style="font-size:9pt;line-height:1.45;color:#3A4454;">
              ${contactParts.map((c) => `<div>${c}</div>`).join('')}
              ${links.map((l) => `<div>${l}</div>`).join('')}
            </div>
            ${renderEducation(true)}
            ${renderSkills(false)}
            ${renderHobbies()}
          </td>
          <td style="width:70%;vertical-align:top;padding:14pt 16pt 14pt 16pt;">
            <div style="border-bottom:2pt solid ${escapeHtml(accent)};padding-bottom:6pt;margin-bottom:8pt;">
              <h1 style="margin:0;font-size:21pt;color:#1B2430;font-weight:bold;">${name}</h1>
              ${roleHint ? `<div style="font-size:10.5pt;font-weight:bold;color:${escapeHtml(accent)};margin-top:2pt;">${escapeHtml(roleHint)}</div>` : ''}
            </div>
            ${renderSummary()}
            ${renderExperience()}
            ${renderProjects()}
            ${renderExtras()}
          </td>
        </tr>
      </table>
    `;
  } else if (template === 'fresher') {
    bodyInner = `
      <div style="background:${escapeHtml(accent)};color:#FFFFFF;padding:16pt 20pt;">
        <h1 style="margin:0;font-size:22pt;color:#FFFFFF;font-weight:bold;">${name}</h1>
        ${contactParts.length ? `<p style="margin:4pt 0 0;font-size:9.6pt;color:#FFFFFF;">${contactParts.join('  |  ')}</p>` : ''}
        ${links.length ? `<p style="margin:3pt 0 0;font-size:9.2pt;color:#FFFFFF;">${links.join('  ·  ')}</p>` : ''}
      </div>
      <div style="padding:12pt 18pt;">
        ${renderSummary()}
        ${renderEducation(false)}
        ${renderProjects()}
        ${renderExperience()}
        ${renderExtras()}
        <table style="width:100%;border-collapse:collapse;margin-top:6pt;border-top:1pt solid #D8E0ED;">
          <tr>
            <td style="width:60%;vertical-align:top;padding:6pt 10pt 0 0;">${renderSkills(true)}</td>
            <td style="width:40%;vertical-align:top;padding:6pt 0 0 10pt;">${renderHobbies()}</td>
          </tr>
        </table>
      </div>
    `;
  } else {
    bodyInner = `
      <div style="padding:16pt 20pt;">
        <div style="text-align:center;border-bottom:2.5pt double #1B2430;padding-bottom:8pt;margin-bottom:10pt;">
          <h1 style="margin:0;font-size:22pt;color:#1B2430;font-weight:bold;">${name}</h1>
          ${contactParts.length ? `<p style="margin:3pt 0 0;font-size:9.6pt;color:#4F5866;">${contactParts.join(' · ')}</p>` : ''}
          ${links.length ? `<p style="margin:2pt 0 0;font-size:9.3pt;color:#364050;">${links.join(' · ')}</p>` : ''}
        </div>
        ${renderSummary()}
        ${renderExperience()}
        ${renderEducation(false)}
        ${renderProjects()}
        ${renderSkills(true)}
        ${renderExtras()}
        ${renderHobbies()}
      </div>
    `;
  }

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${name} Resume</title>
  <style>
    @page WordSection1 {
      size: 21cm 29.7cm;
      margin: ${template === 'classic' ? '1.1cm' : '0.4cm'};
      mso-header-margin: 0;
      mso-footer-margin: 0;
    }
    div.WordSection1 { page: WordSection1; }
    body {
      margin: 0;
      padding: 0;
      font-family: ${fontFamily};
      color: #1B2430;
      background: #FFFFFF;
    }
  </style>
</head>
<body>
  <div class="WordSection1">${bodyInner}</div>
</body>
</html>`;
}

export function exportResumeAsWord(data, prefs = {}) {
  const html = buildWordDocumentHtml(data, prefs);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const filename = `${sanitizeFilename(data.personal?.name, 'Resume')}_Resume.doc`;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

