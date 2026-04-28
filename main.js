import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

// ==========================================
// DATA
// ==========================================
const CHAKRAS = [
  { id: 'root', name: 'Muladhara', sname: 'Root Chakra', y: -2.5, color: 0xdc2626, fL: 256, fR: 264, element: 'Earth', focus: 'Survival & Stability', emotion: 'Fear → Grounding' },
  { id: 'sacral', name: 'Svadhisthana', sname: 'Sacral Chakra', y: -1.5, color: 0xea580c, fL: 288, fR: 294, element: 'Water', focus: 'Desire & Creativity', emotion: 'Guilt → Flow' },
  { id: 'solar', name: 'Manipura', sname: 'Solar Plexus', y: -0.5, color: 0xca8a04, fL: 320, fR: 323, element: 'Fire', focus: 'Willpower', emotion: 'Shame → Power' },
  { id: 'heart', name: 'Anahata', sname: 'Heart Chakra', y: 0.5, color: 0x16a34a, fL: 341, fR: 345, element: 'Air', focus: 'Love & Compassion', emotion: 'Grief → Connection' },
  { id: 'throat', name: 'Vishuddha', sname: 'Throat Chakra', y: 1.5, color: 0x0284c7, fL: 384, fR: 388, element: 'Sound', focus: 'Truth & Expression', emotion: 'Lies → Resonance' },
  { id: 'third', name: 'Ajna', sname: 'Third Eye', y: 2.3, color: 0x4338ca, fL: 426, fR: 436, element: 'Light', focus: 'Intuition', emotion: 'Illusion → Insight' },
  { id: 'crown', name: 'Sahasrara', sname: 'Crown Chakra', y: 3.0, color: 0x7c3aed, fL: 480, fR: 490, element: 'Thought', focus: 'Cosmic Connection', emotion: 'Attachment → Liberation' }
];

let profile = JSON.parse(localStorage.getItem('neon_profile')) || [0,0,0,0,0,0,0];
let activeIndex = -1;
let journeyMode = false;
let typeInterval;

