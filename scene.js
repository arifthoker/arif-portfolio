import * as THREE from './vendor/three/three.module.js';
import { RoundedBoxGeometry } from './vendor/three/addons/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/three/addons/RoomEnvironment.js';
import RAPIER from './vendor/rapier/rapier.mjs';

/* ==========================================================================
   SHARED DATA — VERIFIED SKILLS (No invented percentages)
   ========================================================================== */
export const SKILLS_DATA = [
  {
    id: 'html5',
    short: 'HTML5',
    title: 'HTML5',
    cat: 'MARKUP & SEMANTICS',
    accent: '#ff6b4a',
    desc: 'Semantic document structure, accessible landmarks, SEO metadata, and modern native elements across every web build.'
  },
  {
    id: 'css3',
    short: 'CSS3',
    title: 'CSS3',
    cat: 'STYLING & LAYOUT',
    accent: '#3882ff',
    desc: 'Custom design systems, Flexbox & Grid architecture, 3D transforms, fluid typography, and smooth motion.'
  },
  {
    id: 'js',
    short: 'JS',
    title: 'JavaScript',
    cat: 'LOGIC & INTERACTION',
    accent: '#f7c948',
    desc: 'Clean client-side logic, DOM interaction, filtering, modals, animations, and interactive 3D/WebGL experiences.'
  },
  {
    id: 'responsive',
    short: 'RWD',
    title: 'Responsive Web Design',
    cat: 'MULTI-DEVICE UI',
    accent: '#38bdf8',
    desc: 'Fluid interfaces tuned carefully for Android phones, iPhones, tablets, laptops, and wide desktop screens.'
  },
  {
    id: 'github',
    short: 'GIT',
    title: 'GitHub',
    cat: 'VERSION CONTROL & HOSTING',
    accent: '#b9c4d6',
    desc: 'Organized repositories, clean commit workflows, branch management, and public deployments via GitHub Pages.'
  },
  {
    id: 'firebase',
    short: 'FB',
    title: 'Firebase',
    cat: 'BACKEND & CLOUD',
    accent: '#ff9d2e',
    desc: 'Cloud services, authentication flows, and real-time database integration for modern web and mobile applications.'
  },
  {
    id: 'android',
    short: 'APK',
    title: 'Android Development',
    cat: 'MOBILE APPLICATIONS',
    accent: '#3ddc84',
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
   THREE.JS RENDERER, MAIN PLAYGROUND SCENE & SKILLS SCISSOR SCENE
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
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = !state.lite;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setScissorTest(true);

// Shared PBR studio environment for crisp metallic & glass reflections
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const mainScene = new THREE.Scene();
mainScene.background = new THREE.Color(0x050505);
mainScene.fog = new THREE.FogExp2(0x050505, 0.062);
mainScene.environment = envTex;

const mainCamera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 60);
const baseCamPos = new THREE.Vector3(0, 1.35, window.innerWidth < 900 ? 13.8 : 10.6);
mainCamera.position.copy(baseCamPos);
mainCamera.lookAt(window.innerWidth >= 960 ? 1.15 : 0, window.innerWidth >= 960 ? -0.35 : -0.9, 0);

/* Lighting */
const ambient = new THREE.AmbientLight(0x1b2438, 0.45);
mainScene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xeef4ff, 2.1);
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

const blueRim = new THREE.PointLight(0x3882ff, 34, 22, 1.5);
blueRim.position.set(4.6, 2.4, 2.2);
mainScene.add(blueRim);

const violetRim = new THREE.PointLight(0x7b6bff, 22, 20, 1.6);
violetRim.position.set(-4.2, 1.4, -2.5);
mainScene.add(violetRim);

/* Floor (deep obsidian matte receiver blending seamlessly into #050505 fog) */
const FLOOR_Y = -2.2;
const floorGeo = new THREE.PlaneGeometry(36, 26);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x030407,
  roughness: 0.94,
  metalness: 0.08,
  envMapIntensity: 0.15
});
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.position.y = FLOOR_Y;
floorMesh.receiveShadow = true;
mainScene.add(floorMesh);

