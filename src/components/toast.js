import { escapeHtml } from '../utils/escape.js';
import { icon } from '../utils/icons.js';

export function showToast(message, variant = 'default', durationMs = 2800) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const toast = document.createElement('div');
  toast.className = `toast ${variant === 'ok' ? 'toast--ok' : variant === 'warn' ? 'toast--warn' : ''}`;
  const ic = variant === 'ok' ? 'checkCircle' : variant === 'warn' ? 'alert' : 'check';
  toast.innerHTML = `${icon(ic)}<span>${escapeHtml(message)}</span>`;
  root.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 180ms ease';
    setTimeout(() => toast.remove(), 200);
  }, durationMs);
}