// ==========================================
// AUDIO SYSTEM (Web Audio API)
// ==========================================
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;
let masterGain;
let baseGain;
let chakraGains = [];
let chakraOscs = [];
let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let recordTimer;
let recordSeconds = 0;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new AudioContext();
  masterGain = audioCtx.createGain();
  
  // Destination setup (for recording)
  const dest = audioCtx.createMediaStreamDestination();
  masterGain.connect(dest);
  masterGain.connect(audioCtx.destination); // Also hear it
  masterGain.gain.value = 1.0; // Increased volume

  // Base frequencies (increased pitch so it's audible on laptop speakers)
  baseGain = audioCtx.createGain();
  baseGain.gain.value = 0.2; // Increased volume
  baseGain.connect(masterGain);
  
  const oscBase = audioCtx.createOscillator();
  oscBase.frequency.value = 120; // Changed from 40Hz to 120Hz to be audible
  oscBase.connect(baseGain);
  oscBase.start();

  // Bowl
  setInterval(playBowl, 10000);

  // Setup Binaural Nodes
  CHAKRAS.forEach((c, i) => {
    const cg = audioCtx.createGain();
    cg.gain.value = 0;
    cg.connect(masterGain);
    chakraGains.push(cg);

    // Left Ear
    const panL = audioCtx.createStereoPanner();
    panL.pan.value = -1;
    panL.connect(cg);
    const oscL = audioCtx.createOscillator();
    oscL.frequency.value = c.fL;
    oscL.connect(panL);
    oscL.start();

    // Right Ear
    const panR = audioCtx.createStereoPanner();
    panR.pan.value = 1;
    panR.connect(cg);
    const oscR = audioCtx.createOscillator();
    oscR.frequency.value = c.fR;
    oscR.connect(panR);
    oscR.start();

    // Overtone
    const oscO = audioCtx.createOscillator();
    oscO.frequency.value = c.fL * 2;
    const overGain = audioCtx.createGain();
    overGain.gain.value = 0.2;
    oscO.connect(overGain);
    overGain.connect(cg);
    oscO.start();

    chakraOscs.push({ oscL, oscR, oscO });
  });

  // MediaRecorder setup
  mediaRecorder = new MediaRecorder(dest.stream);
  mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
  mediaRecorder.onstop = () => {
    const blob = new Blob(audioChunks, { type: 'audio/ogg; codecs=opus' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neon-nirvana-session.ogg`;
    a.click();
    audioChunks = [];
  };
}

function playBowl() {
  if(!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 432;
  osc.connect(gain);
  gain.connect(baseGain);
  
  const t = audioCtx.currentTime;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.5, t + 0.5);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 4);
  osc.start(t);
  osc.stop(t + 4);
}

function fadeChakraAudio(index, fadeIn) {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  chakraGains[index].gain.cancelScheduledValues(t);
  chakraGains[index].gain.setTargetAtTime(fadeIn ? 1.0 : 0, t, 0.5); // Increased from 0.3 to 1.0
}

function playChime(freq) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq * 2; // High pitch chime
  osc.connect(gain);
  gain.connect(masterGain);
  
  const t = audioCtx.currentTime;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.5, t + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.01, t + 2);
  osc.start(t);
  osc.stop(t + 2);
}

document.getElementById('btn-audio').addEventListener('click', (e) => {
  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  e.target.textContent = 'ॐ AUDIO ACTIVE';
  document.getElementById('btn-record').classList.remove('recording-hidden');
});

document.getElementById('btn-record').addEventListener('click', (e) => {
  if (!mediaRecorder) return;
  const btn = e.target;
  if (!isRecording) {
    mediaRecorder.start();
    isRecording = true;
    btn.textContent = '⏹️ Stop & Download';
    btn.classList.add('recording-active');
    document.getElementById('record-timer').classList.remove('hidden');
    recordSeconds = 0;
    recordTimer = setInterval(() => {
      recordSeconds++;
      const m = Math.floor(recordSeconds/60).toString().padStart(2,'0');
      const s = (recordSeconds%60).toString().padStart(2,'0');
      document.getElementById('record-timer').textContent = `${m}:${s}`;
    }, 1000);
  } else {
    mediaRecorder.stop();
    isRecording = false;
    btn.textContent = '⏺️ Record Session';
    btn.classList.remove('recording-active');
    document.getElementById('record-timer').classList.add('hidden');
    clearInterval(recordTimer);
  }
});

// ==========================================
// THREE.JS SETUP
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.5;
controls.enablePan = false;

// Lighting
const ambient = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(ambient);

// Humanoid Wireframe (Simple geometry abstraction)
const bodyMat = new THREE.LineBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.6, linewidth: 2 }); // Made bright cyan and highly visible
const bodyPts = [];
// Spine
bodyPts.push(new THREE.Vector3(0,-3,0), new THREE.Vector3(0,3.5,0));
// Shoulders
bodyPts.push(new THREE.Vector3(-1.5,1.5,0), new THREE.Vector3(1.5,1.5,0));
// Arms
bodyPts.push(new THREE.Vector3(-1.5,1.5,0), new THREE.Vector3(-2,-0.5,0));
bodyPts.push(new THREE.Vector3(1.5,1.5,0), new THREE.Vector3(2,-0.5,0));
// Hips
bodyPts.push(new THREE.Vector3(-1,-1.5,0), new THREE.Vector3(1,-1.5,0));
// Legs
bodyPts.push(new THREE.Vector3(-1,-1.5,0), new THREE.Vector3(-1.2,-4,0));
bodyPts.push(new THREE.Vector3(1,-1.5,0), new THREE.Vector3(1.2,-4,0));
// Connect hips to spine
bodyPts.push(new THREE.Vector3(0,-1.5,0), new THREE.Vector3(-1,-1.5,0));
bodyPts.push(new THREE.Vector3(0,-1.5,0), new THREE.Vector3(1,-1.5,0));

const bodyGeo = new THREE.BufferGeometry().setFromPoints(bodyPts);
const bodyLines = new THREE.LineSegments(bodyGeo, bodyMat);
scene.add(bodyLines);

// Chakras
const chakraMeshes = [];
const chakraSprites = [];
const chakraGeo = new THREE.SphereGeometry(0.25, 32, 32);

function createGlowTexture(colorStr) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32,32,0, 32,32,32);
  g.addColorStop(0, colorStr);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(c);
}

CHAKRAS.forEach((c, i) => {
  const mat = new THREE.MeshPhongMaterial({ color: 0x111111, emissive: c.color, emissiveIntensity: 0.2 });
  const mesh = new THREE.Mesh(chakraGeo, mat);
  mesh.position.set(0, c.y, 0);
  mesh.userData = { index: i, originalColor: c.color };
  scene.add(mesh);
  chakraMeshes.push(mesh);

  // Hex color string for canvas
  const hex = '#' + c.color.toString(16).padStart(6, '0');
  const tex = createGlowTexture(hex);
  const smat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  const sprite = new THREE.Sprite(smat);
  sprite.scale.set(2, 2, 1);
  mesh.add(sprite);
  chakraSprites.push(sprite);
});

// Particles
const particleGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(50 * 3);
particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const particleMat = new THREE.PointsMaterial({ size: 0.1, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

function burstParticles(pos, colorHex) {
  particleMat.color.setHex(colorHex);
  particleMat.opacity = 1;
  const positions = particles.geometry.attributes.position.array;
  for(let i=0; i<50; i++) {
    positions[i*3] = pos.x;
    positions[i*3+1] = pos.y;
    positions[i*3+2] = pos.z;
  }
  particles.geometry.attributes.position.needsUpdate = true;
  
  // Animate outwards
  gsap.to(positions, {
    duration: 1,
    endArray: positions.map((v, i) => v + (Math.random() - 0.5) * 4),
    onUpdate: () => { particles.geometry.attributes.position.needsUpdate = true; }
  });
  gsap.to(particleMat, { opacity: 0, duration: 1, delay: 0.5 });
}

// ==========================================
// LOGIC & UI
// ==========================================
async function getMantra(chakra) {
  const cacheKey = `neon_mantra_${chakra.id}`;
  const cached = localStorage.getItem(cacheKey);
  if (cached) return cached;
  
  // Mock API delay
  await new Promise(r => setTimeout(r, 800));
  
  const mock = {
    root: "SYS_INIT // Ground your circuits to the Earth.\nLet the red pulse stabilize your core. OM.",
    sacral: "FLOW_STATE // Override the guilt subroutines.\nSwim in the orange current of creation.",
    solar: "OVERCLOCK // Ignite the yellow fire of will.\nPower your personal grid. RAM. RAM. RAM.",
    heart: "NETWORK_SYNC // Open green ports of compassion.\nWe are all nodes in the same matrix. YAM.",
    throat: "DATA_STREAM // Speak your truth into the void.\nThe blue frequency resonates. HAM.",
    third: "OPTIC_LENS // See beyond the rendering engine.\nIndigo insight reveals the source code. OM.",
    crown: "SYSTEM_MERGE // Violet connection established.\nDownload the cosmic consciousness. AH."
  };
  
  const m = mock[chakra.id];
  localStorage.setItem(cacheKey, m);
  return m;
}

function updateProfileUI() {
  const cont = document.getElementById('profile-bars');
  cont.innerHTML = '';
  const max = Math.max(...profile, 1);
  profile.forEach((val, i) => {
    const d = document.createElement('div');
    d.className = 'p-seg';
    d.style.height = `${(val/max)*100}%`;
    d.style.backgroundColor = '#' + CHAKRAS[i].color.toString(16).padStart(6,'0');
    cont.appendChild(d);
  });
}
updateProfileUI();

function typeMantra(text, colorHex) {
  const cont = document.getElementById('mantra-container');
  const txtEl = document.getElementById('mantra-text');
  cont.classList.remove('hidden');
  txtEl.style.color = '#' + colorHex.toString(16).padStart(6,'0');
  txtEl.innerHTML = '';
  clearInterval(typeInterval);
  
  let i = 0;
  typeInterval = setInterval(() => {
    if(i >= text.length) {
      clearInterval(typeInterval);
      return;
    }
    txtEl.innerHTML += text.charAt(i) === '\n' ? '<br>' : text.charAt(i);
    i++;
  }, 40);
}

function activateChakra(index) {
  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  // Reset previous
  if (activeIndex !== -1 && !journeyMode) {
    fadeChakraAudio(activeIndex, false);
    gsap.to(chakraMeshes[activeIndex].material, { emissiveIntensity: 0.2, duration: 1 });
    gsap.to(chakraSprites[activeIndex].material, { opacity: 0, duration: 1 });
    gsap.killTweensOf(chakraMeshes[activeIndex].scale);
    chakraMeshes[activeIndex].scale.set(1,1,1);
  }

  activeIndex = index;
  const c = CHAKRAS[index];
  
  // UI Panel
  document.getElementById('panel-idle').classList.add('hidden');
  document.getElementById('panel-details').classList.remove('hidden');
  document.getElementById('panel-title').textContent = c.name;
  document.getElementById('panel-title').style.color = '#' + c.color.toString(16).padStart(6,'0');
  document.getElementById('panel-title').style.textShadow = `0 0 10px #${c.color.toString(16).padStart(6,'0')}`;
  document.getElementById('panel-sanskrit').textContent = c.sname;
  document.getElementById('c-element').textContent = c.element;
  document.getElementById('c-focus').textContent = c.focus;
  document.getElementById('c-emotion').textContent = c.emotion;
  document.getElementById('c-freq').textContent = `${c.fR - c.fL}Hz Binaural Beat`;
  document.getElementById('c-freq').style.color = '#' + c.color.toString(16).padStart(6,'0');
  
  // 3D Animation
  gsap.to(chakraMeshes[index].material, { emissiveIntensity: 1.0, duration: 0.5 });
  gsap.to(chakraSprites[index].material, { opacity: 1, duration: 0.5 });
  burstParticles(chakraMeshes[index].position, c.color);
  
  // Pulse
  const freqHz = c.fR - c.fL;
  const pulseDur = 1 / Math.max(freqHz, 1);
  gsap.to(chakraMeshes[index].scale, {
    x: 1.3, y: 1.3, z: 1.3,
    duration: pulseDur,
    yoyo: true, repeat: -1, ease: 'sine.inOut'
  });

  // Audio
  fadeChakraAudio(index, true);
  playChime(c.fL); // Play an immediate chime sound for feedback

  // Mantra
  getPepTalk(c).then(text => typeMantra(text, c.color));

  // Breathing Guide
  const guide = document.getElementById('breathing-guide');
  guide.classList.remove('hidden');
  guide.style.color = '#' + c.color.toString(16).padStart(6,'0');

  // Update Profile
  profile[index]++;
  localStorage.setItem('neon_profile', JSON.stringify(profile));
  updateProfileUI();

  // Draw connecting line if previous active
  if (index > 0 && !journeyMode) {
    // Just a visual flash
  }
}

// Fallback for missing function
const getPepTalk = getMantra; 

// Interaction
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

window.addEventListener('click', (e) => {
  if(e.target.closest('.info-panel') || e.target.closest('.top-bar') || journeyMode) return;
  
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(chakraMeshes);
  if (intersects.length > 0) {
    controls.autoRotate = false;
    activateChakra(intersects[0].object.userData.index);
  }
});

// Auto Journey
document.getElementById('btn-journey').addEventListener('click', async () => {
  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  
  journeyMode = true;
  controls.autoRotate = false;
  
  document.getElementById('info-panel').classList.add('hidden');
  document.getElementById('journey-bar-container').classList.remove('hidden');
  
  // Reset all
  chakraMeshes.forEach((m, i) => {
    fadeChakraAudio(i, false);
    m.material.emissiveIntensity = 0.2;
    chakraSprites[i].material.opacity = 0;
    gsap.killTweensOf(m.scale);
    m.scale.set(1,1,1);
    document.getElementById(`seg-${i+1}`).style.background = 'transparent';
  });
  
  for(let i=0; i<7; i++) {
    activateChakra(i);
    document.getElementById(`seg-${i+1}`).style.background = '#' + CHAKRAS[i].color.toString(16).padStart(6,'0');
    
    // Line draw to next
    if (i < 6) {
      const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
      const lineGeo = new THREE.BufferGeometry().setFromPoints([chakraMeshes[i].position, chakraMeshes[i+1].position]);
      const line = new THREE.Line(lineGeo, lineMat);
      scene.add(line);
      gsap.to(lineMat, { opacity: 1, duration: 1, yoyo: true, repeat: 7 });
    }
    
    await new Promise(r => setTimeout(r, 8000));
  }
  
  // Crown Finale
  const flash = document.getElementById('flash-overlay');
  flash.style.opacity = 1;
  
  // All active
  chakraMeshes.forEach((m, i) => {
    fadeChakraAudio(i, true);
    m.material.emissiveIntensity = 1.5;
    chakraSprites[i].material.opacity = 1;
    burstParticles(m.position, CHAKRAS[i].color);
  });
  
  setTimeout(() => {
    flash.style.opacity = 0;
    document.getElementById('completion-screen').classList.remove('hidden');
  }, 500);
});

document.getElementById('btn-restart').addEventListener('click', () => {
  window.location.reload();
});

document.getElementById('btn-copy-mantra').addEventListener('click', (e) => {
  const txt = document.getElementById('mantra-text').innerText;
  navigator.clipboard.writeText(txt);
  e.target.textContent = 'COPIED!';
  setTimeout(() => e.target.textContent = 'Copy Mantra', 2000);
});

// Render Loop
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime();
  
  controls.update();
  
  // Float body
  bodyLines.position.y = Math.sin(time) * 0.1;
  chakraMeshes.forEach((m, i) => {
    m.position.y = CHAKRAS[i].y + Math.sin(time) * 0.1;
  });
  
  renderer.render(scene, camera);
}

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  
  // Mobile adjust
  if (window.innerWidth < 768) {
    camera.position.z = 15;
  } else {
    camera.position.z = 10;
  }
});
if (window.innerWidth < 768) camera.position.z = 15;

animate();
