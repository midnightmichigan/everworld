import * as THREE from 'three';

// ---------- Terrain height (single source of truth: mesh, physics, placement) ----------
function smoothstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function gauss(x, z, cx, cz, r) { const d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz); return Math.exp(-d2 / (r * r)); }
function blendTo(cur, target, w) { return cur * (1 - w) + target * w; }

export function terrainHeight(x, z) {
  let h = 2.0 * Math.sin(x * 0.075) * Math.cos(z * 0.06)
        + 1.3 * Math.sin(x * 0.021 + 1.7) * Math.sin(z * 0.033 + 0.6)
        + 0.6 * Math.sin(x * 0.16 + 0.4) * Math.cos(z * 0.14)
        + 1.6;
  const r = Math.hypot(x, z);
  // Island falloff into the sea
  h = blendTo(h, -3.2, smoothstep(46, 62, r));
  // Beach ring flatten
  h = blendTo(h, 0.5, smoothstep(40, 47, r) * (1 - smoothstep(47, 54, r)) * 0.7);
  // Temple plateau (center-north)
  h = blendTo(h, 3.4, gauss(x, z, 0, -8, 11) * 0.92);
  // Sanctuary flat (east meadow)
  h = blendTo(h, 1.3, gauss(x, z, 16, 20, 9) * 0.9);
  // Waterfall ridge (north-west heights)
  h += 8.5 * gauss(x, z, -22, -42, 13);
  // Plunge pool basin below the falls
  h = blendTo(h, 0.1, gauss(x, z, -15, -27, 6.5) * 0.85);
  // Ember Springs basin (north-east)
  h = blendTo(h, 1.05, gauss(x, z, 26, -26, 9.5) * 0.9);
  // Geyser mound at the basin's west edge
  h += 2.6 * gauss(x, z, 21, -32, 4.5);
  // Cave mound (east)
  h += 5.2 * gauss(x, z, 41, 3, 10);
  // Ruins terrace (south)
  h = blendTo(h, 1.8, gauss(x, z, -14, 30, 10) * 0.75);
  // Spawn meadow flat
  h = blendTo(h, 1.5, gauss(x, z, 0, 14, 8) * 0.85);
  return h;
}

export function zoneAt(x, z) {
  if (Math.hypot(x - (-15), z - (-27)) < 13) return { id: 'waterfall', label: 'Mistfall Cascade' };
  if (Math.hypot(x - 41, z - 3) < 12) return { id: 'cave', label: 'The Hollow Cave' };
  if (Math.hypot(x, z - (-8)) < 12 && Math.hypot(x - 0, z - (-8)) < 12) return { id: 'temple', label: 'Obelisk Terrace' };
  if (Math.hypot(x - 16, z - 20) < 10) return { id: 'sanctuary', label: 'Your Sanctuary' };
  if (Math.hypot(x - 26, z - (-26)) < 11) return { id: 'springs', label: 'Ember Springs' };
  if (Math.hypot(x + 14, z - 30) < 12) return { id: 'ruins', label: 'Sunken Ruins' };
  if (Math.hypot(x - (-34), z - (-2)) < 7) return { id: 'grove', label: 'Starwhisper Grove' };
  if (Math.hypot(x - (-24), z - (-40)) < 9) return { id: 'heights', label: 'Mistfall Heights' };
  if (Math.hypot(x - 4, z - 39) < 8) return { id: 'gale', label: 'Stormwatch Shore' };
  if (Math.hypot(x - (-36), z - (-24)) < 7) return { id: 'dusk', label: 'Duskfall Headland' };
  if (Math.hypot(x - 14, z - (-40)) < 8) return { id: 'north', label: 'Northlight Strand' };
  if (Math.hypot(x - 30, z - 30) < 8) return { id: 'tideglass', label: 'Tideglass Flats' };
  if (Math.hypot(x - (-27), z - 37) < 8) return { id: 'wrack', label: 'The Wrackshore' };
  if (Math.hypot(x - 44, z - 16) < 7) return { id: 'keel', label: 'Keel Point' };
  if (Math.hypot(x - (-44), z - (-14)) < 6) return { id: 'lee', label: 'Leeward Shore' };
  if (x < -12 && z > -20 && z < 26) return { id: 'forest', label: 'Whisperwood' };
  if (Math.hypot(x, z) > 44) return { id: 'shore', label: 'The Shoreline' };
  return { id: 'meadow', label: 'Sunspire Meadow' };
}

// ---------- Shard + interactable layout ----------
export const SHARDS = [
  { id: 's1',  name: 'Meadowlight Shard',   icon: '🌼', zone: 'Sunspire Meadow',  pos: [4, 10],    desc: 'Warm to the touch. It hums when the wind crosses the meadow.' },
  { id: 's2',  name: 'Whisperwood Shard',   icon: '🌲', zone: 'Whisperwood',      pos: [-20, 8],   desc: 'Found beneath the oldest pine. Smells of rain and resin.' },
  { id: 's3',  name: 'Deepwood Shard',      icon: '🍄', zone: 'Whisperwood',      pos: [-28, -8],  desc: 'It grew among the mushrooms like it belonged there.' },
  { id: 's4',  name: 'Cascade Shard',       icon: '💧', zone: 'Mistfall Cascade', pos: [-15, -24], desc: 'Polished smooth by a thousand years of falling water.' },
  { id: 's5',  name: 'Clifftop Shard',      icon: '🦅', zone: 'Mistfall Heights', pos: [-24, -40], desc: 'From the top of the falls, the whole island fits in your hand.' },
  { id: 's6',  name: 'Hollow Shard',        icon: '🦇', zone: 'The Hollow Cave',  pos: [41, 1],    desc: 'It glows brighter in the dark of the cave. It was waiting.' },
  { id: 's7',  name: 'Echo Shard',          icon: '🔔', zone: 'The Hollow Cave',  pos: [44, 7],    desc: 'Strike it gently and the cave answers a second later.' },
  { id: 's8',  name: 'Ruins Shard',         icon: '🏛️', zone: 'Sunken Ruins',     pos: [-14, 31],  desc: 'Carved with the same spiral cut into the ruin columns.' },
  { id: 's9',  name: 'Tidepool Shard',      icon: '🐚', zone: 'The Shoreline',    pos: [30, 38],   desc: 'The tide left it behind like a gift it meant you to find.' },
  { id: 's10', name: 'Driftwood Shard',     icon: '🌊', zone: 'The Shoreline',    pos: [-36, 26],  desc: 'Salt-crusted and singing faintly of somewhere else.' },
  { id: 's11', name: 'Terrace Shard',       icon: '☀️', zone: 'Obelisk Terrace',  pos: [5, -13],   desc: 'It points, always, toward the Obelisk — like a compass needle.' },
  { id: 's12', name: 'Sanctuary Shard',     icon: '🏡', zone: 'Your Sanctuary',   pos: [20, 24],   desc: 'The first piece of home you ever found on this island.' },
  { id: 's13', name: 'Ember Shard',         icon: '🔥', zone: 'Ember Springs',    pos: [23.5, -28.5], desc: 'Warm as a held hand. The springs keep it at exactly bath temperature.' },
  { id: 's14', name: 'Steamglass Shard',    icon: '🌫️', zone: 'Ember Springs',    pos: [31.5, -24],   desc: 'Frosted like glass breathed on — though nothing here ever gets cold.' },
  { id: 's15', name: 'Geyser Shard',        icon: '⛲', zone: 'Ember Springs',    pos: [21, -30.5],   desc: 'It ticks softly, building pressure, then sighs it all away.' },
];
export const LANDMARKS = [
  { id: 'lm-forest', name: 'Whisperwood', icon: '🌲', desc: 'A pine forest old enough to have opinions.' },
  { id: 'lm-waterfall', name: 'Mistfall Cascade', icon: '💦', desc: 'The island\'s heartbeat, falling forever.' },
  { id: 'lm-cave', name: 'The Hollow Cave', icon: '🕳️', desc: 'Something slept here once. Politely, you don\'t ask what.' },
  { id: 'lm-ruins', name: 'Sunken Ruins', icon: '🏛️', desc: 'Whoever built these loved spirals — and left in a hurry.' },
  { id: 'lm-springs', name: 'Ember Springs', icon: '♨️', desc: 'The island runs hot here — water rises steaming from stone that never cools.' },
  { id: 'lm-grove', name: 'Starwhisper Grove', icon: '🌿', desc: 'A stone circle deep in the Whisperwood that the forest keeps to itself. Something is written there.' },
  { id: 'lm-shore', name: 'The Shoreline', icon: '🌊', desc: 'Where the island lets go of everything it holds. On the south-east shore, a second stone is written on.' },
  { id: 'lm-meadow', name: 'Sunspire Meadow', icon: '🌼', desc: 'Where every journey on the island begins. West of the spawn hollow, a third stone is written on.' },
  { id: 'lm-heights', name: 'Mistfall Heights', icon: '⛰️', desc: 'The clifftop above the Cascade, where the island shrugs off the sea wind. On its edge, a fourth stone is written on.' },
  { id: 'lm-temple', name: 'Obelisk Terrace', icon: '🗿', desc: 'The stepped terrace at the island\'s heart, where the Obelisk has waited longer than anyone remembers.' },
  { id: 'lm-sanctuary', name: 'Your Sanctuary', icon: '🏡', desc: 'The eastern meadow platform you woke — the island\'s heart, and yours.' },
  { id: 'lm-gale', name: 'Stormwatch Shore', icon: '🌬️', desc: 'The south shore, where the island faces its weather head-on. Among the driftwood posts, a fifth stone is written on.' },
  { id: 'lm-dusk', name: 'Duskfall Headland', icon: '🌇', desc: 'The north-west headland, where the island watches its own light go down. Among the burnt sentinels, a sixth stone is written on.' },
  { id: 'lm-north', name: 'Northlight Strand', icon: '🧭', desc: 'The long north beach, where the island faces the open water and the wind never quite stops.' },
  { id: 'lm-tideglass', name: 'Tideglass Flats', icon: '🔍', desc: 'A glassy east flat the tide polishes twice a day — everything it leaves behind is smooth, and some of it shines.' },
  { id: 'lm-wrack', name: 'The Wrackshore', icon: '🦴', desc: 'The south-west shore, where the island gathers everything the sea gives back. Among the ribs of a wreck, a seventh stone is written on.' },
  { id: 'lm-keel', name: 'Keel Point', icon: '⚓', desc: 'The island\'s east point — first landfall for anything arriving on the current, and the last thing leaving ships see.' },
  { id: 'lm-lee', name: 'Leeward Shore', icon: '🌅', desc: 'The west shore in the island\'s own lee, where the wind arrives already spent and the water lies calmest.' },
];

