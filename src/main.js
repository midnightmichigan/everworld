import * as THREE from 'three';
import { buildWorld, zoneAt, SHARDS, LANDMARKS, terrainHeight } from './world.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { GameState, OFFERING_COST, OFFERING_MAX, OFFERING_SPEED_BONUS } from './game.js';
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

// Starlight Offerings (post-finale shard sink): reveal the crown motes the
// player has earned (4 per offering) and apply the stride blessing.
function applyOfferings() {
  world.starlightMotes.forEach((m, i) => { m.visible = i < game.offerings * 4; });
  player.speedScale = 1 + game.offerings * OFFERING_SPEED_BONUS;
}
applyOfferings();

// Starwhisper Grove's Lore Stone: restore its reward from the save — the
// firefly companions travel with the player, and the rune keeps the brighter
// glow it took on when first read.
function applyLoreStone() {
  if (!game.loreRead) return;
  player.setFireflies(true);
  world.loreRuneMat.emissiveIntensity = 2.2;
}
applyLoreStone();

// The Secondkeeper's Lore Stone on the Shoreline: same restore pattern —
// the starlight trail travels with the player, and the amber rune keeps
// the brighter glow it took on when first read.
function applyLoreStone2() {
  if (!game.lore2Read) return;
  player.setStarlightTrail(true);
  world.lore2RuneMat.emissiveIntensity = 2.2;
}
applyLoreStone2();

// The Meadowkeeper's Lore Stone in Sunspire Meadow: same restore pattern —
// the petal drift travels with the player, and the rose rune keeps the
// brighter glow it took on when first read.
function applyLoreStone3() {
  if (!game.lore3Read) return;
  player.setPetalDrift(true);
  world.lore3RuneMat.emissiveIntensity = 2.2;
}
applyLoreStone3();

// The Cliffkeeper's Lore Stone on Mistfall Heights: same restore pattern —
// the violet wisps travel with the player, and the violet rune keeps the
// brighter glow it took on when first read.
function applyLoreStone4() {
  if (!game.lore4Read) return;
  player.setWisps(true);
  world.lore4RuneMat.emissiveIntensity = 2.2;
}
applyLoreStone4();

// The Stormkeeper's Lore Stone on Stormwatch Shore: same restore pattern —
// the storm motes travel with the player, and the cyan rune keeps the
// brighter glow it took on when first read.
function applyLoreStone5() {
  if (!game.lore5Read) return;
  player.setStormMotes(true);
  world.lore5RuneMat.emissiveIntensity = 2.2;
}
applyLoreStone5();

// The Duskkeeper's Lore Stone on Duskfall Headland: same restore pattern —
// the dusk embers travel with the player, and the ember rune keeps the
// brighter glow it took on when first read.
function applyLoreStone6() {
  if (!game.lore6Read) return;
  player.setDuskEmbers(true);
  world.lore6RuneMat.emissiveIntensity = 2.2;
}
applyLoreStone6();

