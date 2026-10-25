import * as THREE from 'three';
import { buildWorld, zoneAt, SHARDS, LANDMARKS, terrainHeight } from './world.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { GameState } from './game.js';
import { UI } from './ui.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(0, 8, 26);

const game = new GameState();
const world = buildWorld(scene);
const player = new Player(scene, { x: 0, z: 16 });

// Supporter golden outfit unlock (ships with the Supporter Pack): opening the
// game with ?supporter=golden enables it and remembers the choice locally.
try {
  if (new URLSearchParams(location.search).get('supporter') === 'golden') {
    localStorage.setItem('everworld-supporter', 'golden');
  }
  if (localStorage.getItem('everworld-supporter') === 'golden') player.setGolden(true);
} catch (e) { /* storage unavailable — standard outfit stays */ }
const input = new Input(canvas);
const audio = new AudioEngine();

// Apply persisted progress to the world
for (const id of game.collected) { const m = world.shardMeshes.get(id); if (m) m.visible = false; }
for (const [id, vis] of Object.entries(world.upgradeVisuals)) vis.visible = !!game.upgrades[id];
if (game.finaleDone) activateFinaleVisuals(false);
if (game.questStage >= 1) world.sanctuaryStone.material.emissiveIntensity = 1.5;

let paused = false;
let playing = false;
let finaleAnim = 0;

function activateFinaleVisuals(animate = true) {
  world.obCrystal.material.emissive.setHex(0xffc84d);
  world.obCrystal.material.emissiveIntensity = 2.2;
  world.obCrystal.material.color.setHex(0xffe9a8);
  finaleAnim = animate ? 0.0001 : 1; // beam fades/scales in
}

const ui = new UI(game, {
  onPauseToggle: () => { if (playing) { paused = !paused; ui.setPaused(paused); if (!paused) game.save(); } },
  onSaveExit: () => { game.save(); paused = false; ui.setPaused(false); playing = false; $('hud').classList.add('hidden'); $('touch-controls').classList.add('hidden'); showTitle(); },
  onWipe: () => { game.wipe(); location.reload(); },
  onQuality: (q) => applyQuality(q),
  onVolume: (kind, v) => audio.setVolume(kind, v),
  onBuy: (id) => {
    const ev = [];
    if (game.buyUpgrade(id, ev)) {
      audio.craft();
      world.upgradeVisuals[id].visible = true;
      ui.toast('🏡 Sanctuary upgraded!');
      ui.refresh();
    }
  },
});

function applyQuality(q) {
  const dpr = window.devicePixelRatio || 1;
  if (q === 'low') {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
    world.sun.castShadow = false;
  } else {
    renderer.setPixelRatio(Math.min(dpr, 2));
    renderer.shadowMap.enabled = true;
    world.sun.castShadow = true;
  }
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
}
applyQuality(window.innerWidth < 820 && (window.devicePixelRatio || 1) > 2 ? 'low' : 'high');
if ($('setting-quality')) $('setting-quality').value = (window.innerWidth < 820 && (window.devicePixelRatio || 1) > 2) ? 'low' : 'high';

function showTitle() {
  $('title-screen').classList.remove('hidden');
  $('btn-continue').classList.toggle('hidden', !(game.started && GameState.hasSave()));
}

function startGame(fresh) {
  if (fresh) { game.wipe(); location.reload(); return; }
  audio.init(); audio.resume();
  game.started = true; game.save();
  $('title-screen').classList.add('hidden');
  $('loading-screen').classList.add('hidden');
  $('hud').classList.remove('hidden');
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) $('touch-controls').classList.remove('hidden');
  playing = true;
  ui.refresh();
  ui.toast(game.questStage === 0 && game.collected.size === 0
    ? '🌅 Welcome to Everworld! Head east to the Sanctuary Stone to begin.'
    : '🌅 Welcome back to Everworld!', 4200);
}

$('btn-new').addEventListener('click', () => {
  if (GameState.hasSave() && game.started) {
    if (!confirm('Start a NEW adventure? Your saved progress will be erased.')) return;
    startGame(true);
  } else startGame(false);
});
$('btn-continue').addEventListener('click', () => startGame(false));

player.onStep = () => audio.step();

