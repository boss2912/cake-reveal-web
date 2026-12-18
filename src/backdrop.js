/**
 * Creates a soft 2D ambient backdrop with faint rising 3-tier mini-cake silhouettes
 * and twinkling stars in white & blush-pink tones.
 */
export function createBackdrop(canvas) {
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let animationId = null;
  let lastTime = 0;

  // Offscreen cached sprites so the 2D loop draws without per-frame path tessellation
  const cakeSprite = buildMiniCakeSprite();
  const sparkleSpriteWhite = buildSparkleSprite('#ffffff');
  const sparkleSpriteBlush = buildSparkleSprite('#ffd9e6');
  const dotSpriteWhite = buildDotSprite('#ffffff');
  const dotSpriteBlush = buildDotSprite('#ffd9e6');

  const cakes = [];
  const stars = [];

  function buildSparkleSprite(color) {
    const sprite = document.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const sctx = sprite.getContext('2d');
    const c = 16;
    const size = 14;
    const inner = size * 0.24;

    sctx.fillStyle = color;
    sctx.beginPath();
    sctx.moveTo(c, c - size);
    sctx.quadraticCurveTo(c, c - inner, c + inner, c - inner);
    sctx.quadraticCurveTo(c + size, c, c + size, c);
    sctx.quadraticCurveTo(c + inner, c, c + inner, c + inner);
    sctx.quadraticCurveTo(c, c + size, c, c + size);
    sctx.quadraticCurveTo(c, c + inner, c - inner, c + inner);
    sctx.quadraticCurveTo(c - size, c, c - size, c);
    sctx.quadraticCurveTo(c - inner, c, c - inner, c - inner);
    sctx.quadraticCurveTo(c, c - inner, c, c - size);
    sctx.closePath();
    sctx.fill();
    return sprite;
  }

  function buildDotSprite(color) {
    const sprite = document.createElement('canvas');
    sprite.width = 16;
    sprite.height = 16;
    const sctx = sprite.getContext('2d');
    const grad = sctx.createRadialGradient(8, 8, 1, 8, 8, 7.5);
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 16, 16);
    return sprite;
  }

  function buildMiniCakeSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = 148;
    sprite.height = 168;
    const sctx = sprite.getContext('2d');

    sctx.save();
    // Use shadowBlur instead of ctx.filter for full iOS Safari compatibility
    sctx.shadowColor = 'rgba(255, 244, 248, 0.92)';
    sctx.shadowBlur = 11;
    sctx.fillStyle = 'rgba(255, 244, 248, 0.72)';

    const cx = 74;
    const oy = 10;

    // Tiny candle & soft oval flame on top
    roundRectPath(sctx, cx - 2.5, oy + 22, 5, 14, 2.5);
    sctx.fill();
    sctx.beginPath();
    sctx.ellipse(cx, oy + 15, 4, 6.5, 0, 0, Math.PI * 2);
    sctx.fill();

    // Chunkier cake tier proportions
    roundRectPath(sctx, cx - 20, oy + 38, 40, 20, 5);
    sctx.fill();

    roundRectPath(sctx, cx - 31, oy + 61, 62, 24, 6);
    sctx.fill();

    roundRectPath(sctx, cx - 42, oy + 88, 84, 27, 7);
    sctx.fill();

    // Flat cake plate + subtle stand stem
    roundRectPath(sctx, cx - 49, oy + 117, 98, 6, 3);
    sctx.fill();
    roundRectPath(sctx, cx - 10, oy + 123, 20, 9, 3);
    sctx.fill();
    roundRectPath(sctx, cx - 22, oy + 131, 44, 5, 2.5);
    sctx.fill();

    sctx.restore();
    return sprite;
  }

  function roundRectPath(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }

  function spawnCake(randomY = false) {
    const size = 28 + Math.random() * 40;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + size + Math.random() * 90,
      size,
      vy: (18 + Math.random() * 24) * (reducedMotion ? 0.25 : 1),
      swayAmp: 8 + Math.random() * 14,
      swaySpeed: 0.4 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      tilt: (Math.random() - 0.5) * 0.22,
      baseAlpha: 0.08 + Math.random() * 0.1,
    };
  }

  function spawnStar() {
    const isSparkle = Math.random() < 0.34;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: isSparkle ? 3.5 + Math.random() * 4.5 : 1.0 + Math.random() * 1.9,
      isSparkle,
      color: Math.random() < 0.65 ? '#ffffff' : '#ffd9e6',
      twinkleSpeed: 1.0 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      baseAlpha: isSparkle ? 0.42 + Math.random() * 0.45 : 0.32 + Math.random() * 0.5,
      vy: (3 + Math.random() * 6) * (reducedMotion ? 0.15 : 1),
    };
  }

  function populateParticles() {
    cakes.length = 0;
    stars.length = 0;

    const cakeCount = width < 600 ? 15 : 24;
    const starCount = width < 600 ? 48 : 76;

    for (let i = 0; i < cakeCount; i += 1) {
      cakes.push(spawnCake(true));
    }
    for (let i = 0; i < starCount; i += 1) {
      stars.push(spawnStar());
    }
  }

  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (cakes.length === 0 || stars.length === 0) {
      populateParticles();
    }
  }

  function tick(now) {
    if (!lastTime) {
      lastTime = now;
    }
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const elapsed = now * 0.001;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw twinkling stars using cached sprites (zero ctx.save/restore per star)
    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      star.y -= star.vy * delta;
      if (star.y < -12) {
        star.y = height + 12;
        star.x = Math.random() * width;
      }

      const twinkle = 0.52 + 0.48 * Math.sin(elapsed * star.twinkleSpeed + star.phase);
      ctx.globalAlpha = star.baseAlpha * twinkle;

      const isWhite = star.color === '#ffffff';
      if (star.isSparkle) {
        const sprite = isWhite ? sparkleSpriteWhite : sparkleSpriteBlush;
        const size = star.radius * 2.1 * (0.82 + 0.25 * twinkle);
        ctx.drawImage(sprite, star.x - size * 0.5, star.y - size * 0.5, size, size);
      } else {
        const sprite = isWhite ? dotSpriteWhite : dotSpriteBlush;
        const size = star.radius * 2.6;
        ctx.drawImage(sprite, star.x - size * 0.5, star.y - size * 0.5, size, size);
      }
    }

    // 2. Draw faint mini-cakes rising gently from bottom to top
    for (let i = 0; i < cakes.length; i += 1) {
      const item = cakes[i];
      item.y -= item.vy * delta;

      if (item.y < -item.size * 1.6) {
        Object.assign(item, spawnCake(false));
      }

      const drawX = item.x + Math.sin(elapsed * item.swaySpeed + item.phase) * item.swayAmp;

      // Softly fade near top & bottom edges and slightly behind the center 3D hero
      const edgeFade = Math.min(
        Math.max(item.y / (height * 0.16), 0),
        Math.max((height - item.y) / (height * 0.14), 0),
        1
      );
      const dxCenter = (drawX - width * 0.5) / (width * 0.28);
      const centerSoften = 0.65 + 0.35 * Math.min(Math.abs(dxCenter), 1);

      const drawW = item.size;
      const drawH = item.size * (cakeSprite.height / cakeSprite.width);

      ctx.save();
      ctx.globalAlpha = item.baseAlpha * edgeFade * centerSoften;
      ctx.translate(drawX, item.y);
      ctx.rotate(item.tilt + Math.sin(elapsed * 0.5 + item.phase) * 0.04);
      ctx.drawImage(cakeSprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    animationId = requestAnimationFrame(tick);
  }

  return {
    start() {
      resize();
      if (!animationId) {
        lastTime = 0;
        animationId = requestAnimationFrame(tick);
      }
    },
    stop() {
      if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
    },
    resize,
  };
}