// The Wrackkeeper's Lore Stone on The Wrackshore: same restore pattern —
// the gull motes travel with the player, and the indigo rune keeps the
// brighter glow it took on when first read.
function applyLoreStone7() {
  if (!game.lore7Read) return;
  player.setGullMotes(true);
  world.lore7RuneMat.emissiveIntensity = 2.2;
}
applyLoreStone7();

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
    if (id === 'offering') {
      if (game.offerShard(ev)) {
        audio.craft();
        applyOfferings();
        ui.toast(`🌟 Starlight Offering ${game.offerings}/${OFFERING_MAX} — the Obelisk's crown grows, and your stride quickens!`);
        ui.refresh();
      }
      return;
    }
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
    else {
      // Post-finale, the Obelisk itself is the offering altar: pressing E
      // here makes a Starlight Offering when the player can afford one.
      const ev = [];
      if (game.offerShard(ev)) {
        audio.craft();
        applyOfferings();
        ui.toast(`🌟 Starlight Offering ${game.offerings}/${OFFERING_MAX} — the Obelisk's crown grows, and your stride quickens!`);
        ui.refresh();
      } else if (game.offerings >= OFFERING_MAX) ui.toast('🌌 The Obelisk blazes, fully crowned in starlight.');
      else ui.toast(`🔷 The Obelisk accepts Starlight Offerings of ${OFFERING_COST} shards — you carry ${game.balance}.`);
    }
  } else if (currentInteract.id === 'lorestone') {
    const r = game.readLoreStone(events);
    if (r === 'read') {
      applyLoreStone();
      audio.unlock();
      handleEvents(events);
      ui.toast('📜 “Before the Obelisk woke, the Firstkeeper lit this grove so the island would remember being young.” — Fireflies rise to travel with you. (+15 XP)', 5600);
    } else ui.toast('📜 The Lore Stone’s runes glow softly. The fireflies remember you.');
  } else if (currentInteract.id === 'lorestone2') {
    const r = game.readLoreStone2(events);
    if (r === 'read') {
      applyLoreStone2();
      audio.unlock();
      handleEvents(events);
      ui.toast('📜 “The Firstkeeper watched the grove. I watched the tide — everything the island lets go of, it first teaches to shine.” — Starlight gathers at your heels as you walk. (+15 XP)', 5600);
    } else ui.toast('📜 The Second Lore Stone’s runes glow softly. The shore remembers you.');
  } else if (currentInteract.id === 'lorestone3') {
    const r = game.readLoreStone3(events);
    if (r === 'read') {
      applyLoreStone3();
      audio.unlock();
      handleEvents(events);
      ui.toast('📜 “The grove-keeper watched the trees, and the shore-keeper watched the tide. I kept the meadow, where every journey starts — so no traveller would ever begin alone.” — Petals rise to drift with you. (+15 XP)', 5600);
    } else ui.toast('📜 The Third Lore Stone’s runes glow softly. The meadow remembers you.');
  } else if (currentInteract.id === 'lorestone4') {
    const r = game.readLoreStone4(events);
    if (r === 'read') {
      applyLoreStone4();
      audio.unlock();
      handleEvents(events);
      ui.toast('📜 “Three keepers watched below — the trees, the tide, the road’s beginning. I kept the heights, where the island throws its weather at the sea, and from here we saw every traveller coming. Climb well.” — Violet wisps rise to drift at your shoulders. (+15 XP)', 5600);
    } else ui.toast('📜 The Fourth Lore Stone’s runes glow softly. The heights remember you.');
  } else if (currentInteract.id === 'lorestone5') {
    const r = game.readLoreStone5(events);
    if (r === 'read') {
      applyLoreStone5();
      audio.unlock();
      handleEvents(events);
      ui.toast('📜 “Four keepers watched the island’s green and growing places. I kept the shore where the weather lands first — every storm this island survives makes its calm worth more. Stand fast.” — Storm motes rise to swirl at your feet. (+15 XP)', 5600);
    } else ui.toast('📜 The Fifth Lore Stone’s runes glow softly. The shore remembers you.');
  } else if (currentInteract.id === 'lorestone6') {
    const r = game.readLoreStone6(events);
    if (r === 'read') {
      applyLoreStone6();
      audio.unlock();
      handleEvents(events);
      ui.toast('📜 “Five keepers watched the island’s bright hours. I kept the hour after — the headland where the light goes down and everything the day stirred up settles. Nothing here is lost at dusk. It is only being kept.” — Dusk embers rise to drift at your back. (+15 XP)', 5600);
    } else ui.toast('📜 The Sixth Lore Stone’s runes glow softly. The headland remembers you.');
  } else if (currentInteract.id === 'lorestone7') {
    const r = game.readLoreStone7(events);
    if (r === 'read') {
      applyLoreStone7();
      audio.unlock();
      handleEvents(events);
      ui.toast('📜 “Six keepers kept the island’s places. I kept what the island could not hold — everything the sea carried off, and everything it carried back changed. Walk the wrackline after a storm, traveller: loss, properly gathered, is a kind of harvest.” — Gull motes rise to circle above you. (+15 XP)', 5600);
    } else ui.toast('📜 The Seventh Lore Stone’s runes glow softly. The wrackshore remembers you.');
  }
}

// ---------- Objective guidance (HUD compass + in-world beacon) ----------
// Zone anchor points for landmark objectives (mirrors the zoneAt centers in
// world.js; landmarks carry no coordinates of their own).
const LANDMARK_SPOTS = { 'lm-forest': [-20, 2], 'lm-waterfall': [-15, -27], 'lm-cave': [41, 3], 'lm-ruins': [-14, 30], 'lm-springs': [26, -26], 'lm-grove': [-34, -2], 'lm-shore': [18, 42], 'lm-meadow': [-10, 18], 'lm-heights': [-27, -37], 'lm-temple': [0, -8], 'lm-sanctuary': [16, 20], 'lm-gale': [4, 39], 'lm-dusk': [-36, -24], 'lm-north': [14, -40], 'lm-tideglass': [30, 30], 'lm-wrack': [-27, 37], 'lm-keel': [44, 16], 'lm-lee': [-44, -14] };
const _camDir = new THREE.Vector3();
// Proximity ping: inside PING_RANGE of the objective, a soft audio cue
// repeats — its interval shrinking (and strength rising) as the player
// closes in, so the target can be homed in on by ear as well as by eye.
const PING_RANGE = 26;
let pingNextAt = 0;

