import * as THREE from 'three';
import { terrainHeight } from './world.js';

// Third-person character: procedural explorer figure + smooth follow camera.
export class Player {
  constructor(scene, startPos) {
    this.pos = new THREE.Vector3(startPos.x, 0, startPos.z);
    this.pos.y = terrainHeight(this.pos.x, this.pos.z);
    this.velY = 0;
    this.grounded = true;
    this.facing = Math.PI; // toward -z (temple)
    this.camYaw = Math.PI;
    this.camPitch = 0.34;
    this.stepTimer = 0;
    this.onStep = null;

    const g = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.7 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x33424f, roughness: 0.9 });
    const pack = new THREE.MeshStandardMaterial({ color: 0xd97b2b, roughness: 0.85 });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.62, 4, 10), coat);
    body.position.y = 0.95; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), skin);
    head.position.y = 1.78; head.castShadow = true; g.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0xffd94d, roughness: 0.8 }));
    hat.position.y = 1.98; g.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 14), hat.material);
    brim.position.y = 1.92; g.add(brim);
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.24), pack);
    backpack.position.set(0, 1.12, -0.36); backpack.castShadow = true; g.add(backpack);
    this.legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.4, 3, 8), dark);
    this.legL.position.set(0.16, 0.38, 0); g.add(this.legL);
    this.legR = this.legL.clone(); this.legR.position.x = -0.16; g.add(this.legR);
    this.armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.38, 3, 8), coat);
    this.armL.position.set(0.46, 1.12, 0); g.add(this.armL);
    this.armR = this.armL.clone(); this.armR.position.x = -0.46; g.add(this.armR);
    // Outfit materials, kept for the supporter golden-outfit swap (setGolden).
    this._outfit = [
      { mat: coat, home: [coat.color.getHex(), coat.metalness, coat.roughness], gold: 0xd9a441 },
      { mat: pack, home: [pack.color.getHex(), pack.metalness, pack.roughness], gold: 0x8a6414 },
      { mat: hat.material, home: [hat.material.color.getHex(), hat.material.metalness, hat.material.roughness], gold: 0xe8b13a },
    ];
    this.golden = false;
    // Firefly companions — the Lore Stone's cosmetic reward (setFireflies):
    // three small glowing motes that orbit the explorer's head. Hidden until
    // earned in Starwhisper Grove; purely decorative, like the golden outfit.
    this.fireflies = new THREE.Group();
    const flyMat = new THREE.MeshBasicMaterial({ color: 0xd8ffa8 });
    this._flyMotes = [];
    for (let i = 0; i < 3; i++) {
      const mote = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), flyMat);
      this.fireflies.add(mote); this._flyMotes.push(mote);
    }
    this.fireflies.visible = false;
    g.add(this.fireflies);
    this.firefliesOn = false;
    // Starlight trail — the Secondkeeper's Lore Stone cosmetic reward
    // (setStarlightTrail): a ribbon of gold points laid down at the
    // explorer's heels while moving, in WORLD space (added to the scene,
    // not the player group, so the points stay behind as the player walks
    // on). A short history buffer; points bunch at the feet when standing
    // still and the whole trail hides until there is a trail to show.
    this._trailMax = 36;
    this._trailPts = [];
    this._trailPos = new Float32Array(this._trailMax * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this._trailPos, 3));
    this.trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({ color: 0xffe9a8, size: 0.22, transparent: true, opacity: 0.85, depthWrite: false }));
    this.trail.visible = false;
    this.trail.frustumCulled = false; // points span wherever the player has walked
    scene.add(this.trail);
    this.trailOn = false;
    // Petal drift — the Meadowkeeper's Lore Stone cosmetic reward
    // (setPetalDrift): four soft flattened petals that circle the explorer
    // at waist height on a wider, slower orbit than the fireflies' head
    // ring. Hidden until earned in Sunspire Meadow; purely decorative.
    this.petals = new THREE.Group();
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xffb7d5 });
    this._petalMotes = [];
    for (let i = 0; i < 4; i++) {
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), petalMat);
      petal.scale.y = 0.45; // flattened, petal-like
      this.petals.add(petal); this._petalMotes.push(petal);
    }
    this.petals.visible = false;
    g.add(this.petals);
    this.petalsOn = false;
    // Violet wisps — the Cliffkeeper's Lore Stone cosmetic reward
    // (setWisps): three elongated violet motes that hover at the
    // explorer's shoulders, bobbing on a slow orbit between the fireflies'
    // high head ring and the petals' low waist drift. Hidden until earned
    // on Mistfall Heights; purely decorative.
    this.wisps = new THREE.Group();
    const wispMat = new THREE.MeshBasicMaterial({ color: 0xc9b8ff });
    this._wispMotes = [];
    for (let i = 0; i < 3; i++) {
      const mote = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), wispMat);
      mote.scale.y = 2.2; // stretched tall, wisp-like
      this.wisps.add(mote); this._wispMotes.push(mote);
    }
    this.wisps.visible = false;
    g.add(this.wisps);
    this.wispsOn = false;
    // Storm motes — the Stormkeeper's Lore Stone cosmetic reward
    // (setStormMotes): three small spray-white motes that swirl low and
    // fast around the explorer's feet like blown sea spray, below every
    // other cosmetic's orbit. Hidden until earned on Stormwatch Shore;
    // purely decorative.
    this.storm = new THREE.Group();
    const stormMat = new THREE.MeshBasicMaterial({ color: 0xcff6ff });
    this._stormMotes = [];
    for (let i = 0; i < 3; i++) {
      const mote = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), stormMat);
      this.storm.add(mote); this._stormMotes.push(mote);
    }
    this.storm.visible = false;
    g.add(this.storm);
    this.stormOn = false;
    // Dusk embers — the Duskkeeper's Lore Stone cosmetic reward
    // (setDuskEmbers): three small ember-orange motes that circle at
    // back height and keep rising and settling like sparks over a
    // banked fire, behind every other cosmetic's orbit. Hidden until
    // earned on Duskfall Headland; purely decorative.
    this.embers = new THREE.Group();
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xffa03c });
    this._emberMotes = [];
    for (let i = 0; i < 3; i++) {
      const mote = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), emberMat);
      this.embers.add(mote); this._emberMotes.push(mote);
    }
    this.embers.visible = false;
    g.add(this.embers);
    this.embersOn = false;
    // Gull motes — the Wrackkeeper's Lore Stone cosmetic reward
    // (setGullMotes): three small white motes that circle wide and high
    // above the explorer's head like gulls over the wrackline — the widest
    // and highest orbit of any cosmetic, above even the fireflies' head
    // ring. Hidden until earned on The Wrackshore; purely decorative.
    this.gulls = new THREE.Group();
    const gullMat = new THREE.MeshBasicMaterial({ color: 0xf4f9ff });
    this._gullMotes = [];
    for (let i = 0; i < 3; i++) {
      const mote = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), gullMat);
      mote.scale.set(1.7, 0.4, 0.6); // flattened, wing-like
      this.gulls.add(mote); this._gullMotes.push(mote);
    }
    this.gulls.visible = false;
    g.add(this.gulls);
    this.gullsOn = false;
    this.mesh = g;
    scene.add(g);
    this._syncMesh(0);
  }

  // Firefly companions on/off (Lore Stone reward, restored from the save by
  // main.js on load). Cosmetic only — no gameplay effect.
  setFireflies(on) {
    this.firefliesOn = !!on;
    this.fireflies.visible = this.firefliesOn;
  }

  // Starlight trail on/off (Secondkeeper's Lore Stone reward, restored
  // from the save by main.js on load). Cosmetic only — no gameplay effect.
  // Turning it off clears the laid points so a re-enable starts fresh.
  setStarlightTrail(on) {
    this.trailOn = !!on;
    if (!this.trailOn) { this._trailPts.length = 0; this.trail.visible = false; }
  }

  // Petal drift on/off (Meadowkeeper's Lore Stone reward, restored from
  // the save by main.js on load). Cosmetic only — no gameplay effect.
  setPetalDrift(on) {
    this.petalsOn = !!on;
    this.petals.visible = this.petalsOn;
  }

  // Violet wisps on/off (Cliffkeeper's Lore Stone reward, restored from
  // the save by main.js on load). Cosmetic only — no gameplay effect.
  setWisps(on) {
    this.wispsOn = !!on;
    this.wisps.visible = this.wispsOn;
  }

  // Storm motes on/off (Stormkeeper's Lore Stone reward, restored from
  // the save by main.js on load). Cosmetic only — no gameplay effect.
  setStormMotes(on) {
    this.stormOn = !!on;
    this.storm.visible = this.stormOn;
  }

  // Dusk embers on/off (Duskkeeper's Lore Stone reward, restored from
  // the save by main.js on load). Cosmetic only — no gameplay effect.
  setDuskEmbers(on) {
    this.embersOn = !!on;
    this.embers.visible = this.embersOn;
  }

  // Gull motes on/off (Wrackkeeper's Lore Stone reward, restored from
  // the save by main.js on load). Cosmetic only — no gameplay effect.
  setGullMotes(on) {
    this.gullsOn = !!on;
    this.gulls.visible = this.gullsOn;
  }

  // Supporter golden outfit (Supporter Pack unlock): cosmetic only — swaps the
  // coat, backpack, and hat materials to a metallic gold palette and back.
  setGolden(on) {
    this.golden = !!on;
    for (const part of this._outfit) {
      if (on) {
        part.mat.color.setHex(part.gold);
        part.mat.metalness = 0.55;
        part.mat.roughness = 0.35;
      } else {
        part.mat.color.setHex(part.home[0]);
        part.mat.metalness = part.home[1];
        part.mat.roughness = part.home[2];
      }
      part.mat.needsUpdate = true;
    }
  }

  _syncMesh(t) {
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.facing;
    const speed = this._speed2d || 0;
    const swing = Math.sin(this._walkPhase || 0) * Math.min(1, speed / 5) * 0.55;
    this.legL.rotation.x = swing; this.legR.rotation.x = -swing;
    this.armL.rotation.x = -swing * 0.8; this.armR.rotation.x = swing * 0.8;
    const bob = this.grounded ? Math.abs(Math.sin(this._walkPhase || 0)) * Math.min(1, speed / 5) * 0.07 : 0;
    this.mesh.position.y = this.pos.y + bob;
    this.mesh.rotation.z = Math.sin(t * 0.9) * 0.012; // idle breathing sway
    if (this.firefliesOn) {
      this._flyMotes.forEach((mote, i) => {
        const a = t * 1.4 + i * (Math.PI * 2 / 3);
        mote.position.set(Math.cos(a) * 0.55, 1.85 + Math.sin(t * 2 + i * 1.7) * 0.12, Math.sin(a) * 0.55);
      });
    }
    if (this.petalsOn) {
      this._petalMotes.forEach((mote, i) => {
        const a = t * 0.7 + i * (Math.PI * 2 / 4);
        mote.position.set(Math.cos(a) * 0.85, 1.0 + Math.sin(t * 1.3 + i * 2.1) * 0.25, Math.sin(a) * 0.85);
        mote.rotation.y = a;
      });
    }
    if (this.wispsOn) {
      this._wispMotes.forEach((mote, i) => {
        const a = t * 0.5 + i * (Math.PI * 2 / 3);
        mote.position.set(Math.cos(a) * 0.7, 1.45 + Math.sin(t * 1.6 + i * 2.0) * 0.18, Math.sin(a) * 0.7);
        mote.rotation.z = Math.sin(t * 1.1 + i * 2.0) * 0.35; // sway like blown flame
      });
    }
    if (this.stormOn) {
      this._stormMotes.forEach((mote, i) => {
        const a = t * 1.9 + i * (Math.PI * 2 / 3);
        mote.position.set(Math.cos(a) * 0.95, 0.35 + Math.sin(t * 2.6 + i * 2.4) * 0.14, Math.sin(a) * 0.95);
      });
    }
    if (this.embersOn) {
      this._emberMotes.forEach((mote, i) => {
        const a = t * 1.1 + i * (Math.PI * 2 / 3);
        mote.position.set(Math.cos(a) * 0.8, 1.2 + Math.sin(t * 1.8 + i * 2.2) * 0.3, Math.sin(a) * 0.8);
      });
    }
    if (this.gullsOn) {
      this._gullMotes.forEach((mote, i) => {
        const a = t * 0.8 + i * (Math.PI * 2 / 3);
        mote.position.set(Math.cos(a) * 1.15, 2.35 + Math.sin(t * 1.2 + i * 2.5) * 0.15, Math.sin(a) * 1.15);
        mote.rotation.y = -a; // roughly tangent to the circle, like a gliding gull
      });
    }
  }

  update(dt, input, audio) {
    this.camYaw -= input.camDX;
    this.camPitch = Math.min(1.15, Math.max(0.05, this.camPitch + input.camDY));

    const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
    // Camera forward on the ground plane points from camera toward player.
    const fwdX = -sin, fwdZ = -cos;
    const rightX = -cos, rightZ = sin;
    let mx = rightX * input.moveX + fwdX * (-input.moveZ);
    let mz = rightZ * input.moveX + fwdZ * (-input.moveZ);
    const len = Math.hypot(mx, mz);
    // speedScale > 1 is the Starlight Offering stride blessing (main.js sets
    // it from game.offerings, +5% per offering); 1 = unblessed.
    const speed = (input.running ? 9.2 : 5.4) * (this.speedScale || 1);
    if (len > 0.05) {
      mx /= Math.max(1, len); mz /= Math.max(1, len);
      const targetFacing = Math.atan2(mx, mz);
      let d = targetFacing - this.facing;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.facing += d * Math.min(1, dt * 12);
      this._walkPhase = (this._walkPhase || 0) + dt * speed * 1.65;
      this.stepTimer -= dt;
      if (this.grounded && this.stepTimer <= 0) { this.stepTimer = speed > 7 ? 0.3 : 0.42; if (this.onStep) this.onStep(); }
    }
    const vx = mx * speed * Math.min(1, len || 0);
    const vz = mz * speed * Math.min(1, len || 0);
    this._speed2d = Math.hypot(vx, vz);
    this.pos.x += vx * dt;
    this.pos.z += vz * dt;

    // Starlight trail: while the reward is owned and the explorer is
    // actually moving, lay the newest heel position at the head of the
    // history and rewrite the point cloud from it (newest first).
    if (this.trailOn) {
      if (this._speed2d > 0.6) {
        this._trailPts.unshift([this.pos.x, this.pos.y + 0.25, this.pos.z]);
        if (this._trailPts.length > this._trailMax) this._trailPts.pop();
      }
      if (this._trailPts.length > 1) {
        const attr = this.trail.geometry.attributes.position;
        for (let i = 0; i < this._trailMax; i++) {
          const p = this._trailPts[Math.min(i, this._trailPts.length - 1)];
          attr.setXYZ(i, p[0], p[1], p[2]);
        }
        attr.needsUpdate = true;
        this.trail.visible = true;
      } else this.trail.visible = false;
    }

    // Island bounds — soft wall at the deep-water line.
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > 60) { this.pos.x *= 60 / r; this.pos.z *= 60 / r; }

    // Vertical physics
    const ground = terrainHeight(this.pos.x, this.pos.z);
    if (input.jump && this.grounded) {
      this.velY = 8.6; this.grounded = false;
      if (audio) audio.jump();
    }
    this.velY -= 23 * dt;
    this.pos.y += this.velY * dt;
    if (this.pos.y <= ground) { this.pos.y = ground; this.velY = 0; this.grounded = true; }
    if (this.pos.y < 0.45) this.pos.y = 0.45; // wading floor

    this._syncMesh(performance.now() / 1000);
  }

  updateCamera(camera, dt) {
    const dist = 8.2, height = Math.sin(this.camPitch) * dist;
    const back = Math.cos(this.camPitch) * dist;
    const cx = this.pos.x + Math.sin(this.camYaw) * back;
    const cz = this.pos.z + Math.cos(this.camYaw) * back;
    const cy = this.pos.y + 1.4 + height;
    const desired = new THREE.Vector3(cx, Math.max(cy, terrainHeight(cx, cz) + 0.6), cz);
    const k = 1 - Math.pow(0.0001, dt); // smooth follow
    camera.position.lerp(desired, Math.min(1, k * 0.6 + dt * 4));
    camera.lookAt(this.pos.x, this.pos.y + 1.7, this.pos.z);
  }
}