let currentZone = '';
let currentInteract = null;

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'shard') {
      audio.collect();
      const s = SHARDS.find((x) => x.id === ev.id);
      ui.toast(`🔷 Discovery! ${s ? s.name : 'Shard'} (${ev.count}/${SHARDS.length})`);
    } else if (ev.type === 'quest') {
      audio.quest();
      ui.toast(ev.stage === 1 ? '✨ The Sanctuary awakens! Shards now call to you…' : '✨ Quest updated — the Obelisk awaits!', 4200);
    } else if (ev.type === 'levelup') {
      audio.unlock();
      ui.toast(`⭐ Level ${ev.level}! ${ev.level === 2 ? 'Resonance Attunement unlocked — the Obelisk will answer you now.' : ''}`, 4200);
    } else if (ev.type === 'landmark') {
      const lm = LANDMARKS.find((x) => x.id === ev.id);
      if (lm) ui.toast(`📖 Catalogued: ${lm.name}`);
    } else if (ev.type === 'finale') {
      audio.finale();
      activateFinaleVisuals(true);
      ui.showFinale();
    }
  }
  ui.refresh();
}

function nearestInteractable() {
  let best = null, bestD = 1e9;
  for (const it of world.interactables) {
    const d = Math.hypot(player.pos.x - it.pos.x, player.pos.z - it.pos.z);
    if (d < it.radius && d < bestD) { best = it; bestD = d; }
  }
  return best;
}

function doInteract() {
  if (!currentInteract) return;
  const events = [];
  if (currentInteract.id === 'sanctuary') {
    const r = game.interactSanctuary(events);
    if (r === 'awaken') { world.sanctuaryStone.material.emissiveIntensity = 1.5; handleEvents(events); }
    else ui.toast('🏡 Your sanctuary. Open ⏸ pause to spend shards on upgrades.');
  } else if (currentInteract.id === 'obelisk') {
    const r = game.interactObelisk(events);
    if (r === 'finale') handleEvents(events);
    else if (r === 'locked-early') ui.toast('🔒 The Obelisk sleeps. Awaken the Sanctuary first, then gather shards.');
    else if (r === 'locked-xp') ui.toast('🔒 The Obelisk hums… you need Level 2 Resonance. Gather more shards for XP.');
    else ui.toast('🌌 The Obelisk shines over a wider universe.');
  }
}

const clock = new THREE.Clock();
let autosave = 0;

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (playing && !paused) {
    const inp = input.read();
    if (inp.pause) { paused = true; ui.setPaused(true); }
    else {
      player.update(dt, inp, audio);
      if (inp.interact) doInteract();
    }

    // Shard pickup
    for (const [id, mesh] of world.shardMeshes) {
      if (!mesh.visible) continue;
      const d = Math.hypot(player.pos.x - mesh.position.x, player.pos.z - mesh.position.z);
      if (d < 1.7 && Math.abs(player.pos.y - mesh.position.y) < 2.4) {
        mesh.visible = false;
        const events = [];
        game.collectShard(id, events);
        handleEvents(events);
      }
    }

    // Interact prompt
    currentInteract = nearestInteractable();
    if (currentInteract) {
      let label = currentInteract.label;
      if (currentInteract.id === 'sanctuary' && game.questStage > 0) label = 'Visit your Sanctuary (⏸ for upgrades)';
      if (currentInteract.id === 'obelisk' && game.questStage >= 3) label = 'Behold the Awakened Obelisk';
      const verb = input.usingTouch ? 'USE' : input.usingGamepad ? 'X' : 'E';
      ui.setInteractPrompt(`${verb} — ${label}`);
    } else ui.setInteractPrompt(null);

    // Zone tracking → area label, audio zone, landmark catalog
    const z = zoneAt(player.pos.x, player.pos.z);
    if (z.id !== currentZone) {
      currentZone = z.id;
      audio.setZone(z.id);
      ui.showArea(z.label);
      const lm = LANDMARKS.find((l) => l.id === 'lm-' + z.id);
      if (lm) { const events = []; game.visitLandmark(lm.id, events); handleEvents(events); }
    }

    player.updateCamera(camera, dt);

    autosave += dt;
    if (autosave > 6) { autosave = 0; game.save(); }
  }

  // Finale beam animation
  if (finaleAnim > 0 && finaleAnim < 1) {
    finaleAnim = Math.min(1, finaleAnim + dt * 0.25);
    world.beam.material.opacity = finaleAnim * 0.5;
    world.beam.scale.x = world.beam.scale.z = 0.4 + finaleAnim * 0.6;
  } else if (game.finaleDone) {
    world.beam.material.opacity = 0.42 + Math.sin(t * 1.8) * 0.08;
  }

  for (const up of world.updaters) up(t, dt);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
window.addEventListener('beforeunload', () => game.save());

// First frame → title
renderer.render(scene, camera);
$('loading-status').textContent = 'Ready.';
showTitle();
$('loading-screen').classList.add('hidden');
loop();
