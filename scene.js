import * as THREE from './vendor/three/three.module.js';
import { RoundedBoxGeometry } from './vendor/three/addons/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/three/addons/RoomEnvironment.js';
import RAPIER from './vendor/rapier/rapier.mjs';

/* ==========================================================================
   SHARED DATA — VERIFIED SKILLS (No invented percentages)
   Colors tuned to Arif's uploaded 3D metallic tech stack artwork
   ========================================================================== */
export const SKILLS_DATA = [
  {
    id: 'html5',
    short: 'HTML5',
    title: 'HTML5',
    cat: 'MARKUP & SEMANTICS',
    accent: '#e8683a',
    desc: 'Semantic document structure, accessible landmarks, SEO metadata, and modern native elements across every web build.'
  },
  {
    id: 'css3',
    short: 'CSS3',
    title: 'CSS3',
    cat: 'STYLING & LAYOUT',
    accent: '#3b8aff',
    desc: 'Custom design systems, Flexbox & Grid architecture, 3D transforms, fluid typography, and smooth motion.'
  },
  {
    id: 'js',
    short: 'JS',
    title: 'JavaScript',
    cat: 'LOGIC & INTERACTION',
    accent: '#ecc24d',
    desc: 'Clean client-side logic, DOM interaction, filtering, modals, animations, and interactive 3D/WebGL experiences.'
  },
  {
    id: 'responsive',
    short: 'RWD',
    title: 'Responsive Web Design',
    cat: 'MULTI-DEVICE UI',
    accent: '#56c7ff',
    desc: 'Fluid interfaces tuned carefully for Android phones, iPhones, tablets, laptops, and wide desktop screens.'
  },
  {
    id: 'github',
    short: 'GIT',
    title: 'GitHub',
    cat: 'VERSION CONTROL & HOSTING',
    accent: '#c8d2e2',
    desc: 'Organized repositories, clean commit workflows, branch management, and public deployments via GitHub Pages.'
  },
  {
    id: 'firebase',
    short: 'FB',
    title: 'Firebase',
    cat: 'BACKEND & CLOUD',
    accent: '#f59f35',
    desc: 'Cloud services, authentication flows, and real-time database integration for modern web and mobile applications.'
  },
  {
    id: 'android',
    short: 'APK',
    title: 'Android Development',
    cat: 'MOBILE APPLICATIONS',
    accent: '#42d487',
    desc: 'Purpose-built Android apps designed around smooth touch interaction, clean UI, and dependable daily performance.'
  }
];

/* ==========================================================================
   DOM REFERENCES & CAPABILITY DETECTION
   ========================================================================== */
const canvas = document.getElementById('scene-canvas');
const statusEl = document.getElementById('physics-status');
const telemetryBodies = document.getElementById('telemetry-bodies');
const telemetryParticles = document.getElementById('telemetry-particles');
const skillsViewportEl = document.getElementById('skills-3d-viewport');
const skillsFallbackEl = document.getElementById('skills-fallback-grid');

function populateFallbackSkills() {
  if (!skillsFallbackEl) return;
  skillsFallbackEl.innerHTML = '';
  SKILLS_DATA.forEach((s) => {
    const div = document.createElement('div');
    div.className = 'skills-fallback-tile';
    div.style.borderColor = `${s.accent}66`;
    div.textContent = s.title;
    skillsFallbackEl.appendChild(div);
  });
}

function hasWebGL() {
  try {
    const test = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl')));
  } catch {
    return false;
  }
}

if (!canvas || !hasWebGL()) {
  document.documentElement.classList.add('no-webgl');
  populateFallbackSkills();
  if (statusEl) statusEl.textContent = '2D Fallback Active';
  window.ARIF_SCENE = { ready: false, webgl: false };
  throw new Error('WebGL unavailable — fallback mode enabled.');
}

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const initialLite = isCoarsePointer || window.innerWidth < 768 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

const state = {
  ready: false,
  webgl: true,
  paused: false,
  lite: initialLite,
  mode: 'interact', // 'interact' | 'sand'
  gravityOn: true,
  crystalIntact: true,
  mobileSandbox: false,
  activeSkillIndex: 0,
  scrollProgress: 0,
  cursorLabel: ''
};

/* ==========================================================================
   THREE.JS RENDERER & PBR ENVIRONMENT
   ========================================================================== */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !state.lite,
  powerPreference: 'high-performance',
  alpha: false
});
renderer.setClearColor(0x050505, 1);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.lite ? 1.4 : 2.0));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = !state.lite;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const texLoader = new THREE.TextureLoader();

const mainScene = new THREE.Scene();
mainScene.background = new THREE.Color(0x050505);
mainScene.fog = new THREE.FogExp2(0x050505, 0.048);
mainScene.environment = envTex;

const mainCamera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 70);
const baseCamPos = new THREE.Vector3(0, 1.35, window.innerWidth < 900 ? 13.8 : 10.6);
mainCamera.position.copy(baseCamPos);
mainCamera.lookAt(window.innerWidth >= 960 ? 1.05 : 0, window.innerWidth >= 960 ? -0.35 : -0.65, 0);

/* Lighting tuned to mirror hero-bg & floating-objects silver-blue studio tone */
const ambient = new THREE.AmbientLight(0x1f2b42, 0.55);
mainScene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xf0f6ff, 2.35);
keyLight.position.set(5.5, 9, 6);
keyLight.castShadow = !state.lite;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 26;
keyLight.shadow.camera.left = -9;
keyLight.shadow.camera.right = 9;
keyLight.shadow.camera.top = 7;
keyLight.shadow.camera.bottom = -7;
keyLight.shadow.bias = -0.0005;
mainScene.add(keyLight);

const blueRim = new THREE.PointLight(0x4796ff, 38, 24, 1.45);
blueRim.position.set(5.2, 2.6, 2.4);
mainScene.add(blueRim);

const iceRim = new THREE.PointLight(0xb9d8ff, 22, 22, 1.5);
iceRim.position.set(-4.8, 1.8, -1.8);
mainScene.add(iceRim);