function currentObjective() {
  if (game.questStage === 0) return { x: 16, z: 20, y: world.sanctuaryStone.position.y, label: 'Sanctuary Stone' };
  let best = null, bestD = Infinity;
  for (const s of SHARDS) {
    if (game.collected.has(s.id)) continue;
    const d = Math.hypot(player.pos.x - s.pos[0], player.pos.z - s.pos[1]);
    if (d < bestD) { bestD = d; const m = world.shardMeshes.get(s.id); best = { x: s.pos[0], z: s.pos[1], y: m ? m.position.y : 0, label: s.name }; }
  }
  if (game.questStage === 2 && game.hasResonance) return { x: 0, z: -8, y: world.obCrystal.position.y, label: 'The Obelisk' };
  if (best) return best;
  if (game.questStage >= 3) {
    for (const lm of LANDMARKS) {
      if (game.landmarks.has(lm.id)) continue;
      const spot = LANDMARK_SPOTS[lm.id]; if (!spot) continue;
      const d = Math.hypot(player.pos.x - spot[0], player.pos.z - spot[1]);
      if (d < bestD) { bestD = d; best = { x: spot[0], z: spot[1], y: terrainHeight(spot[0], spot[1]) + 2, label: lm.name }; }
    }
  }
  return best;
}

function updateGuidance(t) {
  if (!playing) { world.beacon.visible = false; ui.setCompass(null); pingNextAt = 0; return; }
  if (paused) return; // frozen with the rest of the HUD state
  const o = currentObjective();
  if (!o) { world.beacon.visible = false; ui.setCompass(null); pingNextAt = 0; return; }
  world.beacon.visible = true;
  world.beacon.position.set(o.x, o.y + 11.5, o.z);
  world.beacon.material.opacity = 0.15 + Math.sin(t * 2.2) * 0.06;
  camera.getWorldDirection(_camDir);
  const tx = o.x - player.pos.x, tz = o.z - player.pos.z;
  const dist = Math.hypot(tx, tz);
  const angle = Math.atan2(_camDir.x * tz - _camDir.z * tx, _camDir.x * tx + _camDir.z * tz);
  ui.setCompass(angle, `${o.label} · ${Math.max(1, Math.round(dist))}m`);
  // Ping scheduling: silent outside the band; inside it, every 1.6s at the
  // band edge quickening to every 0.5s point-blank, strength rising to match.
  if (dist <= PING_RANGE && t >= pingNextAt) {
    const closeness = 1 - dist / PING_RANGE; // 0 at the band edge → 1 on target
    audio.ping(0.25 + closeness * 0.75);
    pingNextAt = t + 1.6 - closeness * 1.1;
  }
}

const clock = new THREE.Clock();
let autosave = 0;

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // While paused, keep consuming input so a queued Esc/P (or gamepad Menu)
  // press unpauses — previously the queue was never read while paused, so the
  // press sat there and bounced the game straight back into pause the frame
  // after a Resume click, and Esc could never unpause at all.
  if (playing && paused) {
    const inp = input.read();
    if (inp.pause) { paused = false; ui.setPaused(false); game.save(); }
  }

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
      if (currentInteract.id === 'lorestone' && game.loreRead) label = 'The Firstkeeper’s Lore Stone';
      if (currentInteract.id === 'lorestone2' && game.lore2Read) label = 'The Secondkeeper’s Lore Stone';
      if (currentInteract.id === 'lorestone3' && game.lore3Read) label = 'The Meadowkeeper’s Lore Stone';
      if (currentInteract.id === 'lorestone4' && game.lore4Read) label = 'The Cliffkeeper’s Lore Stone';
      if (currentInteract.id === 'lorestone5' && game.lore5Read) label = 'The Stormkeeper’s Lore Stone';
      if (currentInteract.id === 'lorestone6' && game.lore6Read) label = 'The Duskkeeper’s Lore Stone';
      if (currentInteract.id === 'lorestone7' && game.lore7Read) label = 'The Wrackkeeper’s Lore Stone';
      if (currentInteract.id === 'obelisk' && game.questStage >= 3) {
        label = game.offerings >= OFFERING_MAX ? 'Behold the Crowned Obelisk'
          : game.balance >= OFFERING_COST ? `Offer ${OFFERING_COST} shards — Starlight Offering ${game.offerings + 1}/${OFFERING_MAX}`
          : 'The Awakened Obelisk (offerings need 2 shards)';
      }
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

  updateGuidance(t);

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
