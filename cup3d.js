import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const MODEL_URL = 'assets/serenade-mug.glb';

const STEAM_NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
`;

const STEAM_VERT = `
  uniform float uTime;
  uniform float uSeed;
  varying vec2 vUv;
  ${STEAM_NOISE}
  void main() {
    vUv = uv;
    vec3 p = position;
    float sway = noise(vec2(uv.y * 1.8 - uTime * 0.32, uSeed)) - 0.5;
    float twist = noise(vec2(uSeed * 3.1, uv.y * 0.9 - uTime * 0.12)) - 0.5;
    p.x += sway * pow(uv.y, 1.5) * 0.42;
    p.z += twist * pow(uv.y, 2.0) * 0.3;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const STEAM_FRAG = `
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  ${STEAM_NOISE}
  void main() {
    vec2 uv = vUv;
    float n = fbm(vec2(uv.x * 2.4 + uSeed * 7.0, uv.y * 1.6 - uTime * 0.24));
    float smoke = smoothstep(0.44, 0.86, n);
    float edgeX = smoothstep(0.0, 0.35, uv.x) * smoothstep(1.0, 0.65, uv.x);
    float edgeY = smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.3, uv.y);
    float a = smoke * edgeX * edgeY * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

function createLatteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(256, 256, 10, 256, 256, 256);
  grad.addColorStop(0, '#c7925f');
  grad.addColorStop(0.45, '#a9703f');
  grad.addColorStop(0.82, '#7b4526');
  grad.addColorStop(0.95, '#4d2814');
  grad.addColorStop(1, '#2e170b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1400; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const r = 256 * Math.sqrt(Math.random());
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '70,35,15' : '230,190,140'},${(0.11 * Math.random()).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 1.4 * Math.random() + 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle rosette/heart crema foam
  const foam = document.createElement('canvas');
  foam.width = 512;
  foam.height = 512;
  const fctx = foam.getContext('2d');
  if (fctx) {
    fctx.fillStyle = '#f7ecdc';
    fctx.strokeStyle = '#000';
    fctx.lineCap = 'round';
    const heart = (cx, cy, s) => {
      const h = 1.05 * s;
      fctx.beginPath();
      fctx.moveTo(cx, cy + 0.95 * h);
      fctx.bezierCurveTo(cx - 1.25 * s, cy + 0.25 * h, cx - s, cy - 0.85 * h, cx - 0.42 * s, cy - 0.72 * h);
      fctx.bezierCurveTo(cx - 0.12 * s, cy - 0.66 * h, cx, cy - 0.42 * h, cx, cy - 0.3 * h);
      fctx.bezierCurveTo(cx, cy - 0.42 * h, cx + 0.12 * s, cy - 0.66 * h, cx + 0.42 * s, cy - 0.72 * h);
      fctx.bezierCurveTo(cx + s, cy - 0.85 * h, cx + 1.25 * s, cy + 0.25 * h, cx, cy + 0.95 * h);
      fctx.closePath();
    };
    heart(256, 250, 138);
    fctx.fill();
    fctx.globalCompositeOperation = 'destination-out';
    fctx.lineWidth = 8;
    heart(256, 238, 96);
    fctx.stroke();
    fctx.lineWidth = 6;
    heart(256, 228, 56);
    fctx.stroke();
    fctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.filter = 'blur(2px)';
    ctx.globalAlpha = 0.9;
    ctx.drawImage(foam, 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#050302');

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const sphereGeo = new THREE.SphereGeometry(0.5, 24, 24);
  const panels = [
    { geo: planeGeo, color: '#ffffff', intensity: 2.2, pos: [0, 5, -1], rot: [Math.PI / 2, 0, 0], scale: [10, 4, 1] },
    { geo: planeGeo, color: '#ffd6a8', intensity: 3.0, pos: [-5, 1, 2], rot: [0, Math.PI / 2, 0], scale: [3, 7, 1] },
    { geo: planeGeo, color: '#ffffff', intensity: 1.6, pos: [5, 0.5, 3], rot: [0, -Math.PI / 2, 0], scale: [2, 6, 1] },
    { geo: sphereGeo, color: '#ffe9d2', intensity: 1.4, pos: [0, 1, 9], rot: null, scale: [3, 3, 3] },
    { geo: planeGeo, color: '#ff8a4a', intensity: 0.7, pos: [0, -4, 0], rot: [-Math.PI / 2, 0, 0], scale: [10, 10, 1] }
  ];

  const mats = panels.map((p) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(p.geo, mat);
    mesh.position.set(...p.pos);
    if (p.rot) mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
    return mat;
  });

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  planeGeo.dispose();
  sphereGeo.dispose();
  mats.forEach((m) => m.dispose());
  return rt.texture;
}

function createSaucerMesh(segments) {
  const curve = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.4, 0.022),
    new THREE.Vector2(0.62, 0.045),
    new THREE.Vector2(0.86, 0.1),
    new THREE.Vector2(0.97, 0.14)
  ]).getPoints(28);

  const rim = new THREE.Vector2(0.97, 0.155);
  for (let i = -4; i <= 5; i += 1) {
    const a = (i / 10) * Math.PI;
    curve.push(new THREE.Vector2(rim.x + 0.016 * Math.cos(a), rim.y + 0.016 * Math.sin(a)));
  }

  curve.push(
    ...new THREE.SplineCurve([
      new THREE.Vector2(0.955, 0.16),
      new THREE.Vector2(0.82, 0.12),
      new THREE.Vector2(0.6, 0.075),
      new THREE.Vector2(0.4, 0.062),
      new THREE.Vector2(0.34, 0.07),
      new THREE.Vector2(0.31, 0.066),
      new THREE.Vector2(0.001, 0.058)
    ]).getPoints(28)
  );

  const geo = new THREE.LatheGeometry(curve, segments);
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#efe7dc',
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.08
  });
  return new THREE.Mesh(geo, mat);
}

function init3DCupStage() {
  const stageHost = document.querySelector('.cup-stage');
  const stageStore = window.__SERENADE_STAGE;
  if (!stageHost || !stageStore) return;

  const reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduced) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    return;
  }

  const isMobile = Boolean(window.matchMedia && window.matchMedia('(max-width: 767px)').matches);
  const maxDpr = isMobile ? 1.5 : 1.75;
  let currentDpr = Math.min(window.devicePixelRatio || 1, maxDpr);

  renderer.setPixelRatio(currentDpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'cup-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 40);
  camera.position.set(0, 0, 10);

  // KVART 3-light studio rig (key light color shifts across evening chapters)
  const keyLight = new THREE.DirectionalLight('#ffdbb3', 2.4);
  keyLight.position.set(4, 6, 7);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#ff9a5a', 1.7);
  rimLight.position.set(-6, 1, -4);
  scene.add(rimLight);

  const ambientLight = new THREE.AmbientLight('#fff4e6', 0.26);
  scene.add(ambientLight);

  const mugRoot = new THREE.Group();
  mugRoot.rotation.order = 'XZY';
  scene.add(mugRoot);

  const mugInner = new THREE.Group();
  mugRoot.add(mugInner);

  const saucerGroup = new THREE.Group();
  const saucerMesh = createSaucerMesh(isMobile ? 56 : 96);
  saucerMesh.scale.setScalar(0.62);
  saucerGroup.position.y = -0.37;
  saucerGroup.visible = false;
  saucerGroup.add(saucerMesh);
  mugRoot.add(saucerGroup);

  // Rising FBM GLSL steam ribbons right above the coffee surface
  const steamGeo = new THREE.PlaneGeometry(0.44, 1.25, 1, 42);
  steamGeo.translate(0, 0.625, 0);
  const steamMats = [0, 1].map(
    (idx) =>
      new THREE.ShaderMaterial({
        vertexShader: STEAM_VERT,
        fragmentShader: STEAM_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: 1.7 + 4.3 * idx },
          uOpacity: { value: 0 },
          uColor: { value: new THREE.Color('#f6ecdf') }
        }
      })
  );
  const steamGroup = new THREE.Group();
  const steamMesh0 = new THREE.Mesh(steamGeo, steamMats[0]);
  steamMesh0.position.set(-0.04, 0, 0);
  steamMesh0.renderOrder = 2;
  const steamMesh1 = new THREE.Mesh(steamGeo, steamMats[1]);
  steamMesh1.position.set(0.06, 0.04, 0.04);
  steamMesh1.rotation.y = 0.65;
  steamMesh1.scale.set(0.9, 1.15, 1);
  steamMesh1.renderOrder = 2;
  steamGroup.add(steamMesh0, steamMesh1);
  scene.add(steamGroup);

  const latteTex = createLatteTexture();

  // Load user's converted Blender 3D mug (.glb)
  const loader = new GLTFLoader();
  loader.load(
    MODEL_URL,
    (gltf) => {
      const model = gltf.scene;
      model.traverse((child) => {
        if (!child.isMesh) return;
        const mName = (child.material && child.material.name) || '';
        if (mName === 'Material.001') {
          child.material = new THREE.MeshPhysicalMaterial({
            color: '#f3ece2',
            roughness: 0.24,
            clearcoat: 1.0,
            clearcoatRoughness: 0.06,
            sheen: 0.45,
            sheenColor: new THREE.Color('#fff4e6'),
            side: THREE.DoubleSide
          });
        } else if (mName === 'Material.002') {
          child.material = new THREE.MeshPhysicalMaterial({
            color: '#a4441d',
            roughness: 0.26,
            clearcoat: 0.9,
            clearcoatRoughness: 0.08,
            side: THREE.DoubleSide
          });
        } else if (mName === 'Material.003') {
          // Espresso coffee liquid surface inside the mug
          child.material = new THREE.MeshStandardMaterial({
            color: latteTex ? '#ffffff' : '#4a2511',
            map: latteTex || null,
            roughness: 0.22,
            metalness: 0.0,
            envMapIntensity: 0.65,
            side: THREE.DoubleSide
          });
        } else if (mName === 'Material.006' || mName === 'Material.007') {
          // Cute glossy espresso eyes & smile
          child.material = new THREE.MeshPhysicalMaterial({
            color: '#150b07',
            roughness: 0.14,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            side: THREE.DoubleSide
          });
        }
      });

      // Normalize height & center nicely inside mugInner
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      model.position.sub(center);
      // Scale mug slightly so its visual silhouette matches KVART's cup proportion
      const norm = 1.25 / Math.max(size.x, size.y, size.z, 0.001);
      model.scale.setScalar(norm);
      mugInner.add(model);

      // Attach WebGL canvas & hide 2D fallback image
      stageHost.appendChild(renderer.domElement);
      stageHost.classList.add('is-webgl');
      stageStore.webglActive = true;
      stageStore.ready = true;
      window.dispatchEvent(new Event(stageStore.READY_EVENT));
    },
    undefined,
    () => {
      // On GLB load error, silently stay on 2D WebP fallback and release preloader
      stageStore.ready = true;
      window.dispatchEvent(new Event(stageStore.READY_EVENT));
    }
  );

  // Pointer tracking for subtle responsive tilt
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true }
  );

  function getViewportSize() {
    const vFov = (camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(vFov / 2) * camera.position.z;
    const width = height * camera.aspect;
    return { width, height };
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Pause rendering when browser tab is hidden to save battery
  let tabHidden = false;
  document.addEventListener('visibilitychange', () => {
    tabHidden = document.hidden;
  });

  const damp = THREE.MathUtils.damp;
  const clamp = THREE.MathUtils.clamp;
  const clock = new THREE.Clock();
  const steamAnchor = new THREE.Vector3();
  let spinCurrent = 0;
  let perfTime = 0;
  let perfFrames = 0;

  function animate() {
    window.requestAnimationFrame(animate);
    if (tabHidden || !stageStore.webglActive) return;

    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = clock.elapsedTime;

    // Adaptive DPR downshift if framerate drops below 45fps
    if (rawDt <= 0.25) {
      perfTime += rawDt;
      perfFrames += 1;
      if (perfTime >= 2.0) {
        const fps = perfFrames / perfTime;
        perfTime = 0;
        perfFrames = 0;
        if (fps < 45 && currentDpr > 1) {
          currentDpr = Math.max(1, currentDpr - 0.25);
          renderer.setPixelRatio(currentDpr);
        }
      }
    }

    const vp = getViewportSize();
    ptr.x = damp(ptr.x, ptr.tx, 3.0, dt);
    ptr.y = damp(ptr.y, ptr.ty, 3.0, dt);
    spinCurrent = damp(spinCurrent, stageStore.spin, 3.2, dt);

    const intro = stageStore.intro;
    const invIntro = 1 - intro;
    const unit = Math.min(vp.height, vp.width * 1.1);
    const vel = clamp(stageStore.velocity, -80, 80);
    const cup = stageStore.cup;

    const targetScale = cup.s * unit * (0.5 + 0.5 * intro);
    const targetX = cup.x * vp.width * 0.5 + ptr.x * unit * 0.025;
    const targetY =
      cup.y * vp.height * 0.5 +
      Math.sin(elapsed * 1.1) * unit * 0.012 +
      invIntro * vp.height * 0.9 -
      ptr.y * unit * 0.018;

    const targetRx = cup.rx + ptr.y * 0.14 + vel * 0.0032 + Math.sin(elapsed * 0.9) * 0.02;
    const targetRy = cup.ry + ptr.x * 0.36 + Math.sin(elapsed * 0.45) * 0.1 - invIntro * Math.PI * 1.6 + spinCurrent;
    const targetRz = cup.rz + Math.sin(elapsed * 0.7) * 0.03 - vel * 0.002 + invIntro * 0.5;

    mugRoot.position.x = damp(mugRoot.position.x, targetX, 5.5, dt);
    mugRoot.position.y = damp(mugRoot.position.y, targetY, 5.5, dt);
    mugRoot.rotation.x = damp(mugRoot.rotation.x, targetRx, 5.5, dt);
    mugRoot.rotation.y = damp(mugRoot.rotation.y, targetRy, 5.5, dt);
    mugRoot.rotation.z = damp(mugRoot.rotation.z, targetRz, 5.5, dt);
    const s = damp(mugRoot.scale.x, targetScale, 5.5, dt);
    mugRoot.scale.setScalar(Math.max(s, 0.0001));

    // Saucer smoothly appears beneath the mug at the footer
    const saucerTarget = clamp((cup.saucer - 0.4) / 0.6, 0, 1);
    const saucerScale = damp(saucerGroup.scale.x, saucerTarget, 6.0, dt);
    saucerGroup.scale.setScalar(Math.max(saucerScale, 0.0001));
    saucerGroup.visible = saucerScale > 0.01;
    saucerGroup.position.y = -0.37 - (1 - saucerScale) * 0.25;

    // Position rising GLSL steam at top rim of the mug
    mugRoot.updateMatrixWorld();
    steamAnchor.set(0, 0.34, 0);
    mugRoot.localToWorld(steamAnchor);
    steamGroup.position.copy(steamAnchor);
    steamGroup.scale.setScalar(mugRoot.scale.x);
    const upright = Math.max(0, Math.cos(mugRoot.rotation.x)) * Math.max(0, Math.cos(mugRoot.rotation.z));
    const steamOpacity = cup.steam * intro * (0.35 + 0.65 * upright) * 0.55;
    steamMats.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
      m.uniforms.uOpacity.value = damp(m.uniforms.uOpacity.value, steamOpacity, 3.0, dt);
    });

    keyLight.color.setRGB(stageStore.light.r, stageStore.light.g, stageStore.light.b);
    renderer.render(scene, camera);
  }

  animate();
}

init3DCupStage();
