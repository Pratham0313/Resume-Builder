import { renderClassic } from './classic.js';
import { renderFresher } from './fresher.js';

export function renderResume(data, prefs = {}, options = {}) {
  const template = options.forceTemplate || data?.template || 'classic';
  if (template === 'fresher') return renderFresher(data, prefs, options);
  return renderClassic(data, prefs, options);
}
