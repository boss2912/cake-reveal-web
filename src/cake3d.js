import * as THREE from 'three';

/**
 * Builds and animates a photorealistic 3-tier Red/Pink/White patisserie cake
 * with custom studio softbox reflections, contact AO creases, shell piping,
 * layered sugar roses, macarons, gold-leaf flecks, and subsurface-lit candles.
 */
export function createCakeScene(canvas) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isIOSOrTouch =
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    window.matchMedia('(pointer: coarse)').matches;

  function supportsWebGL2() {
    try {
      const probe = document.createElement('canvas');
      return !!(window.WebGL2RenderingContext && probe.getContext('webgl2'));
    } catch (_err) {
      return false;
    }
  }

  const rendererOpts = {
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  };

  let renderer = null;
  let isWebGL2 = supportsWebGL2();
  try {
    renderer = isWebGL2
      ? new THREE.WebGLRenderer(rendererOpts)
      : new THREE.WebGL1Renderer(rendererOpts);
  } catch (_err) {
    try {
      isWebGL2 = false;
      renderer = new THREE.WebGL1Renderer(rendererOpts);
    } catch (_err2) {
      return {
        prewarm() {},
        start() {},
        stop() {},
        triggerEntrance() {},
        resize() {},
      };
    }
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  // =========================================================
  // Custom Studio Softbox HDRI Environment (Baked via PMREM)
  // =========================================================
  function buildSoftboxEnvironment() {
    const envScene = new THREE.Scene();
    // Warm rosy-crimson studio surround so glossy drips & porcelain reflect rich patisserie tones
    envScene.background = new THREE.Color(0xb83b5e);

    const addPanel = (color, intensity, w, h, pos, lookAtPos) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.copy(pos);
      mesh.lookAt(lookAtPos);
      envScene.add(mesh);
    };

    const origin = new THREE.Vector3(0, 1.5, 0);
    // Warm cream overhead softbox
    addPanel(0xfff4ea, 2.2, 9, 9, new THREE.Vector3(0, 9, 1), origin);
    // Main right-front key strip
    addPanel(0xfff8f5, 2.4, 7, 8, new THREE.Vector3(7, 4, 6), origin);
    // Soft blush-rose fill reflector on left & front
    addPanel(0xffd7e5, 1.65, 8, 7, new THREE.Vector3(-8, 2.5, 4), origin);
    // Front low bounce card so vertical drips stay bright and luscious
    addPanel(0xffe6ef, 1.25, 10, 5, new THREE.Vector3(0, 1.5, 8.5), origin);
    // Crisp back rim highlight strip
    addPanel(0xffffff, 2.0, 8, 4, new THREE.Vector3(-1, 5.5, -7.5), origin);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const tex = pmrem.fromScene(envScene, 0.045).texture;
    pmrem.dispose();
    return tex;
  }

  scene.environment = buildSoftboxEnvironment();
  scene.environmentIntensity = 0.72;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const cameraTarget = new THREE.Vector3(0, 1.72, 0);

  // =========================================================
  // Procedural High-Res Patisserie Textures
  // =========================================================
  function createButtercreamTextures(baseHex, grainStrength = 10) {
    const size = 512;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const cctx = colorCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rctx = roughCanvas.getContext('2d');

    cctx.fillStyle = baseHex;
    cctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    rctx.fillStyle = '#888888';
    rctx.fillRect(0, 0, size, size);

    // Fine turntable spatula horizontal combing bands
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.11) * 5 + Math.sin(y * 0.37) * 3 + (Math.random() - 0.5) * 7;
      const bVal = Math.max(0, Math.min(255, Math.round(128 + wave)));
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(0, y, size, 2);

      const rVal = Math.max(60, Math.min(210, Math.round(126 - wave * 1.4)));
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rctx.fillRect(0, y, size, 2);

      const cAlpha = Math.abs(wave) * 0.0022;
      cctx.fillStyle = wave > 0 ? `rgba(255,255,255,${cAlpha})` : `rgba(120,40,60,${cAlpha})`;
      cctx.fillRect(0, y, size, 2);
    }

    // Buttercream micro-pores & subtle air dimples
    for (let i = 0; i < 4800; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const delta = (Math.random() - 0.5) * grainStrength * 2;
      const v = Math.max(0, Math.min(255, Math.round(128 + delta)));
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x, y, 2, 1.5);
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.repeat.set(3, 1);

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;
    bumpMap.repeat.set(3, 1);

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
    roughnessMap.repeat.set(3, 1);

    return { map, bumpMap, roughnessMap };
  }

  function createVelvetTextures() {
    const size = 512;
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 16000; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = Math.round(88 + Math.random() * 80);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x, y, 1.6, 1.6);
    }

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(4, 2);
    return bumpMap;
  }

  function createStrawberryTextures() {
    const w = 256;
    const h = 256;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = w;
    colorCanvas.height = h;
    const cctx = colorCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bctx = bumpCanvas.getContext('2d');

    const grad = cctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ec5566');
    grad.addColorStop(0.24, '#cb1834');
    grad.addColorStop(0.82, '#990c22');
    grad.addColorStop(1, '#790819');
    cctx.fillStyle = grad;
    cctx.fillRect(0, 0, w, h);

    bctx.fillStyle = '#8c8c8c';
    bctx.fillRect(0, 0, w, h);

    const rows = 10;
    const cols = 14;
    for (let r = 1; r < rows; r += 1) {
      const v = r / rows;
      const y = v * h;
      const offset = (r % 2) * (w / cols / 2);
      for (let c = 0; c < cols; c += 1) {
        const x = (c * (w / cols) + offset) % w;

        bctx.fillStyle = '#4e4e4e';
        bctx.beginPath();
        bctx.ellipse(x, y, 4.2, 5.4, 0, 0, Math.PI * 2);
        bctx.fill();

        cctx.fillStyle = '#f3d19b';
        cctx.beginPath();
        cctx.ellipse(x, y, 2.0, 2.8, 0, 0, Math.PI * 2);
        cctx.fill();
      }
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;

    return { map, bumpMap };
  }

  function createPetalGradientTexture(innerHex, outerHex) {
    const canvasEl = document.createElement('canvas');
    canvasEl.width = 128;
    canvasEl.height = 128;
    const ctx = canvasEl.getContext('2d');
    const grad = ctx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.55, outerHex);
    grad.addColorStop(1, '#fff6f9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvasEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createCandleStripeTexture(stripeHex) {
    const size = 128;
    const canvasEl = document.createElement('canvas');
    canvasEl.width = size;
    canvasEl.height = size;
    const ctx = canvasEl.getContext('2d');

    ctx.fillStyle = '#fff8ef';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = stripeHex;
    ctx.lineWidth = 10;
    for (let offset = -size; offset < size * 2; offset += 42) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + size, size);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvasEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    return tex;
  }

  function createWaxSubsurfaceGlowMap() {
    const canvasEl = document.createElement('canvas');
    canvasEl.width = 64;
    canvasEl.height = 128;
    const ctx = canvasEl.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    // Bright translucent warm amber at top 32% of candle shaft, fading smoothly to black
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(0.16, '#ffb25c');
    grad.addColorStop(0.36, '#441806');
    grad.addColorStop(0.55, '#000000');
    grad.addColorStop(1.0, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
    const tex = new THREE.CanvasTexture(canvasEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createGlowSpriteTexture() {
    const size = 128;
    const canvasEl = document.createElement('canvas');
    canvasEl.width = size;
    canvasEl.height = size;
    const ctx = canvasEl.getContext('2d');

    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
    grad.addColorStop(0.24, 'rgba(255, 198, 108, 0.72)');
    grad.addColorStop(0.55, 'rgba(255, 120, 48, 0.24)');
    grad.addColorStop(1, 'rgba(255, 90, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvasEl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createContactAOTexture() {
    const size = 256;
    const canvasEl = document.createElement('canvas');
    canvasEl.width = size;
    canvasEl.height = size;
    const ctx = canvasEl.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 40, 128, 128, 126);
    grad.addColorStop(0, 'rgba(65, 8, 22, 0.36)');
    grad.addColorStop(0.75, 'rgba(65, 8, 22, 0.22)');
    grad.addColorStop(1, 'rgba(65, 8, 22, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvasEl);
  }

  // =========================================================
  // Chiaroscuro Studio Lighting + Warm Candlelight
  // =========================================================
  const hemiLight = new THREE.HemisphereLight(0xfff5f8, 0x611024, 0.5);
  scene.add(hemiLight);

  const shadowSize = !isWebGL2 ? 512 : isIOSOrTouch ? 1024 : 2048;
  const keyLight = new THREE.DirectionalLight(0xfff4ea, 1.48);
  keyLight.position.set(5.5, 8.2, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -3;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.radius = isIOSOrTouch ? 3 : 4;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffcde0, 0.54);
  fillLight.position.set(-6.0, 3.6, 4.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 1.18);
  rimLight.position.set(-1.5, 6.0, -6.5);
  scene.add(rimLight);

  // Dynamic warm candlelight casting warm orange glow on top tiers once lit
  const candleLight = new THREE.PointLight(0xffb45c, 0, 8.5, 1.7);
  candleLight.position.set(0, 4.35, 0);
  scene.add(candleLight);

  const candleBounceLight = new THREE.PointLight(0xff9b48, 0, 6.0, 1.8);
  candleBounceLight.position.set(0, 3.1, 0.9);
  scene.add(candleBounceLight);

  // =========================================================
  // Physically Based Patisserie Materials
  // =========================================================
  const whiteTex = createButtercreamTextures('#fff7f9', 10);
  const blushTex = createButtercreamTextures('#f7b2c4', 9);
  const velvetBump = createVelvetTextures();
  const berryTex = createStrawberryTextures();
  const glowSpriteTex = createGlowSpriteTexture();
  const waxGlowMap = createWaxSubsurfaceGlowMap();
  const contactAOTex = createContactAOTexture();

  const materials = {
    porcelain: new THREE.MeshPhysicalMaterial({
      color: 0xfffafb,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.96,
      clearcoatRoughness: 0.06,
    }),
    champagneGold: new THREE.MeshStandardMaterial({
      color: 0xe6c896,
      metalness: 0.88,
      roughness: 0.2,
    }),
    goldLeaf: new THREE.MeshStandardMaterial({
      color: 0xf0cf85,
      metalness: 0.94,
      roughness: 0.16,
      side: THREE.DoubleSide,
    }),
    whiteFrosting: new THREE.MeshPhysicalMaterial({
      map: whiteTex.map,
      bumpMap: whiteTex.bumpMap,
      roughnessMap: whiteTex.roughnessMap,
      bumpScale: 0.014,
      roughness: 0.46,
      metalness: 0.0,
      clearcoat: 0.14,
      clearcoatRoughness: 0.34,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xffe6ee),
    }),
    blushFrosting: new THREE.MeshPhysicalMaterial({
      map: blushTex.map,
      bumpMap: blushTex.bumpMap,
      roughnessMap: blushTex.roughnessMap,
      bumpScale: 0.013,
      roughness: 0.44,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.3,
      sheen: 0.5,
      sheenColor: new THREE.Color(0xffdde7),
    }),
    crimsonVelvet: new THREE.MeshPhysicalMaterial({
      color: 0xa71735,
      bumpMap: velvetBump,
      bumpScale: 0.02,
      roughness: 0.68,
      metalness: 0.0,
      sheen: 0.92,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0xff6b8b),
    }),
    roseGlaze: new THREE.MeshPhysicalMaterial({
      color: 0xe3456e,
      roughness: 0.07,
      metalness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    }),
    whiteGlaze: new THREE.MeshPhysicalMaterial({
      color: 0xfffdfd,
      roughness: 0.09,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
    crimsonRibbon: new THREE.MeshPhysicalMaterial({
      color: 0x95122d,
      roughness: 0.28,
      metalness: 0.04,
      sheen: 0.9,
      sheenColor: new THREE.Color(0xff8ca5),
    }),
    pearlIvory: new THREE.MeshPhysicalMaterial({
      color: 0xfff9fb,
      roughness: 0.11,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: isWebGL2 ? 0.35 : 0,
    }),
    pearlBlush: new THREE.MeshPhysicalMaterial({
      color: 0xf9c6d4,
      roughness: 0.13,
      metalness: 0.06,
      clearcoat: 0.95,
      clearcoatRoughness: 0.05,
      iridescence: isWebGL2 ? 0.3 : 0,
    }),
    strawberry: new THREE.MeshPhysicalMaterial({
      map: berryTex.map,
      bumpMap: berryTex.bumpMap,
      bumpScale: 0.018,
      roughness: 0.2,
      metalness: 0.01,
      clearcoat: 0.88,
      clearcoatRoughness: 0.09,
    }),
    calyxLeaf: new THREE.MeshStandardMaterial({
      color: 0x35643a,
      roughness: 0.5,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    roseCrimsonPetal: new THREE.MeshPhysicalMaterial({
      map: createPetalGradientTexture('#8c0e2a', '#d83b62'),
      roughness: 0.36,
      clearcoat: 0.18,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xffb5c8),
      side: THREE.DoubleSide,
    }),
    roseBlushPetal: new THREE.MeshPhysicalMaterial({
      map: createPetalGradientTexture('#d9486e', '#f7b4c8'),
      roughness: 0.36,
      clearcoat: 0.18,
      sheen: 0.5,
      sheenColor: new THREE.Color(0xffe0ea),
      side: THREE.DoubleSide,
    }),
    macaronBlush: new THREE.MeshPhysicalMaterial({
      color: 0xf4a4ba,
      bumpMap: velvetBump,
      bumpScale: 0.008,
      roughness: 0.34,
      clearcoat: 0.25,
      clearcoatRoughness: 0.25,
    }),
    macaronIvory: new THREE.MeshPhysicalMaterial({
      color: 0xfff2f6,
      bumpMap: velvetBump,
      bumpScale: 0.008,
      roughness: 0.32,
      clearcoat: 0.28,
      clearcoatRoughness: 0.22,
    }),
    macaronCrimson: new THREE.MeshPhysicalMaterial({
      color: 0xc22042,
      bumpMap: velvetBump,
      bumpScale: 0.008,
      roughness: 0.34,
      clearcoat: 0.24,
    }),
    pipedCream: new THREE.MeshPhysicalMaterial({
      color: 0xfff9fb,
      roughness: 0.34,
      clearcoat: 0.24,
      clearcoatRoughness: 0.24,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xffeaf0),
    }),
    pipedBlush: new THREE.MeshPhysicalMaterial({
      color: 0xfad2dd,
      roughness: 0.34,
      clearcoat: 0.22,
      clearcoatRoughness: 0.24,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xfff0f5),
    }),
    wick: new THREE.MeshStandardMaterial({
      color: 0x201517,
      roughness: 0.9,
    }),
    flameOuter: new THREE.MeshBasicMaterial({
      color: 0xff7b1c,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    flameInner: new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    }),
    flameBlue: new THREE.MeshBasicMaterial({
      color: 0x4e8cff,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    spark: new THREE.MeshBasicMaterial({
      color: 0xffd07a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };

  // =========================================================
  // Procedural Geometry Builders
  // =========================================================
  function createContactAO(radius, y, opacity = 0.72) {
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
    const mat = new THREE.MeshBasicMaterial({
      map: contactAOTex,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    return mesh;
  }

  function createBeveledTier(radius, height, bevel, material) {
    const pts = [];
    const steps = 12;

    pts.push(new THREE.Vector2(0, 0));
    pts.push(new THREE.Vector2(radius - bevel, 0));

    for (let i = 0; i <= steps; i += 1) {
      const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2);
      pts.push(
        new THREE.Vector2(
          radius - bevel + Math.cos(a) * bevel,
          bevel + Math.sin(a) * bevel
        )
      );
    }

    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * (Math.PI / 2);
      pts.push(
        new THREE.Vector2(
          radius - bevel + Math.cos(a) * bevel,
          height - bevel + Math.sin(a) * bevel
        )
      );
    }

    pts.push(new THREE.Vector2(0, height));

    const geo = new THREE.LatheGeometry(pts, 88);

    // Subtle hand-smoothed artisan wobble so tiers feel hand-frosted rather than CAD cylinders
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const r = Math.hypot(vx, vz);
      if (r > radius * 0.5 && vy > bevel * 0.5 && vy < height - bevel * 0.5) {
        const ang = Math.atan2(vz, vx);
        const micro = 1 + 0.003 * Math.sin(ang * 5 + vy * 3.2) + 0.002 * Math.cos(ang * 11 - vy * 2);
        pos.setX(i, vx * micro);
        pos.setZ(i, vz * micro);
      }
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createCakeStand() {
    const group = new THREE.Group();

    const pts = [
      new THREE.Vector2(0, 0.0),
      new THREE.Vector2(2.26, 0.0),
      new THREE.Vector2(2.39, 0.045),
      new THREE.Vector2(2.42, 0.005),
      new THREE.Vector2(2.35, -0.09),
      new THREE.Vector2(2.14, -0.15),
      new THREE.Vector2(0.54, -0.19),
      new THREE.Vector2(0.35, -0.34),
      new THREE.Vector2(0.3, -0.58),
      new THREE.Vector2(0.52, -0.78),
      new THREE.Vector2(1.28, -0.9),
      new THREE.Vector2(1.34, -0.95),
      new THREE.Vector2(0, -0.95),
    ];

    // Reverse points so LatheGeometry winds bottom-to-top with outward-facing normals
    pts.reverse();
    const standGeo = new THREE.LatheGeometry(pts, 88);
    standGeo.computeVertexNormals();
    const standMesh = new THREE.Mesh(standGeo, materials.porcelain);
    standMesh.castShadow = true;
    standMesh.receiveShadow = true;
    group.add(standMesh);

    const plateTrimGeo = new THREE.TorusGeometry(2.39, 0.013, 12, 88);
    const plateTrim = new THREE.Mesh(plateTrimGeo, materials.champagneGold);
    plateTrim.rotation.x = Math.PI / 2;
    plateTrim.position.y = 0.043;
    group.add(plateTrim);

    const footTrimGeo = new THREE.TorusGeometry(1.33, 0.012, 12, 72);
    const footTrim = new THREE.Mesh(footTrimGeo, materials.champagneGold);
    footTrim.rotation.x = Math.PI / 2;
    footTrim.position.y = -0.938;
    group.add(footTrim);

    group.add(createContactAO(2.4, -0.96, 0.92));
    return group;
  }

  function createOrganicDripGeometry(dropLen, radiusScale) {
    const pts = [];
    const segs = 14;
    // Order points bottom-to-top (increasing y) so LatheGeometry normals face outward
    for (let i = segs; i >= 0; i -= 1) {
      const t = i / segs;
      const y = -t * dropLen;
      let r;
      if (t < 0.2) {
        r = radiusScale * (1.45 - 0.5 * (t / 0.2));
      } else if (t < 0.72) {
        const mid = (t - 0.2) / 0.52;
        r = radiusScale * (0.95 + 0.14 * Math.sin(mid * Math.PI));
      } else {
        const tip = (t - 0.72) / 0.28;
        const swell = Math.sin(tip * Math.PI * 0.85);
        r = radiusScale * (0.95 + 0.45 * swell) * (1 - Math.pow(tip, 3));
      }
      pts.push(new THREE.Vector2(Math.max(r, 0), y));
    }
    const geo = new THREE.LatheGeometry(pts, 14);
    geo.computeVertexNormals();
    return geo;
  }

  function createDripCollar(tierRadius, yTop, dropCount, material) {
    const group = new THREE.Group();

    const capGeo = new THREE.CylinderGeometry(tierRadius - 0.045, tierRadius - 0.045, 0.036, 72);
    const cap = new THREE.Mesh(capGeo, material);
    cap.position.y = yTop + 0.012;
    cap.receiveShadow = true;
    group.add(cap);

    const rimGeo = new THREE.TorusGeometry(tierRadius - 0.05, 0.068, 18, 88);
    const rimPos = rimGeo.attributes.position;
    for (let i = 0; i < rimPos.count; i += 1) {
      const x = rimPos.getX(i);
      const y = rimPos.getY(i);
      const z = rimPos.getZ(i);
      const ang = Math.atan2(y, x);
      rimPos.setZ(i, z + Math.sin(ang * dropCount * 0.5) * 0.008);
    }
    rimGeo.computeVertexNormals();

    const rim = new THREE.Mesh(rimGeo, material);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = yTop - 0.016;
    rim.castShadow = true;
    group.add(rim);

    for (let i = 0; i < dropCount; i += 1) {
      const angle = (i / dropCount) * Math.PI * 2 + Math.sin(i * 2.1) * 0.04;
      const radiusScale = 0.036 + ((i * 7) % 5) * 0.0055;
      const dropLen = 0.18 + ((i * 13) % 7) * 0.068;

      const dripGeo = createOrganicDripGeometry(dropLen, radiusScale);
      const dripMesh = new THREE.Mesh(dripGeo, material);

      const wallR = tierRadius + 0.008;
      dripMesh.position.set(Math.cos(angle) * wallR, yTop - 0.025, Math.sin(angle) * wallR);
      dripMesh.castShadow = true;
      group.add(dripMesh);
    }

    return group;
  }

  /**
   * Creates overlapping braided piped buttercream shells along a tier seam.
   */
  const shellGeo = (() => {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.056, 0.025),
      new THREE.Vector2(0.062, 0.065),
      new THREE.Vector2(0.04, 0.115),
      new THREE.Vector2(0.014, 0.155),
      new THREE.Vector2(0, 0.17),
    ];
    const geo = new THREE.LatheGeometry(pts, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const r = Math.hypot(vx, vz);
      if (r > 0.01) {
        const ang = Math.atan2(vz, vx);
        const flute = 1 + 0.16 * Math.sin(ang * 8);
        pos.setX(i, vx * flute);
        pos.setZ(i, vz * flute);
      }
    }
    geo.computeVertexNormals();
    return geo;
  })();

  function createPipedShellBorder(radius, y, count, scale, material) {
    const instanced = new THREE.InstancedMesh(shellGeo, material, count);
    instanced.castShadow = true;
    instanced.receiveShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      dummy.rotation.set(0, -angle, 0);
      dummy.rotateX(1.05); // Tilt teardrop tangentially along the seam
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }
    instanced.instanceMatrix.needsUpdate = true;
    return instanced;
  }

  function createPearlRing(radius, y, count, pearlRadius, material) {
    const geo = new THREE.SphereGeometry(pearlRadius, 14, 14);
    const instanced = new THREE.InstancedMesh(geo, material, count);
    instanced.castShadow = true;
    instanced.receiveShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }
    instanced.instanceMatrix.needsUpdate = true;
    return instanced;
  }

  function createPearlSwags(tierRadius, yCrest, yDrop, swagCount, pearlMat, crestMat) {
    const group = new THREE.Group();
    const pearlsPerSwag = 9;
    const totalPearls = swagCount * pearlsPerSwag;

    const pearlGeo = new THREE.SphereGeometry(0.032, 12, 12);
    const swagMesh = new THREE.InstancedMesh(pearlGeo, pearlMat, totalPearls);
    swagMesh.castShadow = true;

    const crestGeo = new THREE.SphereGeometry(0.048, 14, 14);
    const crestMesh = new THREE.InstancedMesh(crestGeo, crestMat, swagCount);
    crestMesh.castShadow = true;

    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let s = 0; s < swagCount; s += 1) {
      const a0 = (s / swagCount) * Math.PI * 2;
      const a1 = ((s + 1) / swagCount) * Math.PI * 2;

      dummy.position.set(
        Math.cos(a0) * (tierRadius + 0.025),
        yCrest,
        Math.sin(a0) * (tierRadius + 0.025)
      );
      dummy.updateMatrix();
      crestMesh.setMatrixAt(s, dummy.matrix);

      for (let p = 1; p <= pearlsPerSwag; p += 1) {
        const t = p / (pearlsPerSwag + 1);
        const angle = a0 + (a1 - a0) * t;
        const arc = Math.sin(t * Math.PI);
        const py = yCrest - (yCrest - yDrop) * arc;
        const pr = tierRadius + 0.022;

        dummy.position.set(Math.cos(angle) * pr, py, Math.sin(angle) * pr);
        dummy.updateMatrix();
        swagMesh.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }

    swagMesh.instanceMatrix.needsUpdate = true;
    crestMesh.instanceMatrix.needsUpdate = true;
    group.add(swagMesh, crestMesh);
    return group;
  }

  const rosetteGeo = (() => {
    const pts = [];
    const turns = 2.2;
    const numPts = 42;
    for (let i = 0; i <= numPts; i += 1) {
      const t = i / numPts;
      const angle = t * Math.PI * 2 * turns;
      const radius = 0.092 * (1 - t * 0.92);
      const y = 0.028 + t * 0.19;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 52, 0.036, 10, false);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const vy = pos.getY(i);
      const taper = Math.max(0.32, 1 - Math.max(0, (vy - 0.15) / 0.12) * 0.62);
      pos.setX(i, pos.getX(i) * (0.85 + 0.15 * taper));
      pos.setZ(i, pos.getZ(i) * (0.85 + 0.15 * taper));
    }
    geo.computeVertexNormals();
    return geo;
  })();

  function createPipedRosette(material) {
    const mesh = new THREE.Mesh(rosetteGeo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createStrawberry() {
    const group = new THREE.Group();

    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.088, 0.02),
      new THREE.Vector2(0.132, 0.09),
      new THREE.Vector2(0.115, 0.19),
      new THREE.Vector2(0.056, 0.275),
      new THREE.Vector2(0, 0.31),
    ];
    const berryGeo = new THREE.LatheGeometry(pts, 24);
    berryGeo.computeVertexNormals();
    const berry = new THREE.Mesh(berryGeo, materials.strawberry);
    berry.castShadow = true;
    group.add(berry);

    const leafGeo = new THREE.ConeGeometry(0.042, 0.12, 4);
    leafGeo.translate(0, 0.06, 0);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, materials.calyxLeaf);
      leaf.position.set(Math.cos(a) * 0.04, 0.015, Math.sin(a) * 0.04);
      leaf.rotation.y = -a;
      leaf.rotation.z = -1.18;
      leaf.scale.set(0.95, 1, 0.35);
      group.add(leaf);
    }

    return group;
  }

  /**
   * Builds a multi-layered sculpted patisserie sugar rose with gradient petals and sage leaves.
   */
  const sugarPetalGeo = new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 0.86, 0, Math.PI * 0.72);
  const sugarLeafGeo = new THREE.ConeGeometry(0.055, 0.16, 4);
  sugarLeafGeo.translate(0, 0.08, 0);

  function createSugarRose(scale = 1) {
    const rose = new THREE.Group();

    const bud = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 14), materials.roseCrimsonPetal);
    bud.position.y = 0.09;
    rose.add(bud);

    // Inner 3 tightly cupped crimson petals
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      const p = new THREE.Mesh(sugarPetalGeo, materials.roseCrimsonPetal);
      p.position.set(Math.cos(a) * 0.05, 0.08, Math.sin(a) * 0.05);
      p.rotation.y = -a + Math.PI * 0.5;
      p.rotation.x = 0.32;
      p.scale.set(0.75, 0.95, 0.75);
      p.castShadow = true;
      rose.add(p);
    }

    // Mid 5 petals
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const p = new THREE.Mesh(sugarPetalGeo, materials.roseBlushPetal);
      p.position.set(Math.cos(a) * 0.09, 0.065, Math.sin(a) * 0.09);
      p.rotation.y = -a + Math.PI * 0.5;
      p.rotation.x = 0.62;
      p.scale.set(0.95, 0.95, 0.82);
      p.castShadow = true;
      rose.add(p);
    }

    // Outer 7 open blush petals
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + 0.15;
      const p = new THREE.Mesh(sugarPetalGeo, materials.roseBlushPetal);
      p.position.set(Math.cos(a) * 0.13, 0.045, Math.sin(a) * 0.13);
      p.rotation.y = -a + Math.PI * 0.5;
      p.rotation.x = 0.88;
      p.scale.set(1.08, 0.9, 0.85);
      p.castShadow = true;
      rose.add(p);
    }

    // Two dark-sage sugar leaves tucked under the rose
    for (let l = 0; l < 2; l += 1) {
      const a = l * Math.PI + 0.6;
      const leaf = new THREE.Mesh(sugarLeafGeo, materials.calyxLeaf);
      leaf.position.set(Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1);
      leaf.rotation.y = -a;
      leaf.rotation.z = -1.28;
      leaf.scale.set(1, 1, 0.25);
      rose.add(leaf);
    }

    rose.scale.setScalar(scale);
    return rose;
  }

  function createMacaron(shellMat, fillingMat) {
    const group = new THREE.Group();

    const shellGeo = new THREE.SphereGeometry(0.14, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const footGeo = new THREE.TorusGeometry(0.124, 0.016, 8, 24);
    const creamGeo = new THREE.CylinderGeometry(0.128, 0.128, 0.036, 24);

    const botShell = new THREE.Mesh(shellGeo, shellMat);
    botShell.scale.set(1, 0.44, 1);
    botShell.rotation.x = Math.PI;
    botShell.position.y = 0.06;
    botShell.castShadow = true;
    group.add(botShell);

    const botFoot = new THREE.Mesh(footGeo, shellMat);
    botFoot.rotation.x = Math.PI / 2;
    botFoot.position.y = 0.056;
    group.add(botFoot);

    const filling = new THREE.Mesh(creamGeo, fillingMat);
    filling.position.y = 0.075;
    group.add(filling);

    const topFoot = new THREE.Mesh(footGeo, shellMat);
    topFoot.rotation.x = Math.PI / 2;
    topFoot.position.y = 0.094;
    group.add(topFoot);

    const topShell = new THREE.Mesh(shellGeo, shellMat);
    topShell.scale.set(1, 0.48, 1);
    topShell.position.y = 0.09;
    topShell.castShadow = true;
    group.add(topShell);

    group.add(createContactAO(0.16, 0.004, 0.55));
    return group;
  }

  const flameGeo = (() => {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.034, 0.032),
      new THREE.Vector2(0.039, 0.075),
      new THREE.Vector2(0.024, 0.135),
      new THREE.Vector2(0.008, 0.19),
      new THREE.Vector2(0, 0.215),
    ];
    const geo = new THREE.LatheGeometry(pts, 18);
    geo.computeVertexNormals();
    return geo;
  })();

  const candles = [];
  const heroStripeTex = createCandleStripeTexture('#b21b3a');
  const sideStripeTex = createCandleStripeTexture('#e44c74');

  function createCandle(height, radius, stripeTex, ignitionDelay) {
    const group = new THREE.Group();

    const cupGeo = new THREE.CylinderGeometry(radius * 1.32, radius * 0.95, 0.045, 20);
    const cup = new THREE.Mesh(cupGeo, materials.champagneGold);
    cup.position.y = 0.022;
    cup.castShadow = true;
    group.add(cup);

    // Individual wax material so each candle's top subsurface glow ramps up on ignition
    const waxMat = new THREE.MeshPhysicalMaterial({
      map: stripeTex,
      emissive: new THREE.Color(0xff9338),
      emissiveMap: waxGlowMap,
      emissiveIntensity: 0,
      roughness: 0.28,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
    });

    const waxGeo = new THREE.CylinderGeometry(radius, radius * 1.02, height, 24);
    const wax = new THREE.Mesh(waxGeo, waxMat);
    wax.position.y = height * 0.5 + 0.02;
    wax.castShadow = true;
    wax.receiveShadow = true;
    group.add(wax);

    const waxRimGeo = new THREE.TorusGeometry(radius * 0.86, radius * 0.24, 10, 24);
    const waxRim = new THREE.Mesh(waxRimGeo, materials.pipedCream);
    waxRim.rotation.x = Math.PI / 2;
    waxRim.position.y = height + 0.02;
    group.add(waxRim);

    // Tiny melted wax bead running down near the top rim
    const waxDripGeo = new THREE.CapsuleGeometry(radius * 0.16, radius * 0.75, 4, 8);
    const waxDrip = new THREE.Mesh(waxDripGeo, materials.pipedCream);
    waxDrip.position.set(radius * 0.92, height - 0.04, 0);
    group.add(waxDrip);

    const wickCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, height + 0.015, 0),
      new THREE.Vector3(0.006, height + 0.055, 0.003),
      new THREE.Vector3(0.002, height + 0.095, 0),
    ]);
    const wickGeo = new THREE.TubeGeometry(wickCurve, 8, 0.0065, 6, false);
    const wick = new THREE.Mesh(wickGeo, materials.wick);
    group.add(wick);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(0.002, height + 0.088, 0);
    flameGroup.scale.setScalar(0);
    group.add(flameGroup);

    const outerFlame = new THREE.Mesh(flameGeo, materials.flameOuter);
    flameGroup.add(outerFlame);

    const innerFlame = new THREE.Mesh(flameGeo, materials.flameInner);
    innerFlame.scale.set(0.56, 0.62, 0.56);
    innerFlame.position.y = 0.012;
    flameGroup.add(innerFlame);

    const blueBase = new THREE.Mesh(flameGeo, materials.flameBlue);
    blueBase.scale.set(0.7, 0.3, 0.7);
    flameGroup.add(blueBase);

    const haloMat = new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: 0xffc670,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.09;
    halo.scale.set(0.52, 0.62, 1);
    flameGroup.add(halo);

    const sparks = [];
    const sparkGeo = new THREE.SphereGeometry(0.0085, 6, 6);
    for (let s = 0; s < 2; s += 1) {
      const sparkMat = materials.spark.clone();
      const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);
      sparkMesh.visible = false;
      flameGroup.add(sparkMesh);
      sparks.push({
        mesh: sparkMesh,
        mat: sparkMat,
        life: s * 0.5,
        speed: 0.65 + s * 0.25,
        driftPhase: Math.random() * Math.PI * 2,
      });
    }

    candles.push({
      waxMat,
      flameGroup,
      halo,
      haloMat,
      sparks,
      ignitionDelay,
      phase: Math.random() * Math.PI * 2,
      litAmount: 0,
    });

    return group;
  }

  // =========================================================
  // Assemble Photorealistic 3-Tier Cake
  // =========================================================
  const cakeGroup = new THREE.Group();
  scene.add(cakeGroup);

  cakeGroup.add(createCakeStand());

  // --- Tier 1: Bottom (Whipped Buttercream White + Ribbon + Shell Border + Rose Drip + Macarons + Sugar Roses) ---
  const r1 = 2.02;
  const h1 = 1.24;
  cakeGroup.add(createContactAO(r1 + 0.14, 0.004, 0.75));
  cakeGroup.add(createBeveledTier(r1, h1, 0.085, materials.whiteFrosting));

  const ribbonGeo = new THREE.CylinderGeometry(r1 + 0.012, r1 + 0.012, 0.17, 88, 1, true);
  const ribbon = new THREE.Mesh(ribbonGeo, materials.crimsonRibbon);
  ribbon.position.y = 0.12;
  cakeGroup.add(ribbon);

  cakeGroup.add(createPipedShellBorder(r1 + 0.02, 0.025, 44, 0.92, materials.pipedBlush));
  cakeGroup.add(createDripCollar(r1, h1, 28, materials.roseGlaze));

  // Macarons & sugar roses resting artfully on Tier 1 ledge
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const shell = i % 2 === 0 ? materials.macaronBlush : materials.macaronIvory;
    const fill = i % 2 === 0 ? materials.pipedCream : materials.macaronBlush;
    const mac = createMacaron(shell, fill);
    mac.position.set(Math.cos(a) * 1.72, h1 + 0.018, Math.sin(a) * 1.72);
    mac.rotation.y = -a + 0.4;
    mac.rotation.z = 0.14;
    cakeGroup.add(mac);
  }

  for (let i = 0; i < 2; i += 1) {
    const aRose = i * Math.PI + 1.15;
    const rose = createSugarRose(1.05);
    rose.position.set(Math.cos(aRose) * 1.73, h1 + 0.02, Math.sin(aRose) * 1.73);
    rose.rotation.z = -Math.cos(aRose) * 0.22;
    rose.rotation.x = Math.sin(aRose) * 0.22;
    cakeGroup.add(rose);
  }

  // --- Tier 2: Middle (Blush Buttercream + Shell Border + Pearl Swags + Strawberries, Macarons & Sugar Rose) ---
  const r2 = 1.44;
  const h2 = 1.1;
  const y2 = h1;
  cakeGroup.add(createContactAO(r2 + 0.14, y2 + 0.026, 0.65));
  const tier2 = createBeveledTier(r2, h2, 0.075, materials.blushFrosting);
  tier2.position.y = y2;
  cakeGroup.add(tier2);

  cakeGroup.add(createPipedShellBorder(r2 + 0.018, y2 + 0.025, 34, 0.82, materials.pipedCream));
  cakeGroup.add(
    createPearlSwags(r2, y2 + h2 - 0.18, y2 + 0.36, 8, materials.pearlIvory, materials.crimsonVelvet)
  );

  const midRimGeo = new THREE.TorusGeometry(r2 - 0.035, 0.035, 14, 72);
  const midRim = new THREE.Mesh(midRimGeo, materials.pipedCream);
  midRim.rotation.x = Math.PI / 2;
  midRim.position.y = y2 + h2 - 0.015;
  cakeGroup.add(midRim);

  for (let i = 0; i < 4; i += 1) {
    const aBerry = (i / 4) * Math.PI * 2 + 0.38;
    const berry = createStrawberry();
    berry.scale.setScalar(0.84);
    berry.position.set(Math.cos(aBerry) * 1.2, y2 + h2 + 0.006, Math.sin(aBerry) * 1.2);
    berry.rotation.z = -Math.cos(aBerry) * 0.25;
    berry.rotation.x = Math.sin(aBerry) * 0.25;
    cakeGroup.add(berry);

    const aAccent = aBerry + Math.PI / 4;
    if (i === 1) {
      const ledgeRose = createSugarRose(0.92);
      ledgeRose.position.set(Math.cos(aAccent) * 1.2, y2 + h2 + 0.014, Math.sin(aAccent) * 1.2);
      ledgeRose.rotation.z = -Math.cos(aAccent) * 0.24;
      ledgeRose.rotation.x = Math.sin(aAccent) * 0.24;
      cakeGroup.add(ledgeRose);
    } else {
      const mac = createMacaron(materials.macaronCrimson, materials.pipedCream);
      mac.scale.setScalar(0.82);
      mac.position.set(Math.cos(aAccent) * 1.21, y2 + h2 + 0.01, Math.sin(aAccent) * 1.21);
      mac.rotation.y = -aAccent;
      mac.rotation.z = 0.12;
      cakeGroup.add(mac);
    }
  }

  // --- Tier 3: Top (Red Velvet + Gold Leaf Flecks + Shell Border + White Drip + Crown) ---
  const r3 = 0.96;
  const h3 = 0.92;
  const y3 = y2 + h2;
  cakeGroup.add(createContactAO(r3 + 0.12, y3 + 0.016, 0.6));
  const tier3 = createBeveledTier(r3, h3, 0.065, materials.crimsonVelvet);
  tier3.position.y = y3;
  cakeGroup.add(tier3);

  // Sparse edible gold-leaf flecks pressed gently on the red-velvet tier wall
  const flakeGeo = new THREE.PlaneGeometry(0.048, 0.032);
  for (let f = 0; f < 14; f += 1) {
    const ang = (f / 14) * Math.PI * 2 + (f % 3) * 0.19;
    const fy = y3 + 0.22 + ((f * 5) % 9) * 0.048;
    const flake = new THREE.Mesh(flakeGeo, materials.goldLeaf);
    flake.position.set(Math.cos(ang) * (r3 + 0.008), fy, Math.sin(ang) * (r3 + 0.008));
    flake.lookAt(Math.cos(ang) * 3, fy, Math.sin(ang) * 3);
    flake.rotateZ(f * 0.9);
    flake.scale.set(0.7 + (f % 3) * 0.25, 0.8 + (f % 2) * 0.35, 1);
    cakeGroup.add(flake);
  }

  cakeGroup.add(createPipedShellBorder(r3 + 0.015, y3 + 0.02, 26, 0.72, materials.pipedBlush));
  cakeGroup.add(createDripCollar(r3, y3 + h3, 18, materials.whiteGlaze));

  const yTop = y3 + h3 + 0.025;

  // Ring of 10 spiral piped cream rosettes
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const rosette = createPipedRosette(materials.pipedCream);
    rosette.position.set(Math.cos(angle) * 0.72, yTop, Math.sin(angle) * 0.72);
    rosette.rotation.y = -angle;
    cakeGroup.add(rosette);
  }

  // Ring of 5 glazed strawberries inside the rosettes
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + 0.31;
    const berry = createStrawberry();
    berry.scale.setScalar(0.82);
    berry.position.set(Math.cos(angle) * 0.53, yTop + 0.01, Math.sin(angle) * 0.53);
    berry.rotation.z = -Math.cos(angle) * 0.24;
    berry.rotation.x = Math.sin(angle) * 0.24;
    cakeGroup.add(berry);
  }

  // 5 Lit Subsurface-Glowing Wax Candles
  const heroCandle = createCandle(0.88, 0.044, heroStripeTex, 0.42);
  heroCandle.position.set(0, yTop, 0);
  cakeGroup.add(heroCandle);

  const sideHeights = [0.68, 0.73, 0.69, 0.74];
  const sideAngles = [0.28, 1.72, 3.12, 4.68];
  for (let i = 0; i < 4; i += 1) {
    const angle = sideAngles[i];
    const sideCandle = createCandle(
      sideHeights[i],
      0.038,
      sideStripeTex,
      0.56 + i * 0.13
    );
    sideCandle.position.set(Math.cos(angle) * 0.3, yTop, Math.sin(angle) * 0.3);
    sideCandle.rotation.y = angle;
    cakeGroup.add(sideCandle);
  }

  // =========================================================
  // Camera Framing, Smooth Motion & Ignition
  // =========================================================
  const baseRotationSpeed = reducedMotion ? 0.06 : 0.21;
  let pointerDragActive = false;
  let lastPointerX = 0;
  let dragVelocity = 0;
  let targetTiltX = 0;
  let entranceProgress = 1;
  let entranceSpin = 0;
  let ignitionElapsed = 0;
  let isIgniting = false;

  let animationId = null;
  let lastTime = 0;

  function updateCameraFraming() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const aspect = w / Math.max(h, 1);

    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
    const tanHalfFov = Math.tan(halfFovRad);

    // Give short landscape mobile screens (568x320, 844x390) & 320px portrait clean framing
    const heightFill = aspect > 1.65 && h <= 480 ? 0.64 : 0.58;
    const widthFill = w <= 350 ? 0.76 : 0.72;
    const distForHeight = 5.5 / heightFill / (2 * tanHalfFov);
    const distForWidth = 4.9 / widthFill / (2 * tanHalfFov * Math.max(aspect, 0.38));
    const dist = Math.max(distForHeight, distForWidth);

    camera.position.set(0, 3.25, dist);
    camera.lookAt(cameraTarget);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const maxDpr = !isWebGL2 ? 1.5 : isIOSOrTouch ? 1.75 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    updateCameraFraming();
  }

  const endDrag = () => {
    pointerDragActive = false;
  };

  if (window.PointerEvent) {
    canvas.addEventListener('pointerdown', (event) => {
      pointerDragActive = true;
      lastPointerX = event.clientX;
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(event.pointerId);
        } catch (_err) {}
      }
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!reducedMotion) {
        const normY = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
        targetTiltX = normY * 0.1;
      }

      if (pointerDragActive) {
        const dx = event.clientX - lastPointerX;
        lastPointerX = event.clientX;
        dragVelocity = dx * 0.0075;
        cakeGroup.rotation.y += dragVelocity;
      }
    });

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  } else {
    // Classic TouchEvents fallback for iOS 11-12 Safari (before PointerEvent support)
    canvas.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length > 0) {
          pointerDragActive = true;
          lastPointerX = event.touches[0].clientX;
        }
      },
      { passive: true }
    );
  }

  // Prevent iOS Safari rubber-band scrolling while dragging the 3D cake
  canvas.addEventListener(
    'touchmove',
    (event) => {
      if (!pointerDragActive) {
        return;
      }
      event.preventDefault();
      if (!window.PointerEvent && event.touches.length > 0) {
        const clientX = event.touches[0].clientX;
        const dx = clientX - lastPointerX;
        lastPointerX = clientX;
        dragVelocity = dx * 0.0075;
        cakeGroup.rotation.y += dragVelocity;
      }
    },
    { passive: false }
  );

  if (!window.PointerEvent) {
    canvas.addEventListener('touchend', endDrag);
    canvas.addEventListener('touchcancel', endDrag);
  }

  function resetCandlesForIgnition() {
    ignitionElapsed = 0;
    isIgniting = true;
    candleLight.intensity = 0;
    candleBounceLight.intensity = 0;

    for (let i = 0; i < candles.length; i += 1) {
      const c = candles[i];
      c.litAmount = reducedMotion ? 1 : 0;
      c.waxMat.emissiveIntensity = reducedMotion ? 0.8 : 0;
      c.flameGroup.scale.setScalar(reducedMotion ? 1 : 0);
      for (let s = 0; s < c.sparks.length; s += 1) {
        c.sparks[s].mesh.visible = false;
      }
    }
  }

  function triggerEntrance() {
    resetCandlesForIgnition();
    if (reducedMotion) {
      cakeGroup.scale.setScalar(1);
      cakeGroup.position.y = 0;
      candleLight.intensity = 1.9;
      candleBounceLight.intensity = 0.45;
      return;
    }
    entranceProgress = 0;
    entranceSpin = 0.72;
    cakeGroup.scale.setScalar(0.88);
    cakeGroup.position.y = -0.26;
  }

  function tick(now) {
    if (!lastTime) {
      lastTime = now;
    }
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const elapsed = now * 0.001;

    if (entranceProgress < 1) {
      entranceProgress = Math.min(entranceProgress + delta / 1.45, 1);
      const ease = 1 - Math.pow(1 - entranceProgress, 5);
      cakeGroup.scale.setScalar(0.88 + 0.12 * ease);
      cakeGroup.position.y = -0.26 * (1 - ease);
    }

    if (!pointerDragActive) {
      const extraSpin = entranceSpin * delta * 1.45;
      const damp = Math.exp(-3.4 * delta);
      entranceSpin *= damp;
      dragVelocity *= damp;

      cakeGroup.rotation.y += baseRotationSpeed * delta + extraSpin + dragVelocity;
    }

    const tiltLerp = 1 - Math.exp(-6.5 * delta);
    cakeGroup.rotation.x += (targetTiltX - cakeGroup.rotation.x) * tiltLerp;

    if (isIgniting) {
      ignitionElapsed += delta;
    }

    let litSum = 0;
    for (let i = 0; i < candles.length; i += 1) {
      const c = candles[i];

      if (isIgniting && !reducedMotion) {
        const localT = (ignitionElapsed - c.ignitionDelay) / 0.34;
        if (localT > 0) {
          const clamped = Math.min(localT, 1);
          c.litAmount =
            clamped < 0.65
              ? (clamped / 0.65) * 1.16
              : 1.16 - ((clamped - 0.65) / 0.35) * 0.16;
        }
      } else if (reducedMotion) {
        c.litAmount = 1;
      }

      const clampedLit = Math.min(c.litAmount, 1);
      litSum += clampedLit;

      if (c.litAmount > 0.01) {
        const flickerA = Math.sin(elapsed * 11.5 + c.phase);
        const flickerB = Math.sin(elapsed * 18.2 + c.phase * 1.7);
        const swayX = Math.sin(elapsed * 6.8 + c.phase) * 0.08;
        const swayZ = Math.cos(elapsed * 5.4 + c.phase) * 0.06;

        const scaleY = c.litAmount * (1 + (flickerA * 0.09 + flickerB * 0.05) * (reducedMotion ? 0 : 1));
        const scaleXZ = c.litAmount * (1 - flickerA * 0.04 * (reducedMotion ? 0 : 1));

        c.flameGroup.scale.set(scaleXZ, scaleY, scaleXZ);
        c.flameGroup.rotation.set(swayX, 0, swayZ);

        // Subsurface warm amber wax glow near top of candle
        c.waxMat.emissiveIntensity = clampedLit * (0.78 + 0.08 * flickerA);

        c.haloMat.opacity = 0.58 + 0.18 * (0.5 + 0.5 * flickerA);
        const haloPulse = 1 + 0.08 * flickerB;
        c.halo.scale.set(0.52 * haloPulse, 0.64 * haloPulse, 1);

        for (let s = 0; s < c.sparks.length; s += 1) {
          const sp = c.sparks[s];
          if (reducedMotion || c.litAmount < 0.85) {
            sp.mesh.visible = false;
            continue;
          }
          sp.life = (sp.life + delta * sp.speed) % 1;
          sp.mesh.visible = true;
          sp.mesh.position.set(
            Math.sin(elapsed * 4 + sp.driftPhase + sp.life * 4) * 0.028,
            0.14 + sp.life * 0.32,
            Math.cos(elapsed * 3.6 + sp.driftPhase) * 0.024
          );
          sp.mat.opacity = (1 - sp.life) * 0.85;
          sp.mesh.scale.setScalar(1 - sp.life * 0.6);
        }
      }
    }

    const avgLit = litSum / candles.length;
    const lightFlicker = reducedMotion ? 0 : Math.sin(elapsed * 14.3) * 0.12 + Math.sin(elapsed * 21.1) * 0.06;
    candleLight.intensity = avgLit * (1.95 + lightFlicker);
    candleBounceLight.intensity = avgLit * (0.45 + lightFlicker * 0.25);

    renderer.render(scene, camera);
    animationId = requestAnimationFrame(tick);
  }

  function startLoop() {
    resize();
    if (!animationId) {
      lastTime = 0;
      animationId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      stopLoop();
    },
    false
  );

  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      startLoop();
    },
    false
  );

  return {
    prewarm() {
      resize();
      renderer.compile(scene, camera);
    },
    start: startLoop,
    stop: stopLoop,
    triggerEntrance,
    resize,
  };
}
