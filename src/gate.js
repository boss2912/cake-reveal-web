export const ACCESS_KEY = 'UFAUOLCd+9m52cf038CR0sry2cDx/jKawLCQyqyxuvX3+dH3';

/**
 * Sets up the Page 1 passcode gate form, validation, and micro-interactions.
 */
export function initGate({ onUnlock }) {
  const stage = document.getElementById('gate-stage');
  const card = document.getElementById('gate-card');
  const form = document.getElementById('gate-form');
  const input = document.getElementById('passcode-input');
  const submitBtn = document.getElementById('submit-btn');
  const errorEl = document.getElementById('gate-error');
  const privacyNote = document.getElementById('gate-privacy');

  let isUnlocking = false;

  // Soft cursor-tracking highlight on the obsidian card
  card.addEventListener('pointermove', (event) => {
    const rect = card.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    card.style.setProperty('--mx', `${x.toFixed(1)}%`);
    card.style.setProperty('--my', `${y.toFixed(1)}%`);
  });

  // Clear error state as soon as the user edits the passcode
  input.addEventListener('input', () => {
    if (errorEl.classList.contains('is-visible')) {
      errorEl.textContent = '';
      errorEl.classList.remove('is-visible');
      card.classList.remove('is-error');
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isUnlocking) {
      return;
    }

    const entered = input.value.trim();

    if (entered === ACCESS_KEY) {
      isUnlocking = true;
      submitBtn.disabled = true;
      input.blur();
      window.scrollTo(0, 0);
      errorEl.textContent = '';
      errorEl.classList.remove('is-visible');
      card.classList.remove('is-error');
      card.classList.add('is-unlocking');
      onUnlock();
      return;
    }

    // Wrong passcode: calm damped shiver + quiet Thai message
    errorEl.textContent = 'รหัสไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
    errorEl.classList.add('is-visible');

    card.classList.remove('is-error');
    // Force reflow so consecutive wrong attempts re-trigger the shiver animation
    void card.offsetWidth;
    card.classList.add('is-error');
    input.focus();
  });

  return {
    hideCard() {
      stage.classList.add('is-fading-out');
      if (privacyNote) {
        privacyNote.classList.add('is-fading-out');
      }
    },
    reset() {
      isUnlocking = false;
      submitBtn.disabled = false;
      stage.classList.remove('is-fading-out');
      if (privacyNote) {
        privacyNote.classList.remove('is-fading-out');
      }
      card.classList.remove('is-unlocking', 'is-error');
      errorEl.textContent = '';
      errorEl.classList.remove('is-visible');
      input.value = '';
    },
    focus() {
      input.focus();
    },
  };
}