// ---------- Procedural canvas textures ----------
function canvasTexture(size, draw) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  draw(cv.getContext('2d'), size);
  const tx = new THREE.CanvasTexture(cv);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  return tx;
}
function groundTexture() {
  return canvasTexture(256, (g, s) => {
    g.fillStyle = '#4a7c43'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const sh = 90 + Math.random() * 70;
      g.fillStyle = `rgba(${sh * 0.55},${sh},${sh * 0.5},${0.16 + Math.random() * 0.2})`;
      g.fillRect(Math.random() * s, Math.random() * s, 2, 2 + Math.random() * 3);
    }
  });
}
function waterStreakTexture() {
  const tx = canvasTexture(128, (g, s) => {
    g.fillStyle = 'rgba(170,220,255,0.0)'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(230,248,255,${0.25 + Math.random() * 0.5})`;
      g.lineWidth = 1 + Math.random() * 2;
      const x = Math.random() * s;
      g.beginPath(); g.moveTo(x, Math.random() * s * 0.4); g.lineTo(x + (Math.random() - 0.5) * 4, s); g.stroke();
    }
  });
  return tx;
}

// ---------- World construction ----------
export function buildWorld(scene) {
  const world = { shardMeshes: new Map(), updaters: [], interactables: [] };

  // Sky, fog, lights
  scene.background = new THREE.Color(0x87bfe8);
  scene.fog = new THREE.Fog(0xa8cdea, 55, 150);
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3d6038, 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.6);
  sun.position.set(38, 55, 22); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -60; sun.shadow.camera.right = 60; sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
  sun.shadow.camera.far = 160; sun.shadow.bias = -0.0006;
  scene.add(sun); world.sun = sun;
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
  sunBall.position.set(120, 150, -190); scene.add(sunBall);

  // Terrain
  const SEG = 120, SIZE = 150;
  const terrGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  terrGeo.rotateX(-Math.PI / 2);
  const posAttr = terrGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color(0x58a34c), cSand = new THREE.Color(0xd9c08a), cRock = new THREE.Color(0x8a8578), cDeep = new THREE.Color(0x2e5d46);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), z = posAttr.getZ(i);
    const h = terrainHeight(x, z);
    posAttr.setY(i, h);
    const r = Math.hypot(x, z);
    let c = cGrass.clone();
    if (h < 0.9) c = cSand.clone().lerp(cGrass, Math.max(0, h / 0.9));
    if (h > 6.5) c = cRock.clone().lerp(cGrass, Math.max(0, (10 - h) / 3.5));
    if (r > 52) c = cSand.clone().lerp(cDeep, smoothstep(52, 62, r));
    const jitter = 0.92 + Math.random() * 0.16;
    colors[i * 3] = c.r * jitter; colors[i * 3 + 1] = c.g * jitter; colors[i * 3 + 2] = c.b * jitter;
  }
  terrGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrGeo.computeVertexNormals();
  const gtex = groundTexture(); gtex.repeat.set(28, 28);
  const terrain = new THREE.Mesh(terrGeo, new THREE.MeshStandardMaterial({ map: gtex, vertexColors: true, roughness: 1 }));
  terrain.receiveShadow = true; scene.add(terrain);

  // Sea
  const sea = new THREE.Mesh(new THREE.CircleGeometry(160, 48),
    new THREE.MeshPhongMaterial({ color: 0x2e7fc2, transparent: true, opacity: 0.82, shininess: 140, specular: 0x99d4ff }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0.35; scene.add(sea);
  world.updaters.push((t) => { sea.material.opacity = 0.78 + Math.sin(t * 0.7) * 0.05; });

  // Plunge pool
  const pool = new THREE.Mesh(new THREE.CircleGeometry(6.4, 28),
    new THREE.MeshPhongMaterial({ color: 0x3fa7d6, transparent: true, opacity: 0.85, shininess: 160 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(-15, 0.5, -27); scene.add(pool);

  // ---- Trees ----
  // Draw-call reduction (2026-11-21): the forest used to be ~85 Groups of
  // 3 meshes each (~255 draw calls, doubled again by the shadow pass) — the
  // main frame-rate risk on phones / Xbox Edge. The trees are static, so
  // each repeated part (trunks, cone layers, canopy blobs) is now ONE
  // InstancedMesh; per-tree variety (position, scale, rotation, cone-vs-blob
  // shape, leaf colour) lives in the instance matrices / instance colours.
  // Leaf colour moves from 4 shared materials to instance colours on a
  // single white material — the rendered colours are unchanged.
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const leafColors = [0x2f7a3d, 0x3c8a44, 0x57a047, 0x2a6e4f].map((c) => new THREE.Color(c));
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.6, 6);
  const coneGeo = new THREE.ConeGeometry(1.6, 3.4, 7);
  const blobGeo = new THREE.IcosahedronGeometry(1.5, 0);
  const treeSpecs = [];
  let planted = 0, guard = 0;
  while (planted < 85 && guard++ < 900) {
    const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 44;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = terrainHeight(x, z);
    if (h < 0.9 || h > 7.5) continue;
    if (Math.hypot(x - 16, z - 20) < 8 || Math.hypot(x, z + 8) < 10 || Math.hypot(x, z - 14) < 6) continue;
    if (Math.hypot(x + 14, z - 30) < 8 || Math.hypot(x + 15, z + 27) < 8) continue;
    if (Math.hypot(x - 26, z + 26) < 9) continue;
    if (Math.hypot(x + 34, z - 2) < 8) continue; // Starwhisper Grove clearing stays open
    if (Math.hypot(x - 18, z - 42) < 6) continue; // Secondkeeper's stone clearing on the shore stays open
    if (Math.hypot(x + 10, z - 18) < 6) continue; // Meadowkeeper's stone ring west of spawn stays open
    if (Math.hypot(x + 27, z + 37) < 6) continue; // Cliffkeeper's stone clearing on the heights stays open
    if (Math.hypot(x - 4, z - 39) < 6) continue; // Stormkeeper's stone clearing on the south shore stays open
    if (Math.hypot(x + 36, z + 24) < 6) continue; // Duskkeeper's stone clearing on the headland stays open
    if (Math.hypot(x + 27, z - 37) < 6) continue; // Wrackkeeper's stone clearing on the wrackshore stays open
    treeSpecs.push({
      x, z, y: h - 0.1,
      s: 0.8 + Math.random() * 0.9,
      color: leafColors[Math.floor(Math.random() * leafColors.length)],
      cone: Math.random() < 0.55,
      rot: Math.random() * Math.PI * 2,
    });
    planted++;
  }
  // Compose each part's world matrix as groupTransform × partLocal — exactly
  // the transform the old per-tree Group applied to its child meshes.
  const _up = new THREE.Vector3(0, 1, 0);
  const _gp = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gs = new THREE.Vector3();
  const _gm = new THREE.Matrix4(), _lm = new THREE.Matrix4();
  function instancedPart(geo, mat, specs, localPos, localScale, withColor, castShadow) {
    if (!specs.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, specs.length);
    specs.forEach((t, i) => {
      _gq.setFromAxisAngle(_up, t.rot);
      _gm.compose(_gp.set(t.x, t.y, t.z), _gq, _gs.set(t.s, t.s, t.s));
      _lm.makeScale(localScale, localScale, localScale).setPosition(localPos[0], localPos[1], localPos[2]);
      mesh.setMatrixAt(i, _gm.multiply(_lm));
      if (withColor) mesh.setColorAt(i, t.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = castShadow;
    mesh.frustumCulled = false; // instances span the island; geometry bounds alone would cull wrongly
    scene.add(mesh);
  }
  const coneTrees = treeSpecs.filter((t) => t.cone);
  const blobTrees = treeSpecs.filter((t) => !t.cone);
  instancedPart(trunkGeo, trunkMat, treeSpecs, [0, 0.8, 0], 1, false, true);
  instancedPart(coneGeo, leafMat, coneTrees, [0, 3.1, 0], 1, true, true);
  instancedPart(coneGeo, leafMat, coneTrees, [0, 4.6, 0], 0.68, true, true);
  instancedPart(blobGeo, leafMat, blobTrees, [0, 2.9, 0], 1, true, true);
  instancedPart(blobGeo, leafMat, blobTrees, [0.8, 3.7, 0.3], 0.7, true, false); // upper blob never cast a shadow in the Group version

  // ---- Rocks ----
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8d887c, roughness: 1, flatShading: true });
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 34; i++) {
    const a = Math.random() * Math.PI * 2, r = 10 + Math.random() * 44;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrainHeight(x, z);
    if (h < 0.7) continue;
    if (Math.hypot(x + 34, z - 2) < 6.5) continue; // keep the grove circle clear of stray rocks
    if (Math.hypot(x - 18, z - 42) < 5) continue; // keep the shore stone clear of stray rocks
    if (Math.hypot(x + 10, z - 18) < 5) continue; // keep the meadow stone clear of stray rocks
    if (Math.hypot(x + 27, z + 37) < 5) continue; // keep the heights stone clear of stray rocks
    if (Math.hypot(x - 4, z - 39) < 5) continue; // keep the gale stone clear of stray rocks
    if (Math.hypot(x + 36, z + 24) < 5) continue; // keep the dusk stone clear of stray rocks
    if (Math.hypot(x + 27, z - 37) < 5) continue; // keep the wrack stone clear of stray rocks
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(x, h + 0.1, z);
    rock.scale.set(0.5 + Math.random() * 1.6, 0.4 + Math.random() * 1.1, 0.5 + Math.random() * 1.6);
    rock.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    rock.castShadow = true; rock.receiveShadow = true; scene.add(rock);
  }

  // ---- Waterfall ----
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x7b766b, roughness: 1, flatShading: true });
  const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(7.5, 0), cliffMat);
  cliff.scale.set(1.5, 1.05, 1.1); cliff.position.set(-19, 6.4, -35); cliff.castShadow = true; scene.add(cliff);
  const cliff2 = new THREE.Mesh(new THREE.DodecahedronGeometry(5.5, 0), cliffMat);
  cliff2.scale.set(1.3, 0.9, 1); cliff2.position.set(-10.5, 5.2, -34); scene.add(cliff2);
  const wtex = waterStreakTexture();
  const fallsMat = new THREE.MeshBasicMaterial({ map: wtex, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, color: 0xcfeaff });
  const falls = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 9.6, 1, 1), fallsMat);
  falls.position.set(-15.4, 5.6, -31.6); falls.rotation.x = 0.1; scene.add(falls);
  world.updaters.push((t, dt) => { wtex.offset.y -= dt * 0.85; });
  // Foam particles
  const foamN = 90, foamPos = new Float32Array(foamN * 3), foamVel = [];
  for (let i = 0; i < foamN; i++) {
    foamPos[i * 3] = -15.4 + (Math.random() - 0.5) * 3.6;
    foamPos[i * 3 + 1] = 1 + Math.random() * 9;
    foamPos[i * 3 + 2] = -31 + (Math.random() - 0.5) * 1.4;
    foamVel.push(3.4 + Math.random() * 2.6);
  }
  const foamGeo = new THREE.BufferGeometry();
  foamGeo.setAttribute('position', new THREE.BufferAttribute(foamPos, 3));
  const foam = new THREE.Points(foamGeo, new THREE.PointsMaterial({ color: 0xeaf8ff, size: 0.34, transparent: true, opacity: 0.85 }));
  scene.add(foam);
  world.updaters.push((t, dt) => {
    const p = foamGeo.attributes.position;
    for (let i = 0; i < foamN; i++) {
      let y = p.getY(i) - foamVel[i] * dt;
      if (y < 0.6) { y = 9.6 + Math.random(); p.setX(i, -15.4 + (Math.random() - 0.5) * 3.6); }
      p.setY(i, y);
    }
    p.needsUpdate = true;
  });

  // ---- Ruins ----
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb0a58e, roughness: 0.95 });
  const colGeo = new THREE.CylinderGeometry(0.55, 0.62, 4.6, 10);
  const ruinPos = [[-19, 27], [-14, 26.4], [-9, 27], [-19, 34], [-9, 34], [-14, 35]];
  ruinPos.forEach(([x, z], i) => {
    const broken = i % 3 === 2;
    const col = new THREE.Mesh(colGeo, stoneMat);
    col.scale.y = broken ? 0.45 : 1;
    col.position.set(x, terrainHeight(x, z) + 2.3 * col.scale.y, z);
    if (i === 4) { col.rotation.z = Math.PI / 2.15; col.position.y = terrainHeight(x, z) + 0.7; }
    col.castShadow = true; col.receiveShadow = true; scene.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), stoneMat);
    cap.position.set(x, terrainHeight(x, z) + (broken ? 2.2 : 4.85), z); cap.castShadow = true; scene.add(cap);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 1.4), stoneMat);
  lintel.position.set(-14, terrainHeight(-14, 26.4) + 5.1, 26.4); lintel.castShadow = true; scene.add(lintel);

  // ---- Ember Springs (hot-spring basin, north-east) ----
  // Stepping-stone trail in from the Obelisk Terrace edge — the zone's entry point.
  const stepGeo = new THREE.CylinderGeometry(0.85, 0.95, 0.16, 8);
  [[8, -14], [11, -16.5], [14, -18.5], [17, -20], [20, -21.5]].forEach(([x, z]) => {
    const st = new THREE.Mesh(stepGeo, stoneMat);
    st.position.set(x, terrainHeight(x, z) + 0.06, z);
    st.receiveShadow = true; scene.add(st);
  });
  // Steaming pools (warm mineral water over the flattened basin)
  const springWaterMat = new THREE.MeshPhongMaterial({ color: 0x53c2b8, transparent: true, opacity: 0.82, shininess: 170, specular: 0xcffcf4 });
  [[26, -26, 3.8], [31.5, -21.5, 2.6], [20.5, -21, 2.2]].forEach(([px, pz, pr]) => {
    const sp = new THREE.Mesh(new THREE.CircleGeometry(pr, 26), springWaterMat);
    sp.rotation.x = -Math.PI / 2;
    sp.position.set(px, terrainHeight(px, pz) + 0.18, pz);
    scene.add(sp);
  });
  world.updaters.push((t) => { springWaterMat.opacity = 0.78 + Math.sin(t * 0.9 + 1.7) * 0.05; });
  // Stone rim around the main pool
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.22, 8, 28), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(26, terrainHeight(26, -26) + 0.16, -26);
  rim.castShadow = true; rim.receiveShadow = true; scene.add(rim);
  // Satellite pool rims (build pass 8 polish): the two smaller pools get the
  // main pool's stone-rim treatment, scaled to their radii, so the basin
  // reads as one built place instead of one finished pool and two plain ones.
  [[31.5, -21.5, 2.6], [20.5, -21, 2.2]].forEach(([px, pz, pr]) => {
    const srim = new THREE.Mesh(new THREE.TorusGeometry(pr + 0.12, 0.17, 8, 24), stoneMat);
    srim.rotation.x = Math.PI / 2;
    srim.position.set(px, terrainHeight(px, pz) + 0.15, pz);
    srim.castShadow = true; srim.receiveShadow = true; scene.add(srim);
  });
  // A short stepping-stone link from the main pool across to the east pool.
  [[28.6, -24.2], [30.2, -22.8]].forEach(([x, z]) => {
    const st = new THREE.Mesh(stepGeo, stoneMat);
    st.position.set(x, terrainHeight(x, z) + 0.06, z);
    st.receiveShadow = true; scene.add(st);
  });
  // Geyser cone on the mound
  const geyser = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.6, 8), cliffMat);
  geyser.position.set(21, terrainHeight(21, -32) + 1.1, -32);
  geyser.castShadow = true; scene.add(geyser);
  // Glowing amber crystals around the pools (pulse gently, like the cave crystals)
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xff8c2e, emissiveIntensity: 1.3 });
  [[28.5, -29.5, 0.65], [23, -29, 0.45], [30, -23.5, 0.5], [24.5, -20.5, 0.38], [33.5, -19.5, 0.42], [19, -23.5, 0.4]].forEach(([x, z, s]) => {
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(s), amberMat);
    cr.position.set(x, terrainHeight(x, z) + s * 0.7, z);
    cr.rotation.set(0.3, Math.random() * 3, 0.15);
    cr.castShadow = true; scene.add(cr);
  });
  world.updaters.push((t) => { amberMat.emissiveIntensity = 1.15 + Math.sin(t * 1.6) * 0.3; });
  // Steam particles rising off the pools and the geyser (foam pattern, inverted)
  const steamAnchors = [[26, -26], [31.5, -21.5], [21, -32]];
  const steamN = 70, steamPos = new Float32Array(steamN * 3), steamVel = [], steamBase = [];
  for (let i = 0; i < steamN; i++) {
    const a = steamAnchors[i % steamAnchors.length];
    const base = terrainHeight(a[0], a[1]) + 0.4;
    steamBase.push(base);
    steamPos[i * 3] = a[0] + (Math.random() - 0.5) * 2.2;
    steamPos[i * 3 + 1] = base + Math.random() * 3.4;
    steamPos[i * 3 + 2] = a[1] + (Math.random() - 0.5) * 2.2;
    steamVel.push(0.55 + Math.random() * 0.7);
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, transparent: true, opacity: 0.38, depthWrite: false }));
  scene.add(steam);
  world.updaters.push((t, dt) => {
    const p = steamGeo.attributes.position;
    for (let i = 0; i < steamN; i++) {
      let y = p.getY(i) + steamVel[i] * dt;
      if (y > steamBase[i] + 3.8) {
        const a = steamAnchors[i % steamAnchors.length];
        y = steamBase[i] + 0.2;
        p.setX(i, a[0] + (Math.random() - 0.5) * 2.2);
        p.setZ(i, a[1] + (Math.random() - 0.5) * 2.2);
      }
      p.setY(i, y);
    }
    p.needsUpdate = true;
  });

  // ---- Starwhisper Grove (hidden stone circle, deep Whisperwood) ----
  // A second discovery beat beyond the quest line: nothing points here until
  // the post-finale catalog guidance names the grove, and the trees/rocks
  // above keep the clearing open. At its heart stands the Firstkeeper's Lore
  // Stone — reading it (interactable below) grants XP and the firefly
  // companions (player.js setFireflies), a purely cosmetic reward.
  const gx = -34, gz = -2, gH = terrainHeight(gx, gz);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const x = gx + Math.cos(a) * 4.2, z = gz + Math.sin(a) * 4.2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.9, 0.45), stoneMat);
    st.position.set(x, terrainHeight(x, z) + 0.85, z);
    st.rotation.set((Math.random() - 0.5) * 0.09, -a + Math.PI / 2, (Math.random() - 0.5) * 0.09);
    st.castShadow = true; st.receiveShadow = true; scene.add(st);
  }
  const loreSlab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.35), stoneMat);
  loreSlab.position.set(gx, gH + 0.95, gz); loreSlab.rotation.x = -0.1;
  loreSlab.castShadow = true; loreSlab.receiveShadow = true; scene.add(loreSlab);
  // The rune: a small emissive stone set into the slab's face. It pulses
  // gently while unread; main.js raises its glow for good once the lore is
  // read (applyLoreStone), the same tell the Sanctuary Stone uses.
  const loreRuneMat = new THREE.MeshStandardMaterial({ color: 0xa8ffd8, emissive: 0x2ee6a8, emissiveIntensity: 0.9, roughness: 0.3 });
  const loreRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), loreRuneMat);
  loreRune.position.set(gx, gH + 1.35, gz + 0.26); scene.add(loreRune);
  world.loreRuneMat = loreRuneMat;
  world.updaters.push((t) => { loreRune.rotation.y = t * 0.6; });
  world.loreStonePos = new THREE.Vector3(gx, gH, gz);
  world.interactables.push({ id: 'lorestone', pos: world.loreStonePos, radius: 3.4, label: 'Read the Lore Stone' });
  // Fireflies drifting over the circle (foam/steam particle pattern)
  const flyN = 36, flyPos = new Float32Array(flyN * 3), flyBase = [], flyPhase = [];
  for (let i = 0; i < flyN; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 5;
    const bx = gx + Math.cos(a) * rr, bz = gz + Math.sin(a) * rr;
    flyBase.push([bx, terrainHeight(bx, bz), bz]);
    flyPhase.push(Math.random() * Math.PI * 2);
    flyPos[i * 3] = bx; flyPos[i * 3 + 1] = flyBase[i][1] + 1 + Math.random() * 1.6; flyPos[i * 3 + 2] = bz;
  }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ color: 0xd8ffa8, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false }));
  scene.add(flies);
  world.updaters.push((t) => {
    const p = flyGeo.attributes.position;
    for (let i = 0; i < flyN; i++) {
      const [bx, by, bz] = flyBase[i], ph = flyPhase[i];
      p.setX(i, bx + Math.sin(t * 0.4 + ph) * 0.7);
      p.setY(i, by + 1.4 + Math.sin(t * 0.8 + ph * 1.7) * 0.5);
      p.setZ(i, bz + Math.cos(t * 0.33 + ph) * 0.7);
    }
    p.needsUpdate = true;
  });

  // ---- The Secondkeeper's Lore Stone (south-east Shoreline) ----
  // The second lore stone, twin to the Firstkeeper's in Starwhisper Grove.
  // The Shoreline was the emptiest region on the island — two shards, no
  // landmark, nothing that pointed there — so the stone stands alone on the
  // south-east shore at (18, 42), catalogued by the new lm-shore landmark.
  // Reading it (interactable below) grants +15 XP and the starlight trail
  // cosmetic (player.js setStarlightTrail). The trees/rocks above keep its
  // clearing open.
  const shx = 18, shz = 42, shH = terrainHeight(shx, shz);
  // Three weathered standing stones arc behind the slab, backs to the sea.
  for (let i = 0; i < 3; i++) {
    const a = 0.75 + i * 0.42; // centred on the seaward bearing from the island's heart
    const x = shx + Math.cos(a) * 3.4, z = shz + Math.sin(a) * 3.4;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.6, 0.4), stoneMat);
    st.position.set(x, terrainHeight(x, z) + 0.7, z);
    st.rotation.set((Math.random() - 0.5) * 0.14, -a + Math.PI / 2, (Math.random() - 0.5) * 0.14);
    st.castShadow = true; st.receiveShadow = true; scene.add(st);
  }
  const loreSlab2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.35), stoneMat);
  loreSlab2.position.set(shx, shH + 0.95, shz); loreSlab2.rotation.x = -0.1; loreSlab2.rotation.z = 0.04;
  loreSlab2.castShadow = true; loreSlab2.receiveShadow = true; scene.add(loreSlab2);
  // The rune: amber, where the Firstkeeper's is green — the two stones are
  // tellable apart at a glance. It pulses gently while unread; main.js
  // raises its glow for good once read (applyLoreStone2).
  const lore2RuneMat = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xff9d2e, emissiveIntensity: 0.9, roughness: 0.3 });
  const lore2Rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), lore2RuneMat);
  lore2Rune.position.set(shx, shH + 1.35, shz + 0.26); scene.add(lore2Rune);
  world.lore2RuneMat = lore2RuneMat;
  world.updaters.push((t) => { lore2Rune.rotation.y = -t * 0.6; });
  world.loreStone2Pos = new THREE.Vector3(shx, shH, shz);
  world.interactables.push({ id: 'lorestone2', pos: world.loreStone2Pos, radius: 3.4, label: 'Read the Second Lore Stone' });

  // ---- The Meadowkeeper's Lore Stone (Sunspire Meadow) ----
  // The third lore stone, twin to the Firstkeeper's in Starwhisper Grove
  // and the Secondkeeper's on the Shoreline. Sunspire Meadow was the last
  // region with nothing of its own — one shard, no landmark, no
  // interactable — so the stone stands in the open meadow west of the
  // spawn hollow at (-10, 18), where every traveller arrives, catalogued
  // by the new lm-meadow landmark. Reading it (interactable below) grants
  // +15 XP and the petal drift cosmetic (player.js setPetalDrift). The
  // trees/rocks above keep its ring clear.
  const mx = -10, mz = 18, mH = terrainHeight(mx, mz);
  // A low fairy ring of five short stones — the meadow's own silhouette,
  // distinct from the grove's tall ring and the shore's seaward arc.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const x = mx + Math.cos(a) * 3.1, z = mz + Math.sin(a) * 3.1;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.4), stoneMat);
    st.position.set(x, terrainHeight(x, z) + 0.42, z);
    st.rotation.set((Math.random() - 0.5) * 0.1, -a + Math.PI / 2, (Math.random() - 0.5) * 0.1);
    st.castShadow = true; st.receiveShadow = true; scene.add(st);
  }
  const loreSlab3 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.35), stoneMat);
  loreSlab3.position.set(mx, mH + 0.95, mz); loreSlab3.rotation.x = -0.1; loreSlab3.rotation.z = -0.03;
  loreSlab3.castShadow = true; loreSlab3.receiveShadow = true; scene.add(loreSlab3);
  // The rune: rose, where the Firstkeeper's is green and the Secondkeeper's
  // amber — the three stones are tellable apart at a glance. It pulses
  // gently while unread; main.js raises its glow for good once read
  // (applyLoreStone3).
  const lore3RuneMat = new THREE.MeshStandardMaterial({ color: 0xffd3e2, emissive: 0xff5c8a, emissiveIntensity: 0.9, roughness: 0.3 });
  const lore3Rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), lore3RuneMat);
  lore3Rune.position.set(mx, mH + 1.35, mz + 0.26); scene.add(lore3Rune);
  world.lore3RuneMat = lore3RuneMat;
  world.updaters.push((t) => { lore3Rune.rotation.y = t * 0.45; });
  world.loreStone3Pos = new THREE.Vector3(mx, mH, mz);
  world.interactables.push({ id: 'lorestone3', pos: world.loreStone3Pos, radius: 3.4, label: 'Read the Third Lore Stone' });
  // Petals drifting over the ring (the grove fireflies' particle pattern,
  // slower and lower, on the meadow wind)
  const petN = 30, petPos = new Float32Array(petN * 3), petBase = [], petPhase = [];
  for (let i = 0; i < petN; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 4.4;
    const bx = mx + Math.cos(a) * rr, bz = mz + Math.sin(a) * rr;
    petBase.push([bx, terrainHeight(bx, bz), bz]);
    petPhase.push(Math.random() * Math.PI * 2);
    petPos[i * 3] = bx; petPos[i * 3 + 1] = petBase[i][1] + 0.7 + Math.random() * 1.4; petPos[i * 3 + 2] = bz;
  }
  const petGeo = new THREE.BufferGeometry();
  petGeo.setAttribute('position', new THREE.BufferAttribute(petPos, 3));
  const petals = new THREE.Points(petGeo, new THREE.PointsMaterial({ color: 0xffc2d9, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(petals);
  world.updaters.push((t) => {
    const p = petGeo.attributes.position;
    for (let i = 0; i < petN; i++) {
      const [bx, by, bz] = petBase[i], ph = petPhase[i];
      p.setX(i, bx + Math.sin(t * 0.3 + ph) * 0.8);
      p.setY(i, by + 1.2 + Math.sin(t * 0.55 + ph * 1.3) * 0.45);
      p.setZ(i, bz + Math.cos(t * 0.26 + ph) * 0.8);
    }
    p.needsUpdate = true;
  });

  // ---- The Cliffkeeper's Lore Stone (Mistfall Heights) ----
  // The fourth lore stone, twin to the Firstkeeper's in Starwhisper Grove,
  // the Secondkeeper's on the Shoreline, and the Meadowkeeper's in Sunspire
  // Meadow. Mistfall Heights was the last named place with nothing of its
  // own — the Clifftop Shard's zone in the catalog, but zoneAt called it
  // shoreline and no landmark catalogued it — so the stone stands on the
  // clifftop above the Cascade at (-27, -37), in the new heights zone,
  // catalogued by the new lm-heights landmark. Reading it (interactable
  // below) grants +15 XP and the violet wisps cosmetic (player.js
  // setWisps). The trees/rocks above keep its clearing open.
  const hx = -27, hz = -37, hH = terrainHeight(hx, hz);
  // A cairn of four stacked flat stones beside the slab — the heights' own
  // silhouette, the way travellers everywhere mark a summit: distinct from
  // the grove's tall ring, the shore's seaward arc, and the meadow's low
  // fairy ring.
  const cairnX = hx + 1.9, cairnZ = hz + 0.6;
  let cairnY = terrainHeight(cairnX, cairnZ);
  [1.15, 0.92, 0.7, 0.48].forEach((w, i) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, w * 0.8), stoneMat);
    slab.position.set(cairnX, cairnY + 0.21, cairnZ);
    slab.rotation.y = i * 0.35 + 0.15;
    slab.castShadow = true; slab.receiveShadow = true; scene.add(slab);
    cairnY += 0.42;
  });
  const loreSlab4 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.35), stoneMat);
  loreSlab4.position.set(hx, hH + 0.95, hz); loreSlab4.rotation.x = -0.1; loreSlab4.rotation.z = 0.05;
  loreSlab4.castShadow = true; loreSlab4.receiveShadow = true; scene.add(loreSlab4);
  // The rune: violet, where the Firstkeeper's is green, the Secondkeeper's
  // amber, and the Meadowkeeper's rose — the four stones are tellable apart
  // at a glance. It pulses gently while unread; main.js raises its glow
  // for good once read (applyLoreStone4).
  const lore4RuneMat = new THREE.MeshStandardMaterial({ color: 0xd9ccff, emissive: 0x7a5cff, emissiveIntensity: 0.9, roughness: 0.3 });
  const lore4Rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), lore4RuneMat);
  lore4Rune.position.set(hx, hH + 1.35, hz + 0.26); scene.add(lore4Rune);
  world.lore4RuneMat = lore4RuneMat;
  world.updaters.push((t) => { lore4Rune.rotation.y = -t * 0.5; });
  world.loreStone4Pos = new THREE.Vector3(hx, hH, hz);
  world.interactables.push({ id: 'lorestone4', pos: world.loreStone4Pos, radius: 3.4, label: 'Read the Fourth Lore Stone' });
  // Violet motes blown sideways over the cairn (the grove fireflies'
  // particle pattern, stretched by the clifftop wind)
  const wisN = 26, wisPos = new Float32Array(wisN * 3), wisBase = [], wisPhase = [];
  for (let i = 0; i < wisN; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 4.4;
    const bx = hx + Math.cos(a) * rr, bz = hz + Math.sin(a) * rr;
    wisBase.push([bx, terrainHeight(bx, bz), bz]);
    wisPhase.push(Math.random() * Math.PI * 2);
    wisPos[i * 3] = bx; wisPos[i * 3 + 1] = wisBase[i][1] + 0.9 + Math.random() * 1.6; wisPos[i * 3 + 2] = bz;
  }
  const wisGeo = new THREE.BufferGeometry();
  wisGeo.setAttribute('position', new THREE.BufferAttribute(wisPos, 3));
  const wisps = new THREE.Points(wisGeo, new THREE.PointsMaterial({ color: 0xc9b8ff, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(wisps);
  world.updaters.push((t) => {
    const p = wisGeo.attributes.position;
    for (let i = 0; i < wisN; i++) {
      const [bx, by, bz] = wisBase[i], ph = wisPhase[i];
      p.setX(i, bx + Math.sin(t * 0.35 + ph) * 0.9 + Math.sin(t * 0.11 + ph) * 0.5);
      p.setY(i, by + 1.5 + Math.sin(t * 0.6 + ph * 1.4) * 0.5);
      p.setZ(i, bz + Math.cos(t * 0.29 + ph) * 0.8);
    }
    p.needsUpdate = true;
  });

  // ---- The Stormkeeper's Lore Stone (Stormwatch Shore) ----
  // The fifth lore stone, twin to the four keepers' stones before it. The
  // south shore was the island's last unclaimed coast — inside the Shoreline
  // zone's long shadow, with no name of its own — so the stone stands among
  // broken driftwood posts at (4, 39), in the new gale zone, catalogued by
  // the new lm-gale landmark. Reading it (interactable below) grants +15 XP
  // and the storm motes cosmetic (player.js setStormMotes). The trees/rocks
  // above keep its clearing open.
  const gx5 = 4, gz5 = 39, g5H = terrainHeight(gx5, gz5);
  // Five weathered driftwood posts of uneven heights in a rough line along
  // the shore — the stormwatch's own silhouette, the broken remains of a
  // jetty or a lookout: distinct from the grove's tall ring, the shore
  // stone's seaward arc, the meadow's low fairy ring, and the heights cairn.
  [-3.6, -1.8, 0, 1.8, 3.6].forEach((off, i) => {
    const postH = [1.9, 1.3, 2.3, 1.5, 1.1][i];
    const x = gx5 + off, z = gz5 + 2.9 + Math.abs(off) * 0.22;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, postH, 7), trunkMat);
    post.position.set(x, terrainHeight(x, z) + postH / 2 - 0.1, z);
    post.rotation.set((Math.random() - 0.5) * 0.16, 0, (Math.random() - 0.5) * 0.2);
    post.castShadow = true; post.receiveShadow = true; scene.add(post);
  });
  const loreSlab5 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.35), stoneMat);
  loreSlab5.position.set(gx5, g5H + 0.95, gz5); loreSlab5.rotation.x = -0.1; loreSlab5.rotation.z = -0.05;
  loreSlab5.castShadow = true; loreSlab5.receiveShadow = true; scene.add(loreSlab5);
  // The rune: cyan, where the Firstkeeper's is green, the Secondkeeper's
  // amber, the Meadowkeeper's rose, and the Cliffkeeper's violet — the five
  // stones are tellable apart at a glance. It pulses gently while unread;
  // main.js raises its glow for good once read (applyLoreStone5).
  const lore5RuneMat = new THREE.MeshStandardMaterial({ color: 0xd8fbff, emissive: 0x2ec8e6, emissiveIntensity: 0.9, roughness: 0.3 });
  const lore5Rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), lore5RuneMat);
  lore5Rune.position.set(gx5, g5H + 1.35, gz5 + 0.26); scene.add(lore5Rune);
  world.lore5RuneMat = lore5RuneMat;
  world.updaters.push((t) => { lore5Rune.rotation.y = t * 0.55; });
  world.loreStone5Pos = new THREE.Vector3(gx5, g5H, gz5);
  world.interactables.push({ id: 'lorestone5', pos: world.loreStone5Pos, radius: 3.4, label: 'Read the Fifth Lore Stone' });
  // Sea-spray motes blown sideways over the posts (the heights wisps'
  // particle pattern, lower and faster on the shore wind)
  const sprN = 26, sprPos = new Float32Array(sprN * 3), sprBase = [], sprPhase = [];
  for (let i = 0; i < sprN; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 4.6;
    const bx = gx5 + Math.cos(a) * rr, bz = gz5 + Math.sin(a) * rr;
    sprBase.push([bx, terrainHeight(bx, bz), bz]);
    sprPhase.push(Math.random() * Math.PI * 2);
    sprPos[i * 3] = bx; sprPos[i * 3 + 1] = sprBase[i][1] + 0.5 + Math.random() * 1.3; sprPos[i * 3 + 2] = bz;
  }
  const sprGeo = new THREE.BufferGeometry();
  sprGeo.setAttribute('position', new THREE.BufferAttribute(sprPos, 3));
  const spray = new THREE.Points(sprGeo, new THREE.PointsMaterial({ color: 0xcff6ff, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(spray);
  world.updaters.push((t) => {
    const p = sprGeo.attributes.position;
    for (let i = 0; i < sprN; i++) {
      const [bx, by, bz] = sprBase[i], ph = sprPhase[i];
      p.setX(i, bx + Math.sin(t * 0.5 + ph) * 1.1 + Math.sin(t * 0.17 + ph) * 0.6);
      p.setY(i, by + 1.0 + Math.sin(t * 0.8 + ph * 1.5) * 0.4);
      p.setZ(i, bz + Math.cos(t * 0.4 + ph) * 0.9);
    }
    p.needsUpdate = true;
  });

  // ---- The Duskkeeper's Lore Stone (Duskfall Headland) ----
  // The sixth lore stone, twin to the five keepers' stones before it. The
  // north-west headland was the island's last unnamed coast — inside the
  // forest's long shadow and the shoreline's, with no name of its own — so
  // the stone stands among the burnt sentinels at (-36, -24), in the new
  // dusk zone, catalogued by the new lm-dusk landmark. Reading it
  // (interactable below) grants +15 XP and the dusk embers cosmetic
  // (player.js setDuskEmbers). The trees/rocks above keep its clearing open.
  const dx6 = -36, dz6 = -24, d6H = terrainHeight(dx6, dz6);
  // Five blackened basalt sentinels of uneven heights, tilted like a watch
  // that leaned into a hundred years of westering wind — the headland's
  // own silhouette: distinct from the grove's tall ring, the shore stone's
  // seaward arc, the meadow's low fairy ring, the heights cairn, and the
  // gale's driftwood posts.
  const sentinelMat = new THREE.MeshStandardMaterial({ color: 0x3a3733, roughness: 1, flatShading: true });
  [-3.4, -1.7, 0, 1.7, 3.4].forEach((off, i) => {
    const sH = [2.2, 1.5, 2.6, 1.7, 1.2][i];
    const x = dx6 + off, z = dz6 - 2.9 - Math.abs(off) * 0.22;
    const sen = new THREE.Mesh(new THREE.ConeGeometry(0.42, sH, 5), sentinelMat);
    sen.position.set(x, terrainHeight(x, z) + sH / 2 - 0.1, z);
    sen.rotation.set((Math.random() - 0.5) * 0.14, Math.random() * 3, 0.1 + (Math.random() - 0.5) * 0.12);
    sen.castShadow = true; sen.receiveShadow = true; scene.add(sen);
  });
  const loreSlab6 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.35), stoneMat);
  loreSlab6.position.set(dx6, d6H + 0.95, dz6); loreSlab6.rotation.x = -0.1; loreSlab6.rotation.z = 0.05;
  loreSlab6.castShadow = true; loreSlab6.receiveShadow = true; scene.add(loreSlab6);
  // The rune: ember, where the Firstkeeper's is green, the Secondkeeper's
  // amber, the Meadowkeeper's rose, the Cliffkeeper's violet, and the
  // Stormkeeper's cyan — the six stones are tellable apart at a glance. It
  // pulses gently while unread; main.js raises its glow for good once read
  // (applyLoreStone6).
  const lore6RuneMat = new THREE.MeshStandardMaterial({ color: 0xffe3c2, emissive: 0xff5a1f, emissiveIntensity: 0.9, roughness: 0.3 });
  const lore6Rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), lore6RuneMat);
  lore6Rune.position.set(dx6, d6H + 1.35, dz6 + 0.26); scene.add(lore6Rune);
  world.lore6RuneMat = lore6RuneMat;
  world.updaters.push((t) => { lore6Rune.rotation.y = t * 0.55; });
  world.loreStone6Pos = new THREE.Vector3(dx6, d6H, dz6);
  world.interactables.push({ id: 'lorestone6', pos: world.loreStone6Pos, radius: 3.4, label: 'Read the Sixth Lore Stone' });
  // Ember motes rising over the sentinels (the sea-spray particles'
  // pattern, climbing instead of blowing sideways, on the headland's
  // evening updraft)
  const embN = 26, embPos = new Float32Array(embN * 3), embBase = [], embPhase = [];
  for (let i = 0; i < embN; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 4.6;
    const bx = dx6 + Math.cos(a) * rr, bz = dz6 + Math.sin(a) * rr;
    embBase.push([bx, terrainHeight(bx, bz), bz]);
    embPhase.push(Math.random() * Math.PI * 2);
    embPos[i * 3] = bx; embPos[i * 3 + 1] = embBase[i][1] + 0.5 + Math.random() * 1.3; embPos[i * 3 + 2] = bz;
  }
  const embGeo = new THREE.BufferGeometry();
  embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
  const embers = new THREE.Points(embGeo, new THREE.PointsMaterial({ color: 0xffa03c, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(embers);
  world.updaters.push((t) => {
    const p = embGeo.attributes.position;
    for (let i = 0; i < embN; i++) {
      const [bx, by, bz] = embBase[i], ph = embPhase[i];
      p.setX(i, bx + Math.sin(t * 0.4 + ph) * 0.7);
      p.setY(i, by + 1.0 + ((t * 0.35 + ph) % 1.6));
      p.setZ(i, bz + Math.cos(t * 0.3 + ph) * 0.7);
    }
    p.needsUpdate = true;
  });

  // ---- The Wrackkeeper's Lore Stone (The Wrackshore) ----
  // The seventh lore stone, twin to the six keepers' stones before it. The
  // south-west shore was the island's last unnamed coast — the ruins look
  // inland, the gale watch faces south, and the stretch between them was
  // only ever "the shoreline" — so the stone stands among the ribs of a
  // wreck at (-27, 37), in the new wrack zone, catalogued by the new
  // lm-wrack landmark. Reading it (interactable below) grants +15 XP and
  // the gull motes cosmetic (player.js setGullMotes). The trees/rocks
  // above keep its clearing open.
  const wx7 = -27, wz7 = 37, w7H = terrainHeight(wx7, wz7);
  // Three bleached ribs of a wrecked boat, curving out of the sand in a
  // row of falling height — the wrackshore's own silhouette: distinct from
  // the grove's tall ring, the shore stone's seaward arc, the meadow's low
  // fairy ring, the heights cairn, the gale's driftwood posts, and the
  // dusk sentinels.
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.9, flatShading: true });
  [[-2.3, 1.9], [0, 1.55], [2.3, 1.2]].forEach(([off, rr]) => {
    const x = wx7 + off, z = wz7 + 1.4;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.1, 6, 14, Math.PI), ribMat);
    rib.position.set(x, terrainHeight(x, z) + 0.08, z);
    rib.rotation.y = 0.5 + off * 0.12;
    rib.castShadow = true; rib.receiveShadow = true; scene.add(rib);
  });
  const loreSlab7 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.35), stoneMat);
  loreSlab7.position.set(wx7, w7H + 0.95, wz7); loreSlab7.rotation.x = -0.1; loreSlab7.rotation.z = -0.05;
  loreSlab7.castShadow = true; loreSlab7.receiveShadow = true; scene.add(loreSlab7);
  // The rune: indigo, where the Firstkeeper's is green, the Secondkeeper's
  // amber, the Meadowkeeper's rose, the Cliffkeeper's violet, the
  // Stormkeeper's cyan, and the Duskkeeper's ember — the seven stones are
  // tellable apart at a glance. It pulses gently while unread; main.js
  // raises its glow for good once read (applyLoreStone7).
  const lore7RuneMat = new THREE.MeshStandardMaterial({ color: 0xcfd8ff, emissive: 0x4d5dff, emissiveIntensity: 0.9, roughness: 0.3 });
  const lore7Rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), lore7RuneMat);
  lore7Rune.position.set(wx7, w7H + 1.35, wz7 + 0.26); scene.add(lore7Rune);
  world.lore7RuneMat = lore7RuneMat;
  world.updaters.push((t) => { lore7Rune.rotation.y = -t * 0.55; });
  world.loreStone7Pos = new THREE.Vector3(wx7, w7H, wz7);
  world.interactables.push({ id: 'lorestone7', pos: world.loreStone7Pos, radius: 3.4, label: 'Read the Seventh Lore Stone' });
  // Foam flecks settling over the ribs (the dusk embers' particle pattern
  // run in reverse — sinking instead of rising, on the shore's still air)
  const fomN = 26, fomPos = new Float32Array(fomN * 3), fomBase = [], fomPhase = [];
  for (let i = 0; i < fomN; i++) {
    const a = Math.random() * Math.PI * 2, rr = Math.random() * 4.6;
    const bx = wx7 + Math.cos(a) * rr, bz = wz7 + Math.sin(a) * rr;
    fomBase.push([bx, terrainHeight(bx, bz), bz]);
    fomPhase.push(Math.random() * Math.PI * 2);
    fomPos[i * 3] = bx; fomPos[i * 3 + 1] = fomBase[i][1] + 0.5 + Math.random() * 1.3; fomPos[i * 3 + 2] = bz;
  }
  const fomGeo = new THREE.BufferGeometry();
  fomGeo.setAttribute('position', new THREE.BufferAttribute(fomPos, 3));
  const flecks = new THREE.Points(fomGeo, new THREE.PointsMaterial({ color: 0xf4f9ff, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(flecks);
  world.updaters.push((t) => {
    const p = fomGeo.attributes.position;
    for (let i = 0; i < fomN; i++) {
      const [bx, by, bz] = fomBase[i], ph = fomPhase[i];
      p.setX(i, bx + Math.sin(t * 0.4 + ph) * 0.7);
      p.setY(i, by + 2.2 - ((t * 0.3 + ph) % 1.8));
      p.setZ(i, bz + Math.cos(t * 0.3 + ph) * 0.7);
    }
    p.needsUpdate = true;
  });

  // ---- Cave (rock shell over the mound's west face) ----
  const caveMat = new THREE.MeshStandardMaterial({ color: 0x5d594f, roughness: 1, flatShading: true, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(7.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), caveMat);
  shell.position.set(41, terrainHeight(41, 3) - 1.6, 3); shell.rotation.y = Math.PI / 2; shell.castShadow = true; scene.add(shell);
  const caveMouth = new THREE.Mesh(new THREE.CircleGeometry(3.1, 20), new THREE.MeshBasicMaterial({ color: 0x060a12 }));
  caveMouth.position.set(34.6, terrainHeight(36, 3) + 1.4, 3); caveMouth.rotation.y = -Math.PI / 2 + 0.35; scene.add(caveMouth);
  // Glowing cave crystals
  const crysMat = new THREE.MeshStandardMaterial({ color: 0x9be7ff, emissive: 0x3fa7d6, emissiveIntensity: 1.6 });
  [[39, 0], [43, 6], [40, 8]].forEach(([x, z]) => {
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), crysMat);
    cr.position.set(x, terrainHeight(x, z) + 0.6, z); cr.rotation.set(0.4, 1, 0.2); scene.add(cr);
  });

  // ---- Temple / Obelisk ----
  const temple = new THREE.Group();
  const baseH = terrainHeight(0, -8);
  const steps = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.6, 0.7, 8), stoneMat);
  steps.position.set(0, baseH + 0.2, -8); steps.receiveShadow = true; scene.add(steps);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.1, 0.9), stoneMat);
    st.position.set(Math.cos(a) * 6.4, baseH + 1.8, -8 + Math.sin(a) * 6.4);
    st.castShadow = true; scene.add(st);
  }
  const obeliskMat = new THREE.MeshStandardMaterial({ color: 0x2c3550, roughness: 0.4, metalness: 0.35 });
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.5, 9.2, 4), obeliskMat);
  obelisk.position.set(0, baseH + 5.2, -8); obelisk.rotation.y = Math.PI / 4; obelisk.castShadow = true;
  temple.add(obelisk); scene.add(temple);
  world.obeliskPos = new THREE.Vector3(0, baseH, -8);
  const obCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95),
    new THREE.MeshStandardMaterial({ color: 0x8a93a8, emissive: 0x222a3d, emissiveIntensity: 0.6 }));
  obCrystal.position.set(0, baseH + 10.6, -8); scene.add(obCrystal);
  world.obCrystal = obCrystal;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.5, 70, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.set(0, baseH + 38, -8); scene.add(beam);
  world.beam = beam;
  world.updaters.push((t) => {
    obCrystal.rotation.y = t * 0.5;
    obCrystal.position.y = baseH + 10.6 + Math.sin(t * 1.3) * 0.22;
  });
  // Starlight crown — the visible half of the post-finale shard sink (see
  // game.js OFFERING_*): 12 gold motes orbit the Obelisk crystal, revealed in
  // tiers of 4 as the player makes Starlight Offerings. main.js owns the
  // per-mote visibility (applyOfferings); all motes start hidden.
  const starlight = new THREE.Group();
  const moteGeo = new THREE.OctahedronGeometry(0.17);
  const moteMat = new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc84d, emissiveIntensity: 2.0, roughness: 0.3 });
  world.starlightMotes = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const mote = new THREE.Mesh(moteGeo, moteMat);
    mote.position.set(Math.cos(a) * 2.1, Math.sin(i * 2.3) * 0.35, Math.sin(a) * 2.1);
    mote.visible = false;
    starlight.add(mote); world.starlightMotes.push(mote);
  }
  starlight.position.set(0, baseH + 10.6, -8); scene.add(starlight);
  world.updaters.push((t) => { starlight.rotation.y = t * 0.35; });
  // Same too-tight pattern as the Sanctuary Stone: the temple steps platform top
  // radius is 7.6 and the pillar ring stands at 6.4, so 4.6 gave no prompt to a
  // player standing on the platform inside the pillars. 7.0 covers the platform
  // where players stand, kept just inside the platform edge. (Fix 2026-11-18)
  world.interactables.push({ id: 'obelisk', pos: world.obeliskPos, radius: 7.0, label: 'Activate the Obelisk' });

  // ---- Sanctuary ----
  const sx = 16, sz = 20, sH = terrainHeight(sx, sz);
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.4, 9), stoneMat);
  platform.position.set(sx, sH + 0.1, sz); platform.receiveShadow = true; scene.add(platform);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.55), stoneMat);
    st.position.set(sx + Math.cos(a) * 5.1, sH + 0.75, sz + Math.sin(a) * 5.1); st.castShadow = true; scene.add(st);
  }
  const sancStone = new THREE.Mesh(new THREE.OctahedronGeometry(0.85),
    new THREE.MeshStandardMaterial({ color: 0xbfe9ff, emissive: 0x2b6cb0, emissiveIntensity: 0.35 }));
  sancStone.position.set(sx, sH + 1.5, sz); scene.add(sancStone);
  world.sanctuaryStone = sancStone;
  world.sanctuaryPos = new THREE.Vector3(sx, sH, sz);
  world.updaters.push((t) => { sancStone.rotation.y = t * 0.35; sancStone.position.y = sH + 1.5 + Math.sin(t * 1.1) * 0.14; });
  // Interact radius must cover the whole stone circle: platform top radius is 5.6
  // and the standing-stone ring sits at 5.1, so 4.2 left players standing in the
  // circle with no prompt. 6.5 = platform size, slightly beyond. (Fix 2026-11-18)
  world.interactables.push({ id: 'sanctuary', pos: world.sanctuaryPos, radius: 6.5, label: 'Awaken the Sanctuary Stone' });

  // Sanctuary upgrade visuals (hidden until purchased)
  const upgrades = new THREE.Group(); scene.add(upgrades);
  const lanterns = new THREE.Group();
  [[sx - 4, sz - 3], [sx + 4, sz - 3], [sx - 4, sz + 3.4], [sx + 4, sz + 3.4]].forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.5, 6), trunkMat);
    post.position.set(x, terrainHeight(x, z) + 0.75, z); lanterns.add(post);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffb84d, emissiveIntensity: 2.4 }));
    lamp.position.set(x, terrainHeight(x, z) + 1.65, z); lanterns.add(lamp);
  });
  lanterns.visible = false; upgrades.add(lanterns);
  const garden = new THREE.Group();
  const gemCols = [0xff8fb2, 0x8fd0ff, 0xb0ffb0, 0xffe9a8, 0xd8b0ff, 0x8fffe9];
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, rr = 2.6 + Math.random() * 1.8;
    const x = sx + Math.cos(a) * rr, z = sz + Math.sin(a) * rr;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 + Math.random() * 0.25),
      new THREE.MeshStandardMaterial({ color: gemCols[i % gemCols.length], emissive: gemCols[i % gemCols.length], emissiveIntensity: 0.55 }));
    gem.position.set(x, terrainHeight(x, z) + 0.55, z); garden.add(gem);
  }
  garden.visible = false; upgrades.add(garden);
  const arch = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a83c, metalness: 0.75, roughness: 0.3 });
  [-2.4, 2.4].forEach((off) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.6, 8), goldMat);
    p.position.set(sx + off, terrainHeight(sx + off, sz - 4.6) + 1.8, sz - 4.6); p.castShadow = true; arch.add(p);
  });
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 0.5), goldMat);
  beamTop.position.set(sx, terrainHeight(sx, sz - 4.6) + 3.75, sz - 4.6); beamTop.castShadow = true; arch.add(beamTop);
  arch.visible = false; upgrades.add(arch);
  world.upgradeVisuals = { lanterns, garden, arch };
  world.updaters.push((t) => { if (garden.visible) garden.children.forEach((g2, i) => { g2.rotation.y = t * (0.4 + i * 0.07); }); });

  // ---- Objective beacon ----
  // A soft pillar of light parked on the current quest objective (positioned
  // and pulsed by main.js; hidden when there is no objective). The Nov 18 live
  // playtest lost a whole zone because nothing in-world pointed anywhere —
  // the beacon plus the HUD compass are the guidance pair that fixes it.
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 26, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beacon.visible = false; scene.add(beacon);
  world.beacon = beacon;

  // ---- Shards ----
  const shardGeo = new THREE.OctahedronGeometry(0.55);
  for (const s of SHARDS) {
    const [x, z] = s.pos;
    const mat = new THREE.MeshStandardMaterial({ color: 0x9be7ff, emissive: 0x37b6ff, emissiveIntensity: 1.5, roughness: 0.2, metalness: 0.1 });
    const m = new THREE.Mesh(shardGeo, mat);
    const y = Math.max(terrainHeight(x, z), 0.6) + 1.15;
    m.position.set(x, y, z);
    m.userData.baseY = y; m.userData.phase = Math.random() * Math.PI * 2;
    scene.add(m);
    world.shardMeshes.set(s.id, m);
  }
  world.updaters.push((t) => {
    for (const m of world.shardMeshes.values()) {
      if (!m.visible) continue;
      m.rotation.y = t * 1.4 + m.userData.phase;
      m.position.y = m.userData.baseY + Math.sin(t * 2 + m.userData.phase) * 0.22;
    }
  });

  // ---- Clouds ----
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const clouds = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const cl = new THREE.Group();
    for (let j = 0; j < 3 + Math.floor(Math.random() * 3); j++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 2.6, 10, 8), cloudMat);
      s.position.set(j * 2.6 - 3, Math.random() * 0.8, Math.random() * 1.6); s.scale.y = 0.45; cl.add(s);
    }
    cl.position.set((Math.random() - 0.5) * 190, 30 + Math.random() * 14, (Math.random() - 0.5) * 190);
    clouds.add(cl);
  }
  scene.add(clouds);
  world.updaters.push((t, dt) => { clouds.children.forEach((c, i) => { c.position.x += dt * (0.5 + i * 0.06); if (c.position.x > 120) c.position.x = -120; }); });

  // Flowers (meadow sparkle) — one InstancedMesh for all ~130 static flower
  // heads (was one Mesh each = ~130 draw calls); colour per instance, same
  // palette and placement rules as before.
  const flowerGeo = new THREE.SphereGeometry(0.09, 6, 6);
  const flowerColors = [0xff8fb2, 0xffe066, 0xffffff, 0xc39bff].map((c) => new THREE.Color(c));
  const flowerSpots = [];
  for (let i = 0; i < 130; i++) {
    const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 40;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = terrainHeight(x, z);
    if (h < 0.9 || h > 6) continue;
    flowerSpots.push({ x, y: h + 0.16, z, color: flowerColors[i % 4] });
  }
  if (flowerSpots.length) {
    const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), flowerSpots.length);
    const _fm = new THREE.Matrix4();
    flowerSpots.forEach((f, i) => {
      flowers.setMatrixAt(i, _fm.makeTranslation(f.x, f.y, f.z));
      flowers.setColorAt(i, f.color);
    });
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    flowers.frustumCulled = false; // instances span the island; geometry bounds alone would cull wrongly
    scene.add(flowers);
  }

  return world;
}
