import { initGate } from './gate.js';
import { createBackdrop } from './backdrop.js';
import { createCakeScene } from './cake3d.js';
import { createBirthdayMusic } from './music.js';

const pageGate = document.getElementById('page-gate');
const pageCake = document.getElementById('page-cake');
const hbdMessage = document.getElementById('hbd-message');
const hbdText = hbdMessage.querySelector('.hbd-text');
const privacyNote = document.getElementById('gate-privacy');
const overlay = document.getElementById('transition-overlay');
const themeColorMeta = document.getElementById('theme-color-meta');
const musicBtn = document.getElementById('music-btn');
const backBtn = document.getElementById('back-btn');
const infoBtn = document.getElementById('info-btn');
const decodePopover = document.getElementById('decode-popover');
const decodeClose = document.getElementById('decode-close');

const backdropCanvas = document.getElementById('backdrop-canvas');
const cakeCanvas = document.getElementById('cake-canvas');

const backdrop = createBackdrop(backdropCanvas);
const cakeScene = createCakeScene(cakeCanvas);
const music = createBirthdayMusic();

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let isTransitioning = false;

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function showScreen(target, hiddenTarget) {
  hiddenTarget.classList.remove('screen--active');
  hiddenTarget.classList.add('screen--hidden');
  hiddenTarget.setAttribute('aria-hidden', 'true');

  target.classList.remove('screen--hidden');
  target.classList.add('screen--active');
  target.removeAttribute('aria-hidden');
}

function getViewportSize() {
  if (window.visualViewport) {
    return {
      vw: window.visualViewport.width,
      vh: window.visualViewport.height,
    };
  }
  return {
    vw: window.innerWidth,
    vh: window.innerHeight,
  };
}

/**
 * Scales font-size down smoothly so the text always stays on 1 single line inside any screen width.
 */
function fitSingleLine(el, minPx, maxPx, horizontalMargin) {
  if (!el) {
    return;
  }
  const size = getViewportSize();
  const available = Math.max(size.vw - horizontalMargin * 2, 160);
  el.style.fontSize = `${maxPx}px`;

  if (el.scrollWidth > available) {
    const fitted = Math.max(
      minPx,
      Math.floor((maxPx * (available / el.scrollWidth) - 0.5) * 10) / 10
    );
    el.style.fontSize = `${fitted}px`;
  }
}

function syncViewportAndText() {
  const size = getViewportSize();
  document.documentElement.style.setProperty('--vw', `${size.vw}px`);
  document.documentElement.style.setProperty('--vh', `${size.vh}px`);

  fitSingleLine(hbdText, 11, 36, 20);
  fitSingleLine(privacyNote, 10, 13, 16);

  if (pageCake.classList.contains('screen--active')) {
    backdrop.resize();
    cakeScene.resize();
  }
}

function resetHbdMessage() {
  hbdMessage.classList.remove('is-showing', 'is-hiding');
  hbdMessage.setAttribute('aria-hidden', 'true');
}

function openDecodePopover() {
  decodePopover.classList.add('is-open');
  decodePopover.setAttribute('aria-hidden', 'false');
  infoBtn.setAttribute('aria-expanded', 'true');
}

function closeDecodePopover() {
  decodePopover.classList.remove('is-open');
  decodePopover.setAttribute('aria-hidden', 'true');
  infoBtn.setAttribute('aria-expanded', 'false');
}

function toggleDecodePopover() {
  if (decodePopover.classList.contains('is-open')) {
    closeDecodePopover();
  } else {
    openDecodePopover();
  }
}

async function playUnlockTransition() {
  if (isTransitioning) {
    return;
  }
  isTransitioning = true;

  // Unlock Web Audio synchronously inside the user's "ตกลง" gesture
  music.unlock();

  // 1. Brief unlock glow on card, then smoothly fade the card away
  await wait(reducedMotion ? 40 : 220);
  gateController.hideCard();
  await wait(reducedMotion ? 100 : 420);

  // 2. Fit HBD text for current screen, fade in, hold ~2.5s, then auto fade out
  syncViewportAndText();
  hbdMessage.setAttribute('aria-hidden', 'false');
  hbdMessage.classList.remove('is-hiding');
  hbdMessage.classList.add('is-showing');
  await wait(reducedMotion ? 2500 : 3650);

  hbdMessage.classList.remove('is-showing');
  hbdMessage.classList.add('is-hiding');
  await wait(reducedMotion ? 180 : 950);
  resetHbdMessage();

  // 3. Expand GPU-composited radial bloom across the screen
  overlay.classList.remove('is-exiting');
  overlay.classList.add('is-entering');
  await wait(reducedMotion ? 160 : 600);

  // 4. Swap screens behind full coverage, start Page 2 cake + candles + cute music
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', '#7b122b');
  }
  showScreen(pageCake, pageGate);
  backdrop.start();
  cakeScene.start();
  cakeScene.triggerEntrance();
  music.start();

  // 5. Gently dissolve bloom overlay to reveal the lit 3-tier cake
  overlay.classList.remove('is-entering');
  overlay.classList.add('is-exiting');
  await wait(reducedMotion ? 160 : 680);

  overlay.classList.remove('is-exiting');
  isTransitioning = false;
}

async function playReturnTransition() {
  if (isTransitioning) {
    return;
  }
  isTransitioning = true;

  music.stop();
  closeDecodePopover();

  overlay.classList.remove('is-exiting');
  overlay.classList.add('is-entering');
  await wait(reducedMotion ? 160 : 540);

  // Stop Page 2 animations while hidden
  backdrop.stop();
  cakeScene.stop();

  resetHbdMessage();
  gateController.reset();
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', '#050507');
  }
  showScreen(pageGate, pageCake);

  overlay.classList.remove('is-entering');
  overlay.classList.add('is-exiting');
  await wait(reducedMotion ? 160 : 540);

  overlay.classList.remove('is-exiting');
  gateController.focus();
  isTransitioning = false;
}

const gateController = initGate({
  onUnlock: playUnlockTransition,
});

musicBtn.addEventListener('click', () => {
  const muted = music.toggleMute();
  musicBtn.textContent = muted ? 'เปิดเพลง' : 'ปิดเสียง';
  musicBtn.setAttribute('aria-pressed', String(muted));
});

backBtn.addEventListener('click', playReturnTransition);

infoBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  toggleDecodePopover();
});

decodeClose.addEventListener('click', closeDecodePopover);

document.addEventListener('click', (event) => {
  if (!decodePopover.classList.contains('is-open')) {
    return;
  }
  if (!decodePopover.contains(event.target) && event.target !== infoBtn) {
    closeDecodePopover();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && decodePopover.classList.contains('is-open')) {
    closeDecodePopover();
  }
});

// Recover iOS Safari audio seamlessly if the user taps anywhere on the cake stage
pageCake.addEventListener('pointerdown', () => music.ensureResumed());
pageCake.addEventListener('touchstart', () => music.ensureResumed(), { passive: true });

function handleViewportResize() {
  syncViewportAndText();
}

syncViewportAndText();
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(syncViewportAndText);
}

window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => {
  window.setTimeout(handleViewportResize, 150);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', handleViewportResize);
}

// Pre-compile WebGL shaders silently during idle time on Page 1 to prevent transition stutter
if ('requestIdleCallback' in window) {
  window.requestIdleCallback(() => cakeScene.prewarm(), { timeout: 600 });
} else {
  window.setTimeout(() => cakeScene.prewarm(), 250);
}
