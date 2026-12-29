import { STEPS, store } from '../store/resumeStore.js';
import { icon } from '../utils/icons.js';

export function renderStepper(activeStep, data) {
  const completedCount = STEPS.filter((s) => store.getStepStatus(s.id, data) === 'done').length;
  const pct = Math.round((completedCount / STEPS.length) * 100);

  return `
    <nav class="stepper" aria-label="Resume sections">
      ${STEPS.map((step) => {
        const isCurrent = step.id === activeStep;
        const status = store.getStepStatus(step.id, data);
        const dot =
          status === 'warn'
            ? '<span class="stepper__dot stepper__dot--warn" title="Needs attention"></span>'
            : status === 'done'
            ? '<span class="stepper__dot stepper__dot--done" title="Completed"></span>'
            : '';

        return `
          <button
            type="button"
            class="stepper__btn"
            data-action="goto-step"
            data-step="${step.id}"
            ${isCurrent ? 'aria-current="step"' : ''}
          >
            <span class="stepper__left">
              ${icon(step.icon)}
              <span>${step.label}</span>
            </span>
            ${dot}
          </button>
        `;
      }).join('')}
      <div class="stepper__meta">
        <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-muted);">
          <span>Progress</span>
          <strong class="tabular-nums" style="color:var(--ink);">${completedCount}/${STEPS.length}</strong>
        </div>
        <div class="progress-bar" aria-hidden="true">
          <div class="progress-bar__fill" style="width:${pct}%;"></div>
        </div>
      </div>
    </nav>
  `;
}

