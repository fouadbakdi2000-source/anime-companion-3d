import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

let scene, camera, renderer, girl, arms = [], dress, affection = 0, spinOn = false;
let clock, blinkAt = 0, nextBlink = 0, envGroup, callbacks = {};
const mat = (color, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
const sphere = (parent, color, pos, scale, seg = 24) => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg), mat(color));
  o.position.set(...pos); o.scale.set(...scale); parent.add(o); return o;
};
function limb(parent, color, a, b, radius) {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius * .8, radius, d.length(), 12), mat(color));
  m.position.copy(new THREE.Vector3(...a).addScaledVector(d, .5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  parent.add(m); return m;
}
export function initGame(onUpdate = () => {}) {
  callbacks = onUpdate; clock = new THREE.Clock();
  scene = new THREE.Scene(); scene.background = new THREE.Color('#b9e8ff');
  camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, .1, 100);
  camera.position.set(0, 2.4, 8); camera.lookAt(0, 1.6, 0);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.querySelector('#scene').appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9bc0d6, 2.1));
  const key = new THREE.DirectionalLight(0xfff2df, 3.1); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc3e5ff, 3.2); rim.position.set(3, 4, -4); scene.add(rim);
  buildGirl(); setEnv('room'); addEventListener('resize', resize); animate();
}
function buildGirl() {
  girl = new THREE.Group(); scene.add(girl);
  sphere(girl, '#f5c9b5', [0, 2.35, 0], [.48, .58, .42], 32); // head
  sphere(girl, '#f2c6ad', [0, 1.57, 0], [.22, .34, .22]); // neck
  sphere(girl, '#6b3d91', [0, 1.12, 0], [.38, .53, .27]); // bodice
  dress = new THREE.Mesh(new THREE.ConeGeometry(.82, 1.35, 32), mat('#b85c9e'));
  dress.position.set(0, .49, 0); dress.scale.z = .72; girl.add(dress);
  // Hair cap, long back locks, fringe and side locks
  sphere(girl, '#34213e', [0, 2.72, -.08], [.51, .35, .46], 32);
  for (const x of [-.37, .37]) sphere(girl, '#34213e', [x, 2.18, -.19], [.17, .62, .18]);
  for (const x of [-.29, -.1, .1, .29]) {
    const bang = sphere(girl, '#49304c', [x, 2.61, .32], [.16, .32, .12]);
    bang.rotation.z = x * .35;
  }
  for (const x of [-.19, .19]) {
    sphere(girl, '#fff6e9', [x, 2.38, .375], [.105, .14, .045]);
    sphere(girl, '#5477ba', [x, 2.37, .414], [.061, .095, .025]);
    sphere(girl, '#201b31', [x, 2.37, .435], [.03, .065, .016]);
    sphere(girl, '#ffffff', [x - .02, 2.41, .45], [.018, .025, .012]);
  }
  sphere(girl, '#d78a82', [0, 2.22, .405], [.035, .025, .025]);
  // Arms angle naturally down; animation pivots at shoulders, never T-pose
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * .34, 1.48, 0); girl.add(pivot);
    limb(pivot, '#f1c2ae', [0, 0, 0], [side * .12, -.39, .03], .105);
    limb(pivot, '#f1c2ae', [side * .12, -.39, .03], [side * .08, -.72, .09], .085);
    sphere(pivot, '#f1c2ae', [side * .08, -.75, .1], [.09, .1, .09]); arms.push(pivot);
  }
}
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }
function animate() {
  requestAnimationFrame(animate); const t = clock.getElapsedTime();
  girl.position.y = Math.sin(t * 2) * .035; girl.rotation.y = spinOn ? t * 1.2 : Math.sin(t * .45) * .035;
  arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (.12 + Math.sin(t * 1.5 + i) * .035); });
  if (t > nextBlink) { blinkAt = t; nextBlink = t + 2.3 + Math.random() * 3; }
  // brief eye blink via eye group scale
  const blink = Math.max(0, 1 - Math.abs(t - blinkAt) / .11);
  girl.children.filter(o => o.geometry?.type === 'SphereGeometry' && o.position.y === 2.38).forEach(o => o.scale.y = .14 * (1 - blink * .9));
  renderer.render(scene, camera);
}
function pose(seconds, fn) { fn(); setTimeout(() => { arms.forEach(a => a.rotation.z = 0); }, seconds * 1000); affection = Math.min(100, affection + 3); callbacks({ affection }); }
export function wave() { pose(1.4, () => { arms[1].rotation.z = -1.25; }); }
export function dance() { pose(2.5, () => { arms[0].rotation.z = 1.1; arms[1].rotation.z = -1.1; girl.rotation.z = .12; setTimeout(() => girl.rotation.z = 0, 1200); }); }
export function jump() { girl.position.y = .65; setTimeout(() => girl.position.y = 0, 550); }
export function shy() { pose(1.8, () => { arms[0].rotation.z = .75; arms[1].rotation.z = -.75; }); }
export function setEnv(name) {
  if (envGroup) scene.remove(envGroup); envGroup = new THREE.Group(); scene.add(envGroup);
  const colors = { room: ['#b9e8ff', '#eadff4'], sakura: ['#ffd9e8', '#f3b7d0'], stage: ['#241843', '#3e246b'] };
  const [sky, floor] = colors[name] || colors.room; scene.background = new THREE.Color(sky);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(floor));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.2; envGroup.add(ground);
  if (name === 'sakura') for (let i = 0; i < 35; i++) sphere(envGroup, '#ffb7d5', [(Math.random() - .5) * 12, Math.random() * 5, -2 - Math.random() * 5], [.05, .05, .05], 8);
}
export function setSpin(on) { spinOn = on; }
export function giveGift() { affection = Math.min(100, affection + 10); callbacks({ affection, message: 'ありがとう！ ♡' }); }
export function setResolution(scale) { renderer.setPixelRatio(Math.min(devicePixelRatio * scale, 2)); renderer.setSize(innerWidth, innerHeight); }