/* ==========================================================================
   3D HERO ENVIRONMENT BACKDROP (User's hero-bg.webp placed in real 3D depth)
   ========================================================================== */
const heroBgTex = texLoader.load('./assets/hero-bg.webp');
heroBgTex.colorSpace = THREE.SRGBColorSpace;
const heroBgGeo = new THREE.PlaneGeometry(34, 19.125);
const heroBgMat = new THREE.MeshBasicMaterial({
  map: heroBgTex,
  transparent: true,
  opacity: 0.72,
  fog: false,
  depthWrite: false
});
const heroBgPlane = new THREE.Mesh(heroBgGeo, heroBgMat);
heroBgPlane.position.set(0, 0.3, -9.2);
mainScene.add(heroBgPlane);

function fitHeroBgPlane() {
  const dist = Math.abs(mainCamera.position.z - heroBgPlane.position.z);
  const vFov = THREE.MathUtils.degToRad(mainCamera.fov);
  const viewH = 2 * Math.tan(vFov / 2) * dist;
  const viewW = viewH * mainCamera.aspect;
  const imgAspect = 16 / 9;
  const targetW = Math.max(viewW * 1.12, viewH * imgAspect * 1.12);
  const targetH = targetW / imgAspect;
  heroBgPlane.scale.set(targetW / 34, targetH / 19.125, 1);
}
fitHeroBgPlane();

/* Deep Obsidian Floor (melts seamlessly into #050505) */
const FLOOR_Y = -2.25;
const floorGeo = new THREE.PlaneGeometry(38, 28);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x030406,
  roughness: 0.94,
  metalness: 0.12,
  envMapIntensity: 0.16,
  transparent: true,
  opacity: 0.88
});
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.position.y = FLOOR_Y;
floorMesh.receiveShadow = true;
mainScene.add(floorMesh);

// Architectural precision ring on the floor
const ringGeo = new THREE.RingGeometry(4.05, 4.1, 80);
const ringMat = new THREE.MeshBasicMaterial({
  color: 0x5ca4ff,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide
});
const arenaRing = new THREE.Mesh(ringGeo, ringMat);
arenaRing.rotation.x = -Math.PI / 2;
arenaRing.position.set(window.innerWidth >= 960 ? 2.15 : 0, FLOOR_Y + 0.014, -0.2);
mainScene.add(arenaRing);

/* Ambient floating dust depth */
const ambientDustCount = state.lite ? 200 : 480;
const dustPositions = new Float32Array(ambientDustCount * 3);
for (let i = 0; i < ambientDustCount; i++) {
  dustPositions[i * 3] = (Math.random() - 0.5) * 26;
  dustPositions[i * 3 + 1] = Math.random() * 11 - 2.0;
  dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMat = new THREE.PointsMaterial({
  color: 0xc2ddff,
  size: 0.042,
  transparent: true,
  opacity: 0.45,
  depthWrite: false
});
const ambientDust = new THREE.Points(dustGeo, dustMat);
mainScene.add(ambientDust);

/* ==========================================================================
   SAND-LIKE PARTICLE FIELD (Silver + Ice-Blue Crystalline Silica Grains)
   ========================================================================== */
const GRID_W = 32;
const GRID_D = 20;
const SAND_X_MIN = -6.8;
const SAND_X_MAX = 7.2;
const SAND_Z_MIN = -4.2;
const SAND_Z_MAX = 4.2;

let sandCount = state.lite ? 900 : 2600;
let sandPoints = null;
let sandPos = null;
let sandVel = null;
let sandRest = null;
const heightGrid = new Float32Array(GRID_W * GRID_D);

const sandVertexShader = `
  attribute float aSize;
  attribute float aMix;
  attribute float aSpeed;
  varying float vMix;
  varying float vSpeed;
  void main() {
    vMix = aMix;
    vSpeed = aSpeed;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp((aSize + aSpeed * 1.45) * (185.0 / -mvPos.z), 1.5, 11.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const sandFragmentShader = `
  varying float vMix;
  varying float vSpeed;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.06, d) * (0.72 + min(vSpeed * 0.25, 0.28));
    vec3 cObsidian = vec3(0.42, 0.50, 0.64);
    vec3 cIceBlue  = vec3(0.32, 0.64, 1.0);
    vec3 cSilver   = vec3(0.84, 0.91, 1.0);
    vec3 col = mix(cObsidian, cIceBlue, smoothstep(0.2, 0.72, vMix));
    col = mix(col, cSilver, smoothstep(0.76, 1.0, vMix) + min(vSpeed * 0.16, 0.38));
    gl_FragColor = vec4(col, alpha);
  }