// Subtle concentric arena ring
const ringGeo = new THREE.RingGeometry(4.1, 4.15, 72);
const ringMat = new THREE.MeshBasicMaterial({
  color: 0x3882ff,
  transparent: true,
  opacity: 0.24,
  side: THREE.DoubleSide
});
const arenaRing = new THREE.Mesh(ringGeo, ringMat);
arenaRing.rotation.x = -Math.PI / 2;
arenaRing.position.set(window.innerWidth >= 960 ? 2.1 : 0, FLOOR_Y + 0.012, -0.3);
mainScene.add(arenaRing);

/* ==========================================================================
   FLOATING 3D TYPOGRAPHY MONOLITH (Canvas-textured glass slab in depth)
   ========================================================================== */
function makeMonolithTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle architectural edge glow
  const g = ctx.createRadialGradient(512, 192, 30, 512, 192, 480);
  g.addColorStop(0, 'rgba(56, 130, 255, 0.22)');
  g.addColorStop(0.55, 'rgba(123, 107, 255, 0.06)');
  g.addColorStop(1, 'rgba(7, 10, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  // Border hairline
  ctx.strokeStyle = 'rgba(106, 164, 255, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, c.width - 40, c.height - 40);

  // Crisp giant ARIF typography
  ctx.font = '700 205px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(245, 247, 251, 0.14)';
  ctx.fillText('ARIF', 512, 178);

  ctx.font = '500 28px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = 'rgba(106, 164, 255, 0.6)';
  ctx.fillText('3D INTERACTIVE PLAYGROUND', 512, 294);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const monolithGeo = new RoundedBoxGeometry(5.6, 2.1, 0.16, 3, 0.06);
const monolithTex = makeMonolithTexture();
const monolithMats = [
  new THREE.MeshStandardMaterial({ color: 0x10182a, metalness: 0.85, roughness: 0.25 }),
  new THREE.MeshStandardMaterial({ color: 0x10182a, metalness: 0.85, roughness: 0.25 }),
  new THREE.MeshStandardMaterial({ color: 0x10182a, metalness: 0.85, roughness: 0.25 }),
  new THREE.MeshStandardMaterial({ color: 0x10182a, metalness: 0.85, roughness: 0.25 }),
  new THREE.MeshStandardMaterial({ map: monolithTex, metalness: 0.35, roughness: 0.2, emissive: 0x102248, emissiveIntensity: 0.35 }),
  new THREE.MeshStandardMaterial({ color: 0x0a0e18, metalness: 0.7, roughness: 0.3 })
];
const monolithMesh = new THREE.Mesh(monolithGeo, monolithMats);
monolithMesh.position.set(window.innerWidth >= 960 ? 2.4 : 0, 1.35, -3.6);
mainScene.add(monolithMesh);

/* Floating ambient dust stars (lightweight background depth) */
const ambientDustCount = state.lite ? 220 : 520;
const dustPositions = new Float32Array(ambientDustCount * 3);
for (let i = 0; i < ambientDustCount; i++) {
  dustPositions[i * 3] = (Math.random() - 0.5) * 26;
  dustPositions[i * 3 + 1] = Math.random() * 11 - 2.2;
  dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dustMat = new THREE.PointsMaterial({
  color: 0x8bb8ff,
  size: 0.045,
  transparent: true,
  opacity: 0.48,
  depthWrite: false
});
const ambientDust = new THREE.Points(dustGeo, dustMat);
mainScene.add(ambientDust);

/* ==========================================================================
   SAND-LIKE PARTICLE FIELD (Custom GLSL Shader + Gravity + Accumulation)
   ========================================================================== */
const GRID_W = 32;
const GRID_D = 20;
const SAND_X_MIN = -6.8;
const SAND_X_MAX = 7.2;
const SAND_Z_MIN = -4.2;
const SAND_Z_MAX = 4.2;

let sandCount = state.lite ? 850 : 2400;
let sandPoints = null;
let sandPos = null;
let sandVel = null;
let sandRest = null;
const heightGrid = new Float32Array(GRID_W * GRID_D);

const sandVertexShader = `
  attribute float aSize;
  attribute float aMix;
  varying float vMix;
  varying float vSpeed;
  attribute float aSpeed;
  void main() {
    vMix = aMix;
    vSpeed = aSpeed;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp((aSize + aSpeed * 1.4) * (180.0 / -mvPos.z), 1.6, 11.0);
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
    float alpha = smoothstep(0.5, 0.08, d) * (0.68 + min(vSpeed * 0.25, 0.32));
    vec3 cDark = vec3(0.42, 0.52, 0.72);
    vec3 cBlue = vec3(0.24, 0.55, 1.0);
    vec3 cViolet = vec3(0.55, 0.45, 1.0);
    vec3 col = mix(cDark, cBlue, smoothstep(0.15, 0.78, vMix));
    col = mix(col, cViolet, smoothstep(0.75, 1.0, vMix) * 0.7 + min(vSpeed * 0.12, 0.35));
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
  sandCount = state.lite ? 850 : 2400;
  heightGrid.fill(0);
  sandPos = new Float32Array(sandCount * 3);
  sandVel = new Float32Array(sandCount * 3);
  sandRest = new Uint8Array(sandCount);
  const sizes = new Float32Array(sandCount);
  const mixes = new Float32Array(sandCount);
  const speeds = new Float32Array(sandCount);

  for (let i = 0; i < sandCount; i++) {
    const spreadBias = window.innerWidth >= 960 ? 1.15 : 0;
    const x = spreadBias + (Math.random() - 0.5) * 11.4;
    const z = (Math.random() - 0.5) * 7.2 - 0.2;
    const idx = cellIndex(x, z);
    const dune = Math.sin(x * 0.65) * 0.06 + Math.cos(z * 0.85) * 0.05;
    const y = FLOOR_Y + 0.03 + Math.max(0, dune) + Math.random() * 0.06;
    sandPos[i * 3] = Math.max(SAND_X_MIN, Math.min(SAND_X_MAX, x));
    sandPos[i * 3 + 1] = y;
    sandPos[i * 3 + 2] = Math.max(SAND_Z_MIN, Math.min(SAND_Z_MAX, z));
    heightGrid[idx] = Math.min(0.45, heightGrid[idx] + 0.008);
    sandRest[i] = 1;
    sizes[i] = 0.09 + Math.random() * 0.14;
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

function impulseSandAt(cx, cz, radius = 1.6, force = 3.8, upward = 2.6) {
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
      sandVel[ix + 1] += (upward * falloff + Math.random() * 0.9);
      sandVel[ix + 2] += nz * force * falloff + (Math.random() - 0.5) * 0.7;
      sandRest[i] = 0;
    }
  }
}

function stepSand(dt) {
  if (!sandPoints || !sandPos) return;
  const gravity = state.gravityOn ? -9.5 : -0.6;
  const posAttr = sandPoints.geometry.getAttribute('position');
  const spdAttr = sandPoints.geometry.getAttribute('aSpeed');
  const speeds = spdAttr.array;

  // Slowly settle height grid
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
        vy = -vy * 0.22;
        vx *= 0.72;
        vz *= 0.72;
      } else {
        vy = 0;
        vx *= 0.6;
        vz *= 0.6;
        if (Math.abs(vx) + Math.abs(vz) < 0.05) {
          vx = 0; vz = 0;
          sandRest[i] = 1;
          heightGrid[idx] = Math.min(0.42, heightGrid[idx] + 0.016);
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
   RAPIER3D PHYSICS WORLD & INTERACTIVE OBJECTS
   ========================================================================== */
let physicsWorld = null;
const dynamicItems = []; // { mesh, body, kind, lastY }
const fragmentItems = []; // { mesh, body }
let crystalGroup = null;
let crystalHitMesh = null;

// Shared PBR materials
const matObsidian = new THREE.MeshStandardMaterial({
  color: 0x101520,
  metalness: 0.78,
  roughness: 0.22
});
const matChrome = new THREE.MeshStandardMaterial({
  color: 0xc8d8f0,
  metalness: 0.94,
  roughness: 0.14
});
const matBlueGlass = new THREE.MeshPhysicalMaterial({
  color: 0x2c78ff,
  metalness: 0.28,
  roughness: 0.1,
  transparent: true,
  opacity: 0.82,
  clearcoat: 1.0,
  clearcoatRoughness: 0.06,
  emissive: 0x123a8c,
  emissiveIntensity: 0.55
});
const matVioletNode = new THREE.MeshStandardMaterial({
  color: 0x6f5dff,
  metalness: 0.45,
  roughness: 0.22,
  emissive: 0x2e1f8c,
  emissiveIntensity: 0.42
});
const matCrystal = new THREE.MeshPhysicalMaterial({
  color: 0x5ca4ff,
  emissive: 0x3b6bff,
  emissiveIntensity: 0.75,
  roughness: 0.08,
  metalness: 0.2,
  clearcoat: 1,
  clearcoatRoughness: 0.05
});

function createArenaWalls() {
  // Ground
  const floorBody = physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, FLOOR_Y - 0.25, 0));
  physicsWorld.createCollider(RAPIER.ColliderDesc.cuboid(14, 0.25, 10).setRestitution(0.45).setFriction(0.65), floorBody);

  // Containment walls so tossed objects bounce inside the scene cleanly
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

function spawnPhysicsObject(kind = 'auto', pos = null) {
  if (!physicsWorld) return;
  const maxBodies = state.lite ? 14 : 26;
  if (dynamicItems.length >= maxBodies) {
    const oldest = dynamicItems.shift();
    mainScene.remove(oldest.mesh);
    physicsWorld.removeRigidBody(oldest.body);
  }

  const pick = kind === 'auto'
    ? ['cube', 'sphere', 'octa', 'accent-cube'][Math.floor(Math.random() * 4)]
    : kind;

  const isDesktop = window.innerWidth >= 960;
  const spawnX = pos ? pos.x : (isDesktop ? 1.0 + Math.random() * 4.2 : (Math.random() - 0.5) * 4.4);
  const spawnY = pos ? pos.y : 2.6 + Math.random() * 2.2;
  const spawnZ = pos ? pos.z : (Math.random() - 0.5) * 3.0;

  let mesh, colliderDesc;
  if (pick === 'sphere') {
    const r = 0.42 + Math.random() * 0.14;
    mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 24), matChrome);
    colliderDesc = RAPIER.ColliderDesc.ball(r).setRestitution(0.68).setFriction(0.32).setDensity(1.2);
  } else if (pick === 'octa') {
    const r = 0.48 + Math.random() * 0.1;
    mesh = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), matVioletNode);
    colliderDesc = RAPIER.ColliderDesc.ball(r * 0.85).setRestitution(0.55).setFriction(0.45).setDensity(0.95);
  } else if (pick === 'accent-cube') {
    const s = 0.68 + Math.random() * 0.16;
    mesh = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 2, 0.08), matBlueGlass);
    colliderDesc = RAPIER.ColliderDesc.cuboid(s / 2, s / 2, s / 2).setRestitution(0.48).setFriction(0.5).setDensity(1.0);
  } else {
    const s = 0.72 + Math.random() * 0.22;
    mesh = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 2, 0.07), matObsidian);
    colliderDesc = RAPIER.ColliderDesc.cuboid(s / 2, s / 2, s / 2).setRestitution(0.42).setFriction(0.58).setDensity(1.3);
  }

  mesh.castShadow = !state.lite;
  mesh.receiveShadow = true;
  mesh.userData.isDraggable = true;
  mainScene.add(mesh);

  const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(spawnX, spawnY, spawnZ)
    .setLinearDamping(0.18)
    .setAngularDamping(0.28);
  const body = physicsWorld.createRigidBody(bodyDesc);
  body.setAngvel({ x: (Math.random() - 0.5) * 2.5, y: (Math.random() - 0.5) * 2.5, z: (Math.random() - 0.5) * 2.5 }, true);
  physicsWorld.createCollider(colliderDesc, body);

  mesh.userData.itemRef = { mesh, body, kind: pick, prevVy: 0 };
  dynamicItems.push(mesh.userData.itemRef);
  updateTelemetry();
}

function buildCrystal() {
  if (crystalGroup) {
    mainScene.remove(crystalGroup);
  }
  crystalGroup = new THREE.Group();
  const isDesktop = window.innerWidth >= 960;
  crystalGroup.position.set(isDesktop ? 2.65 : 0, 0.55, 0.5);

  const coreGeo = new THREE.IcosahedronGeometry(0.82, 0);
  crystalHitMesh = new THREE.Mesh(coreGeo, matCrystal);
  crystalHitMesh.castShadow = !state.lite;
  crystalHitMesh.userData.isCrystal = true;
  crystalGroup.add(crystalHitMesh);

  const wireGeo = new THREE.IcosahedronGeometry(1.06, 0);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x7aaeff,
    wireframe: true,
    transparent: true,
    opacity: 0.42
  });
  const wire = new THREE.Mesh(wireGeo, wireMat);
  crystalGroup.add(wire);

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
    // Rebuild if already shattered!
    if (!state.crystalIntact) {
      clearFragments();
      buildCrystal();
      toast('Crystal rebuilt — click it to shatter again.');
    }
    return;
  }

  const origin = crystalGroup.position.clone();
  mainScene.remove(crystalGroup);
  state.crystalIntact = false;
  updateShatterLabel();

  const fragCount = state.lite ? 14 : 28;
  for (let i = 0; i < fragCount; i++) {
    const sx = 0.16 + Math.random() * 0.24;
    const sy = 0.16 + Math.random() * 0.28;
    const sz = 0.16 + Math.random() * 0.22;
    const geo = i % 2 === 0
      ? new THREE.TetrahedronGeometry(sx * 0.95, 0)
      : new THREE.BoxGeometry(sx, sy, sz);
    const mat = i % 3 === 0 ? matVioletNode : matCrystal;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !state.lite;
    mesh.receiveShadow = true;

    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 - 0.1, Math.random() - 0.5).normalize();
    const offset = dir.clone().multiplyScalar(0.18 + Math.random() * 0.4);
    const px = origin.x + offset.x;
    const py = origin.y + offset.y;
    const pz = origin.z + offset.z;

    mainScene.add(mesh);

    const body = physicsWorld.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(px, py, pz)
        .setLinearDamping(0.16)
        .setAngularDamping(0.2)
    );
    const collider = RAPIER.ColliderDesc.cuboid(sx * 0.45, sy * 0.45, sz * 0.45)
      .setRestitution(0.55)
      .setFriction(0.42);
    physicsWorld.createCollider(collider, body);

    const speed = 3.8 + Math.random() * 6.5;
    body.setLinvel({ x: dir.x * speed, y: Math.abs(dir.y) * speed + 2.2, z: dir.z * speed }, true);
    body.setAngvel({ x: (Math.random() - 0.5) * 14, y: (Math.random() - 0.5) * 14, z: (Math.random() - 0.5) * 14 }, true);

    fragmentItems.push({ mesh, body });
  }

  // Shockwave scatter into the sand floor below!
  impulseSandAt(origin.x, origin.z, 3.8, 7.2, 4.8);
  updateTelemetry();
  toast('Crystal shattered into physics fragments!');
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

function seedInitialObjects() {
  const isDesktop = window.innerWidth >= 960;
  const presets = isDesktop
    ? [
        { kind: 'cube', pos: { x: 1.4, y: 1.6, z: 0.2 } },
        { kind: 'sphere', pos: { x: 3.8, y: 2.3, z: -0.4 } },
        { kind: 'accent-cube', pos: { x: 2.2, y: 3.1, z: -1.1 } },
        { kind: 'octa', pos: { x: 4.3, y: 0.9, z: 0.8 } },
        { kind: 'cube', pos: { x: 0.9, y: -0.3, z: -0.8 } },
        { kind: 'sphere', pos: { x: 3.1, y: -0.8, z: 1.2 } },
        { kind: 'accent-cube', pos: { x: 4.9, y: 2.8, z: 0.1 } },
        { kind: 'cube', pos: { x: 2.4, y: -1.1, z: -1.5 } }
      ]
    : [
        { kind: 'cube', pos: { x: -1.2, y: 2.0, z: 0.3 } },
        { kind: 'sphere', pos: { x: 1.3, y: 2.5, z: -0.2 } },
        { kind: 'accent-cube', pos: { x: 0.2, y: 3.3, z: -0.6 } },
        { kind: 'octa', pos: { x: -0.6, y: -0.8, z: 0.9 } }
      ];

  const count = state.lite ? Math.min(5, presets.length) : presets.length;
  for (let i = 0; i < count; i++) {
    spawnPhysicsObject(presets[i].kind, presets[i].pos);
  }
}

/* ==========================================================================
   INTERACTIVE 3D SKILLS SCENE (Single WebGL Context via Scissor Viewport!)
   ========================================================================== */
const skillsScene = new THREE.Scene();
skillsScene.environment = envTex;
const skillsCamera = new THREE.PerspectiveCamera(40, 2.2, 0.1, 40);
skillsCamera.position.set(0, 0.35, 9.2);

skillsScene.add(new THREE.AmbientLight(0x3a4c70, 0.85));
const skKey = new THREE.DirectionalLight(0xffffff, 2.2);
skKey.position.set(4, 6, 7);
skillsScene.add(skKey);
const skRim = new THREE.PointLight(0x3882ff, 20, 18);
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

  // Deep matte obsidian card
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle radial accent wash
  const g = ctx.createRadialGradient(256, 210, 18, 256, 256, 280);
  g.addColorStop(0, `${skill.accent}36`);
  g.addColorStop(1, 'rgba(9, 13, 22, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Precision border
  ctx.strokeStyle = `${skill.accent}88`;
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 464);

  // Corner tech tick
  ctx.fillStyle = skill.accent;
  ctx.fillRect(48, 48, 56, 8);

  // Big crisp monogram
  ctx.font = '700 128px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5f7fb';
  ctx.fillText(skill.short, 256, 228);

  // Full technology name
  ctx.font = '600 32px "Inter", system-ui, sans-serif';
  ctx.fillStyle = skill.accent;
  const words = skill.title.split(' ');
  if (words.length >= 2 && skill.title.length > 14) {
    ctx.fillText(words.slice(0, -1).join(' '), 256, 355);
    ctx.fillText(words[words.length - 1], 256, 396);
  } else {
    ctx.fillText(skill.title, 256, 372);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const skillCubeGeo = new RoundedBoxGeometry(1.52, 1.52, 1.52, 3, 0.14);
const skillRadius = 3.35;

SKILLS_DATA.forEach((skill, i) => {
  const angle = (i / SKILLS_DATA.length) * Math.PI * 2;
  const tex = makeSkillTexture(skill);
  const matFace = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.25,
    metalness: 0.35
  });
  const mesh = new THREE.Mesh(skillCubeGeo, matFace);
  mesh.position.set(Math.sin(angle) * skillRadius, 0, Math.cos(angle) * skillRadius);
  mesh.lookAt(0, 0, 0);
  mesh.rotateY(Math.PI);
  mesh.userData.skillIndex = i;
  mesh.userData.baseY = 0;
  skillsOrbitGroup.add(mesh);
  skillCubes.push(mesh);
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

function onPointerDown(e) {
  if (state.paused) return;
  // Ignore UI buttons/inputs/links
  if (e.target.closest('a, button, input, select, textarea, .playground-hud, .floating-nav, .project-dialog, .brief-form, .skills-inspector')) {
    return;
  }

  // If touching inside the interactive 3D skills viewport
  if (skillsViewportEl && e.target.closest('#skills-3d-viewport')) {
    isDraggingSkills = true;
    skillLastX = e.clientX;
    skillPointerDownX = e.clientX;
    skillPointerDownY = e.clientY;
    skillDragVel = 0;
    return;
  }

  // On mobile without Play 3D mode, allow normal scroll EXCEPT direct tap on crystal!
  const allowFullDrag = !isCoarsePointer || state.mobileSandbox || state.mode === 'sand';
  setNDC(e.clientX, e.clientY);
  raycaster.setFromCamera(ndc, mainCamera);

  // Check crystal shatter hit anytime!
  if (state.crystalIntact && crystalHitMesh) {
    const hitCrystal = raycaster.intersectObject(crystalHitMesh, false);
    if (hitCrystal.length > 0) {
      shatterCrystal();
      return;
    }
  }

  if (!allowFullDrag) return;

  if (state.mode === 'sand') {
    isBrushingSand = true;
    if (raycaster.ray.intersectPlane(floorPlane, planeHit)) {
      impulseSandAt(planeHit.x, planeHit.z, 1.9, 4.4, 2.8);
    }
    return;
  }

  // Try grabbing a dynamic Rapier physics body
  const meshes = dynamicItems.map((d) => d.mesh);
  const hits = raycaster.intersectObjects(meshes, false);
  if (hits.length > 0 && physicsWorld) {
    const hitMesh = hits[0].object;
    const item = hitMesh.userData.itemRef;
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

  // Clicking empty sand area in interact mode brushes sand naturally!
  if (raycaster.ray.intersectPlane(floorPlane, planeHit)) {
    isBrushingSand = true;
    impulseSandAt(planeHit.x, planeHit.z, 1.65, 3.8, 2.4);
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
      const ny = Math.max(FLOOR_Y + 0.5, Math.min(5.2, planeHit.y + dragOffset.y));
      const nz = Math.max(-3.8, Math.min(3.5, planeHit.z + dragOffset.z));
      draggedItem.body.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
      const instantVx = (nx - lastDragPos.x) * 32;
      const instantVy = (ny - lastDragPos.y) * 32;
      const instantVz = (nz - lastDragPos.z) * 32;
      smoothDragVel.lerp(new THREE.Vector3(instantVx, instantVy, instantVz), 0.35);
      lastDragPos.set(nx, ny, nz);
    }
    return;
  }

  // Gentle cursor sand wake even on hover in hero/sand mode (desktop only)
  if ((isBrushingSand || (!isCoarsePointer && state.scrollProgress < 0.16 && state.mode === 'sand')) &&
      raycaster.ray.intersectPlane(floorPlane, planeHit)) {
    impulseSandAt(planeHit.x, planeHit.z, state.mode === 'sand' ? 1.8 : 1.25, state.mode === 'sand' ? 3.8 : 1.8, state.mode === 'sand' ? 2.4 : 1.0);
  }

  // Hover cursor feedback on desktop
  if (!isCoarsePointer) {
    if (e.target.closest('a, button, .glass-panel, .tilt-card, .playground-hud, .floating-nav, .project-dialog, .skills-inspector')) {
      setCursorLabel('');
    } else if (e.target.closest('#skills-3d-viewport')) {
      setCursorLabel('SPIN 3D');
    } else if (state.crystalIntact && crystalHitMesh && raycaster.intersectObject(crystalHitMesh, false).length > 0) {
      setCursorLabel('SHATTER');
    } else if (state.mode === 'sand') {
      setCursorLabel('SAND');
    } else if (dynamicItems.length && raycaster.intersectObjects(dynamicItems.map((d) => d.mesh), false).length > 0) {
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
      const hits = raycaster.intersectObjects(skillCubes, false);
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
   TOAST HELPER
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

/* ==========================================================================
   RESIZE & SCROLL SYNC
   ========================================================================== */
function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  mainCamera.aspect = w / h;
  baseCamPos.z = w < 900 ? 13.5 : 10.6;
  mainCamera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, state.lite ? 1.4 : 2.0));
  renderer.setSize(w, h, false);
  monolithMesh.position.x = w >= 960 ? 2.4 : 0;
  arenaRing.position.x = w >= 960 ? 2.1 : 0;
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
let rafId = 0;

function renderFrame() {
  rafId = requestAnimationFrame(renderFrame);
  if (state.paused || document.hidden) return;

  const dt = Math.min(clock.getDelta(), 0.033);
  const elapsed = clock.elapsedTime;

  // Step Rapier Physics
  if (physicsWorld) {
    physicsWorld.step();

    for (const item of dynamicItems) {
      const t = item.body.translation();
      const r = item.body.rotation();
      const v = item.body.linvel();
      item.mesh.position.set(t.x, t.y, t.z);
      item.mesh.quaternion.set(r.x, r.y, r.z, r.w);

      // Splash sand gently when a dynamic object hits the floor hard!
      if (t.y < FLOOR_Y + 0.65 && item.prevVy < -2.6 && v.y > -1.0) {
        impulseSandAt(t.x, t.z, 1.4, Math.min(4.2, Math.abs(item.prevVy) * 0.55), 1.8);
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

  // Float crystal gently
  if (state.crystalIntact && crystalGroup && !reducedMotion) {
    crystalGroup.rotation.y += dt * 0.42;
    crystalGroup.rotation.x = Math.sin(elapsed * 0.8) * 0.16;
    crystalGroup.position.y = 0.55 + Math.sin(elapsed * 1.4) * 0.16;
  }

  // Subtle monolith & dust motion
  if (!reducedMotion) {
    monolithMesh.rotation.y = THREE.MathUtils.lerp(monolithMesh.rotation.y, -mouseTargetCam.x * 0.12, 0.05);
    monolithMesh.rotation.x = THREE.MathUtils.lerp(monolithMesh.rotation.x, mouseTargetCam.y * 0.08, 0.05);
    ambientDust.rotation.y += dt * 0.018;
  }

  // Step sand particle simulation
  stepSand(dt);

  // Smooth camera mouse parallax + scroll drift
  const parallax = reducedMotion ? 0 : 0.72;
  const targetX = mouseTargetCam.x * parallax;
  const targetY = baseCamPos.y - mouseTargetCam.y * (parallax * 0.48) - state.scrollProgress * 0.85;
  const targetZ = baseCamPos.z + state.scrollProgress * 1.6;
  mainCamera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.055);
  mainCamera.lookAt(window.innerWidth >= 960 ? 1.15 : 0, -0.35 - state.scrollProgress * 0.5, 0);

  // 1) Render Main Full-Screen Physics Scene
  const fullW = window.innerWidth;
  const fullH = window.innerHeight;
  renderer.setViewport(0, 0, fullW, fullH);
  renderer.setScissor(0, 0, fullW, fullH);
  renderer.render(mainScene, mainCamera);

  // 2) Render Interactive 3D Skills Scissor Viewport ONLY when visible on screen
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

      skillCubes.forEach((cube, i) => {
        if (!reducedMotion) {
          cube.position.y = Math.sin(elapsed * 1.4 + i * 0.9) * 0.14;
        }
        const activeScale = i === state.activeSkillIndex ? 1.12 : 0.92;
        cube.scale.lerp(new THREE.Vector3(activeScale, activeScale, activeScale), 0.1);
      });

      const left = Math.max(0, rect.left);
      const bottom = Math.max(0, fullH - rect.bottom);
      skillsCamera.aspect = rect.width / rect.height;
      skillsCamera.position.z = rect.width < 520 ? 11.4 : 8.8;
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

/* ==========================================================================
   INITIALIZE RAPIER3D ASYNC (First frame paints instantly!)
   ========================================================================== */
async function initPhysics() {
  // Start rendering Three.js immediately before WASM finishes warming up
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

/* ==========================================================================
   PUBLIC API FOR HUD & UI CONTROLS (app.js)
   ========================================================================== */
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
    toast('Dropped a new 3D physics object.');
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

// Re-sync initial telemetry
updateTelemetry();