`;

function cellIndex(x, z) {
  const gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(((x - SAND_X_MIN) / (SAND_X_MAX - SAND_X_MIN)) * GRID_W)));
  const gz = Math.max(0, Math.min(GRID_D - 1, Math.floor(((z - SAND_Z_MIN) / (SAND_Z_MAX - SAND_Z_MIN)) * GRID_D)));
  return gz * GRID_W + gx;
}

function buildSandField() {
  if (sandPoints) {
    mainScene.remove(sandPoints);
    sandPoints.geometry.dispose();
  }
  sandCount = state.lite ? 900 : 2600;
  heightGrid.fill(0);
  sandPos = new Float32Array(sandCount * 3);
  sandVel = new Float32Array(sandCount * 3);
  sandRest = new Uint8Array(sandCount);
  const sizes = new Float32Array(sandCount);
  const mixes = new Float32Array(sandCount);
  const speeds = new Float32Array(sandCount);

  for (let i = 0; i < sandCount; i++) {
    const spreadBias = window.innerWidth >= 960 ? 1.25 : 0;
    const x = spreadBias + (Math.random() - 0.5) * 11.4;
    const z = (Math.random() - 0.5) * 7.2 - 0.15;
    const idx = cellIndex(x, z);
    const dune = Math.sin(x * 0.7) * 0.065 + Math.cos(z * 0.9) * 0.055;
    const y = FLOOR_Y + 0.03 + Math.max(0, dune) + Math.random() * 0.055;
    sandPos[i * 3] = Math.max(SAND_X_MIN, Math.min(SAND_X_MAX, x));
    sandPos[i * 3 + 1] = y;
    sandPos[i * 3 + 2] = Math.max(SAND_Z_MIN, Math.min(SAND_Z_MAX, z));
    heightGrid[idx] = Math.min(0.45, heightGrid[idx] + 0.008);
    sandRest[i] = 1;
    sizes[i] = 0.085 + Math.random() * 0.135;
    mixes[i] = Math.random();
    speeds[i] = 0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(sandPos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aMix', new THREE.BufferAttribute(mixes, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: sandVertexShader,
    fragmentShader: sandFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  sandPoints = new THREE.Points(geo, mat);
  mainScene.add(sandPoints);
  if (telemetryParticles) telemetryParticles.textContent = String(sandCount);
}
buildSandField();

function impulseSandAt(cx, cz, radius = 1.65, force = 4.0, upward = 2.8) {
  if (!sandPos) return;
  const r2 = radius * radius;
  for (let i = 0; i < sandCount; i++) {
    const ix = i * 3;
    const dx = sandPos[ix] - cx;
    const dz = sandPos[ix + 2] - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < r2 && d2 > 0.0001) {
      const dist = Math.sqrt(d2);
      const falloff = 1 - dist / radius;
      const nx = dx / dist;
      const nz = dz / dist;
      sandVel[ix] += nx * force * falloff + (Math.random() - 0.5) * 0.7;
      sandVel[ix + 1] += upward * falloff + Math.random() * 0.9;
      sandVel[ix + 2] += nz * force * falloff + (Math.random() - 0.5) * 0.7;
      sandRest[i] = 0;
    }
  }
}

function stepSand(dt) {
  if (!sandPoints || !sandPos) return;
  const gravity = state.gravityOn ? -9.8 : -0.5;
  const posAttr = sandPoints.geometry.getAttribute('position');
  const spdAttr = sandPoints.geometry.getAttribute('aSpeed');
  const speeds = spdAttr.array;

  for (let g = 0; g < heightGrid.length; g++) {
    heightGrid[g] *= 0.996;
  }

  let dirty = false;
  for (let i = 0; i < sandCount; i++) {
    const ix = i * 3;
    let vx = sandVel[ix];
    let vy = sandVel[ix + 1];
    let vz = sandVel[ix + 2];

    if (sandRest[i] && Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 0.01) {
      if (speeds[i] > 0.01) {
        speeds[i] *= 0.85;
        dirty = true;
      }
      continue;
    }

    dirty = true;
    vy += gravity * dt;
    vx *= 0.965;
    vz *= 0.965;

    let x = sandPos[ix] + vx * dt;
    let y = sandPos[ix + 1] + vy * dt;
    let z = sandPos[ix + 2] + vz * dt;

    if (x < SAND_X_MIN) { x = SAND_X_MIN; vx = -vx * 0.45; }
    if (x > SAND_X_MAX) { x = SAND_X_MAX; vx = -vx * 0.45; }
    if (z < SAND_Z_MIN) { z = SAND_Z_MIN; vz = -vz * 0.45; }
    if (z > SAND_Z_MAX) { z = SAND_Z_MAX; vz = -vz * 0.45; }

    const idx = cellIndex(x, z);
    const groundY = FLOOR_Y + 0.03 + heightGrid[idx];

    if (y <= groundY) {
      y = groundY;
      if (Math.abs(vy) > 0.45) {
        vy = -vy * 0.24;
        vx *= 0.72;
        vz *= 0.72;
      } else {
        vy = 0;
        vx *= 0.6;
        vz *= 0.6;
        if (Math.abs(vx) + Math.abs(vz) < 0.05) {
          vx = 0; vz = 0;
          sandRest[i] = 1;
          heightGrid[idx] = Math.min(0.42, heightGrid[idx] + 0.018);
        }
      }
    }

    sandPos[ix] = x;
    sandPos[ix + 1] = y;
    sandPos[ix + 2] = z;
    sandVel[ix] = vx;
    sandVel[ix + 1] = vy;
    sandVel[ix + 2] = vz;
    speeds[i] = Math.min(3.0, Math.sqrt(vx * vx + vy * vy + vz * vz));
  }

  if (dirty) {
    posAttr.needsUpdate = true;
    spdAttr.needsUpdate = true;
  }
}

/* ==========================================================================
   RAPIER3D SCULPTURAL PHYSICS OBJECTS (Inspired by floating-objects.webp)
   Chrome spheres, gyro atom rings, glass cubes, wireframe cages, torus knot
   ========================================================================== */
let physicsWorld = null;
const dynamicItems = []; // { mesh, body, kind, prevVy, hitMeshes }
const fragmentItems = [];
let crystalGroup = null;
let crystalHitMesh = null;

const matChrome = new THREE.MeshStandardMaterial({
  color: 0xd8e5f7,
  metalness: 0.96,
  roughness: 0.11,
  envMapIntensity: 1.45
});
const matObsidianChrome = new THREE.MeshStandardMaterial({
  color: 0x161c28,
  metalness: 0.88,
  roughness: 0.18,
  envMapIntensity: 1.25
});
const matCrystalGlass = new THREE.MeshPhysicalMaterial({
  color: 0x7cb8ff,
  metalness: 0.25,
  roughness: 0.06,
  transparent: true,
  opacity: 0.78,
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
  emissive: 0x18489c,
  emissiveIntensity: 0.42
});
const matStarCrystal = new THREE.MeshPhysicalMaterial({
  color: 0x9cd0ff,
  emissive: 0x3b82ff,
  emissiveIntensity: 0.72,
  metalness: 0.35,
  roughness: 0.06,
  clearcoat: 1,
  clearcoatRoughness: 0.04
});
const wireLineMat = new THREE.LineBasicMaterial({
  color: 0xb9d8ff,
  transparent: true,
  opacity: 0.85
});

function createArenaWalls() {
  const floorBody = physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, FLOOR_Y - 0.25, 0));
  physicsWorld.createCollider(RAPIER.ColliderDesc.cuboid(14, 0.25, 10).setRestitution(0.48).setFriction(0.62), floorBody);

  const walls = [
    { pos: [-7.5, 4, 0], half: [0.3, 8, 8] },
    { pos: [7.5, 4, 0], half: [0.3, 8, 8] },
    { pos: [0, 4, -4.6], half: [9, 8, 0.3] },
    { pos: [0, 4, 4.4], half: [9, 8, 0.3] }
  ];
  for (const w of walls) {
    const b = physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...w.pos));
    physicsWorld.createCollider(RAPIER.ColliderDesc.cuboid(...w.half).setRestitution(0.5), b);
  }
}

function updateTelemetry() {
  if (telemetryBodies) {
    telemetryBodies.textContent = String(dynamicItems.length + fragmentItems.length + (state.crystalIntact ? 1 : 0));
  }
}

function tagInteractiveTree(obj, ref) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData.isDraggable = true;
      child.userData.itemRef = ref;
      child.castShadow = !state.lite;
      child.receiveShadow = true;
    }
  });
}

function spawnPhysicsObject(kind = 'auto', pos = null) {
  if (!physicsWorld) return;
  const maxBodies = state.lite ? 14 : 26;
  if (dynamicItems.length >= maxBodies) {
    const oldest = dynamicItems.shift();
    mainScene.remove(oldest.mesh);
    physicsWorld.removeRigidBody(oldest.body);
  }

  const kinds = ['gyro', 'wire-ico', 'crystal-cube', 'chrome-sphere', 'torus-knot', 'obsidian-cube'];
  const pick = kind === 'auto' ? kinds[Math.floor(Math.random() * kinds.length)] : kind;

  const isDesktop = window.innerWidth >= 960;
  const spawnX = pos ? pos.x : (isDesktop ? 0.8 + Math.random() * 4.4 : (Math.random() - 0.5) * 4.2);
  const spawnY = pos ? pos.y : 2.5 + Math.random() * 2.2;
  const spawnZ = pos ? pos.z : (Math.random() - 0.5) * 2.8;

  let root, colliderDesc;
  if (pick === 'gyro') {
    // Interlocking chrome gyroscope atom rings around glass core!
    root = new THREE.Group();
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 16, 40), matChrome);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 16, 40), matChrome);
    r2.rotation.y = Math.PI / 2;
    r2.rotation.x = 0.55;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 20), matCrystalGlass);
    root.add(r1, r2, core);
    colliderDesc = RAPIER.ColliderDesc.ball(0.6).setRestitution(0.64).setFriction(0.3).setDensity(1.1);
  } else if (pick === 'wire-ico') {
    root = new THREE.Group();
    const icoGeo = new THREE.IcosahedronGeometry(0.54, 0);
    const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), matObsidianChrome);
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(icoGeo), wireLineMat);
    root.add(inner, wire);
    colliderDesc = RAPIER.ColliderDesc.ball(0.52).setRestitution(0.56).setFriction(0.4).setDensity(0.95);
  } else if (pick === 'torus-knot') {
    root = new THREE.Mesh(new THREE.TorusKnotGeometry(0.36, 0.11, 64, 12, 2, 3), matChrome);
    colliderDesc = RAPIER.ColliderDesc.ball(0.52).setRestitution(0.62).setFriction(0.35).setDensity(1.15);
  } else if (pick === 'chrome-sphere') {
    const r = 0.44 + Math.random() * 0.12;
    root = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 28), matChrome);
    colliderDesc = RAPIER.ColliderDesc.ball(r).setRestitution(0.72).setFriction(0.25).setDensity(1.3);
  } else if (pick === 'crystal-cube') {
    const s = 0.68;
    root = new THREE.Group();
    const cube = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 2, 0.05), matCrystalGlass);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s + 0.01, s + 0.01, s + 0.01)), wireLineMat);
    root.add(cube, edges);
    colliderDesc = RAPIER.ColliderDesc.cuboid(s / 2, s / 2, s / 2).setRestitution(0.5).setFriction(0.45).setDensity(1.0);
  } else {
    const s = 0.72;
    root = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 2, 0.07), matObsidianChrome);
    colliderDesc = RAPIER.ColliderDesc.cuboid(s / 2, s / 2, s / 2).setRestitution(0.46).setFriction(0.56).setDensity(1.35);
  }

  mainScene.add(root);

  const body = physicsWorld.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnX, spawnY, spawnZ)
      .setLinearDamping(0.16)
      .setAngularDamping(0.24)
  );
  body.setAngvel({ x: (Math.random() - 0.5) * 2.4, y: (Math.random() - 0.5) * 2.4, z: (Math.random() - 0.5) * 2.4 }, true);
  physicsWorld.createCollider(colliderDesc, body);

  const ref = { mesh: root, body, kind: pick, prevVy: 0 };
  tagInteractiveTree(root, ref);
  dynamicItems.push(ref);
  updateTelemetry();
}

function buildCrystal() {
  if (crystalGroup) mainScene.remove(crystalGroup);
  crystalGroup = new THREE.Group();
  const isDesktop = window.innerWidth >= 960;
  crystalGroup.position.set(isDesktop ? 2.6 : 0, 0.65, 0.55);

  // Double-intersecting star crystal matching floating-objects.webp!
  const octA = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), matStarCrystal);
  const octB = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), matStarCrystal);
  octB.rotation.set(Math.PI / 4, Math.PI / 4, 0);
  crystalHitMesh = octA;
  octA.userData.isCrystal = true;
  octB.userData.isCrystal = true;

  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.032, 12, 48), matChrome);
  halo.rotation.x = Math.PI / 2.6;

  const cage = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.12, 0)),
    new THREE.LineBasicMaterial({ color: 0x8ec5ff, transparent: true, opacity: 0.42 })
  );

  crystalGroup.add(octA, octB, halo, cage);
  mainScene.add(crystalGroup);
  state.crystalIntact = true;
  updateShatterLabel();
  updateTelemetry();
}

function clearFragments() {
  for (const f of fragmentItems) {
    mainScene.remove(f.mesh);
    f.mesh.geometry.dispose();
    if (physicsWorld) physicsWorld.removeRigidBody(f.body);
  }
  fragmentItems.length = 0;
}

function updateShatterLabel() {
  const lbl = document.getElementById('hud-shatter-label');
  if (lbl) lbl.textContent = state.crystalIntact ? 'Shatter' : 'Rebuild';
}

function shatterCrystal() {
  if (!physicsWorld || !state.crystalIntact || !crystalGroup) {
    if (!state.crystalIntact) {
      clearFragments();
      buildCrystal();
      toast('Star crystal rebuilt — click it to shatter again.');
    }
    return;
  }

  const origin = crystalGroup.position.clone();
  mainScene.remove(crystalGroup);
  state.crystalIntact = false;
  updateShatterLabel();

  const fragCount = state.lite ? 16 : 32;
  for (let i = 0; i < fragCount; i++) {
    const sx = 0.14 + Math.random() * 0.24;
    const geo = i % 3 === 0
      ? new THREE.OctahedronGeometry(sx * 0.9, 0)
      : i % 2 === 0
        ? new THREE.TetrahedronGeometry(sx, 0)
        : new THREE.BoxGeometry(sx, sx * 1.2, sx * 0.7);
    const mat = i % 4 === 0 ? matChrome : matStarCrystal;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !state.lite;
    mesh.receiveShadow = true;

    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.85 - 0.05, Math.random() - 0.5).normalize();
    const off = dir.clone().multiplyScalar(0.16 + Math.random() * 0.42);
    mainScene.add(mesh);

    const body = physicsWorld.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(origin.x + off.x, origin.y + off.y, origin.z + off.z)
        .setLinearDamping(0.14)
        .setAngularDamping(0.18)
    );
    physicsWorld.createCollider(
      RAPIER.ColliderDesc.cuboid(sx * 0.42, sx * 0.42, sx * 0.42).setRestitution(0.58).setFriction(0.38),
      body
    );

    const speed = 4.2 + Math.random() * 6.8;
    body.setLinvel({ x: dir.x * speed, y: Math.abs(dir.y) * speed + 2.4, z: dir.z * speed }, true);
    body.setAngvel({ x: (Math.random() - 0.5) * 16, y: (Math.random() - 0.5) * 16, z: (Math.random() - 0.5) * 16 }, true);

    fragmentItems.push({ mesh, body });
  }

  impulseSandAt(origin.x, origin.z, 4.0, 7.6, 5.2);
  updateTelemetry();
  toast('Star crystal shattered into real physics fragments!');
}

function seedInitialObjects() {
  const isDesktop = window.innerWidth >= 960;
  const presets = isDesktop
    ? [
        { kind: 'gyro', pos: { x: 1.0, y: 1.6, z: 0.1 } },
        { kind: 'chrome-sphere', pos: { x: 4.3, y: 2.2, z: -0.3 } },
        { kind: 'crystal-cube', pos: { x: 2.0, y: 3.1, z: -1.1 } },
        { kind: 'wire-ico', pos: { x: 4.7, y: 0.7, z: 0.7 } },
        { kind: 'torus-knot', pos: { x: 0.9, y: -0.2, z: -0.9 } },
        { kind: 'chrome-sphere', pos: { x: 3.2, y: -0.9, z: 1.1 } },
        { kind: 'obsidian-cube', pos: { x: 5.1, y: 2.8, z: -0.2 } },
        { kind: 'crystal-cube', pos: { x: 2.6, y: -1.0, z: -1.5 } }
      ]
    : [
        { kind: 'gyro', pos: { x: -1.2, y: 1.8, z: 0.2 } },
        { kind: 'chrome-sphere', pos: { x: 1.35, y: 2.4, z: -0.2 } },
        { kind: 'crystal-cube', pos: { x: 0.2, y: 3.2, z: -0.6 } },
        { kind: 'wire-ico', pos: { x: -0.7, y: -0.9, z: 0.8 } }
      ];

  const count = state.lite ? Math.min(6, presets.length) : presets.length;
  for (let i = 0; i < count; i++) {
    spawnPhysicsObject(presets[i].kind, presets[i].pos);
  }
}

function resetPlayground() {
  if (!physicsWorld) return;
  for (const item of dynamicItems) {
    mainScene.remove(item.mesh);
    physicsWorld.removeRigidBody(item.body);
  }
  dynamicItems.length = 0;
  clearFragments();
  buildSandField();
  seedInitialObjects();
  buildCrystal();
  toast('Playground reset.');
}

/* ==========================================================================
   INTERACTIVE 3D SKILLS SCENE (Metallic brushed tech cubes + orbital rings)
   ========================================================================== */
const skillsScene = new THREE.Scene();
skillsScene.environment = envTex;
const skillsCamera = new THREE.PerspectiveCamera(40, 2.2, 0.1, 40);
skillsCamera.position.set(0, 0.35, 9.0);

skillsScene.add(new THREE.AmbientLight(0x3a4c70, 0.9));
const skKey = new THREE.DirectionalLight(0xffffff, 2.4);
skKey.position.set(4, 6, 7);
skillsScene.add(skKey);
const skRim = new THREE.PointLight(0x5ca4ff, 22, 18);
skRim.position.set(-4, 2, 4);
skillsScene.add(skRim);

const skillsOrbitGroup = new THREE.Group();
skillsScene.add(skillsOrbitGroup);

const skillCubes = [];
let skillCarouselAngle = 0;
let skillTargetAngle = 0;
let skillDragVel = 0;
let isDraggingSkills = false;
let skillLastX = 0;
let skillPointerDownX = 0;
let skillPointerDownY = 0;

function makeSkillTexture(skill) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Brushed dark metallic plate matching skills-ref.webp
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 512);
  baseGrad.addColorStop(0, '#131926');
  baseGrad.addColorStop(0.5, '#090c14');
  baseGrad.addColorStop(1, '#101622');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle metallic highlight glow
  const g = ctx.createRadialGradient(256, 200, 12, 256, 256, 290);
  g.addColorStop(0, `${skill.accent}52`);
  g.addColorStop(1, 'rgba(9, 13, 22, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Double metallic bevel frame
  ctx.strokeStyle = `${skill.accent}bb`;
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, 428, 428);

  // Monogram
  ctx.font = '700 132px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fbff';
  ctx.fillText(skill.short, 256, 226);

  // Accent bar
  ctx.fillStyle = skill.accent;
  ctx.fillRect(196, 312, 120, 7);

  // Technology label
  ctx.font = '600 32px "Inter", system-ui, sans-serif';
  ctx.fillStyle = skill.accent;
  const words = skill.title.split(' ');
  if (words.length >= 2 && skill.title.length > 14) {
    ctx.fillText(words.slice(0, -1).join(' '), 256, 368);
    ctx.fillText(words[words.length - 1], 256, 408);
  } else {
    ctx.fillText(skill.title, 256, 380);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const skillCubeGeo = new RoundedBoxGeometry(1.5, 1.5, 1.5, 3, 0.14);
const skillRingGeo = new THREE.TorusGeometry(1.18, 0.028, 12, 56);
const skillRadius = 3.35;

SKILLS_DATA.forEach((skill, i) => {
  const angle = (i / SKILLS_DATA.length) * Math.PI * 2;
  const tex = makeSkillTexture(skill);
  const group = new THREE.Group();
  const cube = new THREE.Mesh(
    skillCubeGeo,
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.22, metalness: 0.5 })
  );
  const ring = new THREE.Mesh(
    skillRingGeo,
    new THREE.MeshStandardMaterial({ color: skill.accent, emissive: skill.accent, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.18 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.98;
  cube.userData.skillIndex = i;
  group.add(cube, ring);
  group.position.set(Math.sin(angle) * skillRadius, 0, Math.cos(angle) * skillRadius);
  group.lookAt(0, 0, 0);
  group.rotateY(Math.PI);
  group.userData.skillIndex = i;
  group.userData.ring = ring;
  skillsOrbitGroup.add(group);
  skillCubes.push(group);
});

function focusSkill(index) {
  const safe = ((index % SKILLS_DATA.length) + SKILLS_DATA.length) % SKILLS_DATA.length;
  state.activeSkillIndex = safe;
  skillTargetAngle = -(safe / SKILLS_DATA.length) * Math.PI * 2;
  skillDragVel = 0;
  window.dispatchEvent(new CustomEvent('arif:skillchange', { detail: { index: safe, skill: SKILLS_DATA[safe] } }));
}

/* ==========================================================================
   POINTER INTERACTION: DRAG, THROW, SHATTER, SAND & SKILLS ORBIT
   ========================================================================== */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const dragPlane = new THREE.Plane();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR_Y);
const planeHit = new THREE.Vector3();
const mouseTargetCam = new THREE.Vector2(0, 0);

let draggedItem = null;
let dragOffset = new THREE.Vector3();
let lastDragPos = new THREE.Vector3();
let smoothDragVel = new THREE.Vector3();
let isBrushingSand = false;

function setNDC(clientX, clientY) {
  ndc.x = (clientX / window.innerWidth) * 2 - 1;
  ndc.y = -(clientY / window.innerHeight) * 2 + 1;
}

function setCursorLabel(lbl) {
  if (state.cursorLabel !== lbl) {
    state.cursorLabel = lbl;
    window.dispatchEvent(new CustomEvent('arif:cursorlabel', { detail: lbl }));
  }
}

function getAllDraggableMeshes() {
  const list = [];
  for (const item of dynamicItems) {
    item.mesh.traverse((c) => { if (c.isMesh && c.userData.isDraggable) list.push(c); });
  }
  return list;
}

function getCrystalMeshes() {
  const list = [];
  if (crystalGroup) {
    crystalGroup.traverse((c) => { if (c.isMesh && c.userData.isCrystal) list.push(c); });
  }
  return list;
}

function onPointerDown(e) {
  if (state.paused) return;
  if (e.target.closest('a, button, input, select, textarea, .playground-hud, .floating-nav, .project-dialog, .brief-form, .skills-inspector')) {
    return;
  }

  if (skillsViewportEl && e.target.closest('#skills-3d-viewport')) {
    isDraggingSkills = true;
    skillLastX = e.clientX;
    skillPointerDownX = e.clientX;
    skillPointerDownY = e.clientY;
    skillDragVel = 0;
    return;
  }

  const allowFullDrag = !isCoarsePointer || state.mobileSandbox || state.mode === 'sand';
  setNDC(e.clientX, e.clientY);
  raycaster.setFromCamera(ndc, mainCamera);

  if (state.crystalIntact && crystalGroup) {
    if (raycaster.intersectObjects(getCrystalMeshes(), false).length > 0) {
      shatterCrystal();
      return;
    }
  }

  if (!allowFullDrag) return;

  if (state.mode === 'sand') {
    isBrushingSand = true;
    if (raycaster.ray.intersectPlane(floorPlane, planeHit)) {
      impulseSandAt(planeHit.x, planeHit.z, 2.0, 4.6, 3.0);
    }
    return;
  }

  const hits = raycaster.intersectObjects(getAllDraggableMeshes(), false);
  if (hits.length > 0 && physicsWorld) {
    const item = hits[0].object.userData.itemRef;
    if (item) {
      draggedItem = item;
      const camDir = new THREE.Vector3();
      mainCamera.getWorldDirection(camDir);
      dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), hits[0].point);
      const t = item.body.translation();
      dragOffset.set(t.x - hits[0].point.x, t.y - hits[0].point.y, t.z - hits[0].point.z);
      lastDragPos.set(t.x, t.y, t.z);
      smoothDragVel.set(0, 0, 0);
      item.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
      setCursorLabel('THROW');
      return;
    }
  }

  if (raycaster.ray.intersectPlane(floorPlane, planeHit)) {
    isBrushingSand = true;
    impulseSandAt(planeHit.x, planeHit.z, 1.75, 4.0, 2.6);
  }
}

function onPointerMove(e) {
  mouseTargetCam.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseTargetCam.y = (e.clientY / window.innerHeight) * 2 - 1;

  if (isDraggingSkills) {
    const dx = e.clientX - skillLastX;
    skillLastX = e.clientX;
    skillCarouselAngle += dx * 0.0085;
    skillTargetAngle = skillCarouselAngle;
    skillDragVel = dx * 0.0085;
    return;
  }

  if (state.paused) return;

  setNDC(e.clientX, e.clientY);
  raycaster.setFromCamera(ndc, mainCamera);

  if (draggedItem && physicsWorld) {
    if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
      const nx = Math.max(-6.8, Math.min(6.8, planeHit.x + dragOffset.x));
      const ny = Math.max(FLOOR_Y + 0.55, Math.min(5.2, planeHit.y + dragOffset.y));
      const nz = Math.max(-3.8, Math.min(3.5, planeHit.z + dragOffset.z));
      draggedItem.body.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
      smoothDragVel.lerp(new THREE.Vector3((nx - lastDragPos.x) * 32, (ny - lastDragPos.y) * 32, (nz - lastDragPos.z) * 32), 0.35);
      lastDragPos.set(nx, ny, nz);
    }
    return;
  }

  if ((isBrushingSand || (!isCoarsePointer && state.scrollProgress < 0.16 && state.mode === 'sand')) &&
      raycaster.ray.intersectPlane(floorPlane, planeHit)) {
    impulseSandAt(planeHit.x, planeHit.z, state.mode === 'sand' ? 1.85 : 1.3, state.mode === 'sand' ? 4.0 : 1.8, state.mode === 'sand' ? 2.6 : 1.0);
  }

  if (!isCoarsePointer) {
    if (e.target.closest('a, button, .glass-panel, .tilt-card, .playground-hud, .floating-nav, .project-dialog, .skills-inspector')) {
      setCursorLabel('');
    } else if (e.target.closest('#skills-3d-viewport')) {
      setCursorLabel('SPIN 3D');
    } else if (state.crystalIntact && crystalGroup && raycaster.intersectObjects(getCrystalMeshes(), false).length > 0) {
      setCursorLabel('SHATTER');
    } else if (state.mode === 'sand') {
      setCursorLabel('SAND');
    } else if (dynamicItems.length && raycaster.intersectObjects(getAllDraggableMeshes(), false).length > 0) {
      setCursorLabel('DRAG');
    } else {
      setCursorLabel('');
    }
  }
}

function onPointerUp(e) {
  if (isDraggingSkills) {
    isDraggingSkills = false;
    const moved = Math.hypot(e.clientX - skillPointerDownX, e.clientY - skillPointerDownY);
    if (moved < 8 && skillsViewportEl) {
      const r = skillsViewportEl.getBoundingClientRect();
      const sx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const sy = -((e.clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera({ x: sx, y: sy }, skillsCamera);
      const targets = skillCubes.map((g) => g.children[0]);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        focusSkill(hits[0].object.userData.skillIndex);
      }
    }
  }

  if (draggedItem && physicsWorld) {
    draggedItem.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    const maxThrow = 14;
    draggedItem.body.setLinvel({
      x: Math.max(-maxThrow, Math.min(maxThrow, smoothDragVel.x)),
      y: Math.max(-maxThrow, Math.min(maxThrow, smoothDragVel.y + 1.1)),
      z: Math.max(-maxThrow, Math.min(maxThrow, smoothDragVel.z))
    }, true);
    draggedItem.body.setAngvel({
      x: (Math.random() - 0.5) * 6,
      y: (Math.random() - 0.5) * 6,
      z: (Math.random() - 0.5) * 6
    }, true);
    draggedItem = null;
    setCursorLabel('');
  }
  isBrushingSand = false;
}

window.addEventListener('pointerdown', onPointerDown, { passive: true });
window.addEventListener('pointermove', onPointerMove, { passive: true });
window.addEventListener('pointerup', onPointerUp, { passive: true });
window.addEventListener('pointercancel', onPointerUp, { passive: true });

/* ==========================================================================
   TOAST, RESIZE & SCROLL
   ========================================================================== */
const toastEl = document.getElementById('live-toast');
let toastTimer;
function toast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('is-shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 3200);
}

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  mainCamera.aspect = w / h;
  baseCamPos.z = w < 900 ? 13.8 : 10.6;
  mainCamera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.lite ? 1.4 : 2.0));
  renderer.setSize(w, h, false);
  arenaRing.position.x = w >= 960 ? 2.15 : 0;
  fitHeroBgPlane();
}
window.addEventListener('resize', onResize, { passive: true });
window.addEventListener('scroll', () => {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  state.scrollProgress = Math.max(0, Math.min(1, window.scrollY / max));
}, { passive: true });

/* ==========================================================================
   MAIN RENDER & PHYSICS LOOP
   ========================================================================== */
const clock = new THREE.Clock();

function renderFrame() {
  requestAnimationFrame(renderFrame);
  if (state.paused || document.hidden) return;

  const dt = Math.min(clock.getDelta(), 0.033);
  const elapsed = clock.elapsedTime;

  if (physicsWorld) {
    physicsWorld.step();
    for (const item of dynamicItems) {
      const t = item.body.translation();
      const r = item.body.rotation();
      const v = item.body.linvel();
      item.mesh.position.set(t.x, t.y, t.z);
      item.mesh.quaternion.set(r.x, r.y, r.z, r.w);

      if (t.y < FLOOR_Y + 0.7 && item.prevVy < -2.6 && v.y > -1.0) {
        impulseSandAt(t.x, t.z, 1.45, Math.min(4.4, Math.abs(item.prevVy) * 0.58), 1.9);
      }
      item.prevVy = v.y;
    }

    for (const f of fragmentItems) {
      const t = f.body.translation();
      const r = f.body.rotation();
      f.mesh.position.set(t.x, t.y, t.z);
      f.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }

  if (state.crystalIntact && crystalGroup && !reducedMotion) {
    crystalGroup.rotation.y += dt * 0.45;
    crystalGroup.rotation.x = Math.sin(elapsed * 0.85) * 0.14;
    crystalGroup.position.y = 0.65 + Math.sin(elapsed * 1.4) * 0.16;
  }

  if (!reducedMotion) {
    ambientDust.rotation.y += dt * 0.016;
    heroBgPlane.position.x = THREE.MathUtils.lerp(heroBgPlane.position.x, -mouseTargetCam.x * 0.45, 0.04);
    heroBgPlane.position.y = THREE.MathUtils.lerp(heroBgPlane.position.y, 0.3 + mouseTargetCam.y * 0.25, 0.04);
  }
  // Fade hero backdrop gracefully as user scrolls past hero into lower sections
  heroBgMat.opacity = Math.max(0.24, 0.76 - state.scrollProgress * 1.6);

  stepSand(dt);

  const parallax = reducedMotion ? 0 : 0.72;
  const targetX = mouseTargetCam.x * parallax;
  const targetY = baseCamPos.y - mouseTargetCam.y * (parallax * 0.45) - state.scrollProgress * 0.85;
  const targetZ = baseCamPos.z + state.scrollProgress * 1.6;
  mainCamera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.055);
  mainCamera.lookAt(window.innerWidth >= 960 ? 1.05 : 0, (window.innerWidth >= 960 ? -0.35 : -0.65) - state.scrollProgress * 0.45, 0);

  const fullW = window.innerWidth;
  const fullH = window.innerHeight;
  renderer.setViewport(0, 0, fullW, fullH);
  renderer.setScissor(0, 0, fullW, fullH);
  renderer.setClearColor(0x050505, 1);
  renderer.render(mainScene, mainCamera);

  // Scissor-rendered 3D metallic skill cubes viewport
  if (skillsViewportEl) {
    const rect = skillsViewportEl.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < fullH && rect.width > 40 && rect.height > 40) {
      if (!isDraggingSkills) {
        if (Math.abs(skillDragVel) > 0.0005) {
          skillCarouselAngle += skillDragVel;
          skillTargetAngle = skillCarouselAngle;
          skillDragVel *= 0.92;
        } else {
          skillCarouselAngle = THREE.MathUtils.lerp(skillCarouselAngle, skillTargetAngle, 0.08);
        }
      }
      skillsOrbitGroup.rotation.y = skillCarouselAngle;

      skillCubes.forEach((group, i) => {
        if (!reducedMotion) {
          group.position.y = Math.sin(elapsed * 1.45 + i * 0.85) * 0.14;
          group.userData.ring.rotation.z += dt * (i === state.activeSkillIndex ? 0.9 : 0.25);
        }
        const activeScale = i === state.activeSkillIndex ? 1.14 : 0.9;
        group.scale.lerp(new THREE.Vector3(activeScale, activeScale, activeScale), 0.1);
        group.userData.ring.visible = i === state.activeSkillIndex;
      });

      const left = Math.max(0, rect.left);
      const bottom = Math.max(0, fullH - rect.bottom);
      skillsCamera.aspect = rect.width / rect.height;
      skillsCamera.position.z = rect.width < 520 ? 11.4 : 8.7;
      skillsCamera.updateProjectionMatrix();

      renderer.setViewport(left, bottom, rect.width, rect.height);
      renderer.setScissor(left, bottom, rect.width, rect.height);
      renderer.setClearColor(0x060a12, 1);
      renderer.clear(true, true, false);
      renderer.render(skillsScene, skillsCamera);
      renderer.setClearColor(0x050505, 1);
    }
  }
}

async function initPhysics() {
  renderFrame();
  try {
    await RAPIER.init();
    physicsWorld = new RAPIER.World({ x: 0, y: state.gravityOn ? -14.0 : 0.0, z: 0 });
    createArenaWalls();
    seedInitialObjects();
    buildCrystal();
    state.ready = true;
    if (statusEl) statusEl.textContent = state.lite ? 'Physics Active (Lite Mode)' : 'Rapier 3D Physics Active';
  } catch (err) {
    console.warn('Rapier physics init warning:', err);
    if (statusEl) statusEl.textContent = '3D Scene Active';
  }
}
initPhysics();

window.ARIF_SCENE = {
  ready: true,
  webgl: true,
  getState: () => ({ ...state }),
  setMode(mode) {
    state.mode = mode === 'sand' ? 'sand' : 'interact';
    toast(state.mode === 'sand' ? 'Sand Brush active — drag across the floor!' : 'Interact mode — drag/throw objects or click crystal.');
  },
  shatterOrRebuild: shatterCrystal,
  dropObject() {
    spawnPhysicsObject('auto');
    toast('Dropped a new 3D sculptural object.');
  },
  toggleGravity() {
    state.gravityOn = !state.gravityOn;
    if (physicsWorld) {
      physicsWorld.gravity = { x: 0, y: state.gravityOn ? -14.0 : 0.0, z: 0 };
      if (!state.gravityOn) {
        dynamicItems.forEach((d) => d.body.setLinvel({ x: (Math.random() - 0.5) * 1.4, y: 1.5 + Math.random() * 1.5, z: (Math.random() - 0.5) * 1.2 }, true));
      }
    }
    toast(state.gravityOn ? 'Gravity enabled.' : 'Zero gravity — floating mode!');
    return state.gravityOn;
  },
  reset: resetPlayground,
  toggleQuality() {
    state.lite = !state.lite;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.lite ? 1.4 : 2.0));
    renderer.shadowMap.enabled = !state.lite;
    keyLight.castShadow = !state.lite;
    buildSandField();
    if (statusEl) statusEl.textContent = state.lite ? 'Physics Active (Lite Mode)' : 'Rapier 3D Physics Active';
    toast(state.lite ? 'Switched to Lite performance mode.' : 'Switched to Full graphics mode.');
    return state.lite;
  },
  togglePause() {
    state.paused = !state.paused;
    if (!state.paused) clock.getDelta();
    toast(state.paused ? '3D scene paused.' : '3D scene resumed.');
    return state.paused;
  },
  setMobileSandbox(active) {
    state.mobileSandbox = Boolean(active);
    document.body.classList.toggle('mobile-sandbox-active', state.mobileSandbox);
    toast(state.mobileSandbox ? '3D Play active — drag, throw & shatter!' : 'Scroll mode restored.');
  },
  focusSkill
};

updateTelemetry();
