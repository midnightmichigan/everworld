import { SHARDS } from './world.js';

const SAVE_KEY = 'everworld-save-v1';
export const UPGRADES = [
  { id: 'lanterns', name: 'Lantern Posts', icon: '🏮', cost: 2, desc: 'Warm lanterns light your sanctuary at all hours.' },
  { id: 'garden', name: 'Crystal Garden', icon: '💎', cost: 3, desc: 'A garden of singing crystals around the platform.' },
  { id: 'arch', name: 'Golden Arch', icon: '🌟', cost: 4, desc: 'A golden gateway worthy of the island\'s heart.' },
];
export const SHARDS_NEEDED = 6;
export const XP_PER_LEVEL = 60;
// Post-finale shard sink — Starlight Offerings at the Obelisk. The math is
// deliberate: 15 shards exist, the three Sanctuary upgrades cost 9 (2+3+4),
// and 3 offerings × 2 shards = exactly the remaining 6, so a completionist
// can spend every shard the island holds. Each offering also quickens the
// player's stride (applied in main.js via player.speedScale).
export const OFFERING_COST = 2;
export const OFFERING_MAX = 3;
export const OFFERING_SPEED_BONUS = 0.05;

export class GameState {
  constructor() { this.reset(); this.load(); }

  reset() {
    this.collected = new Set();
    this.spent = 0;
    this.xp = 0;
    this.questStage = 0; // 0 awaken sanctuary · 1 gather shards · 2 activate obelisk · 3 complete
    this.finaleDone = false;
    this.offerings = 0; // Starlight Offerings made at the Obelisk (post-finale sink)
    this.loreRead = false; // Firstkeeper's Lore Stone in Starwhisper Grove read (grants the firefly companions)
    this.lore2Read = false; // Secondkeeper's Lore Stone on the Shoreline read (grants the starlight trail)
    this.lore3Read = false; // Meadowkeeper's Lore Stone in Sunspire Meadow read (grants the petal drift)
    this.lore4Read = false; // Cliffkeeper's Lore Stone on Mistfall Heights read (grants the violet wisps)
    this.lore5Read = false; // Stormkeeper's Lore Stone on Stormwatch Shore read (grants the storm motes)
    this.lore6Read = false; // Duskkeeper's Lore Stone on Duskfall Headland read (grants the dusk embers)
    this.lore7Read = false; // Wrackkeeper's Lore Stone on The Wrackshore read (grants the gull motes)
    this.upgrades = { lanterns: false, garden: false, arch: false };
    this.landmarks = new Set();
    this.started = false;
  }

  get level() { return 1 + Math.floor(this.xp / XP_PER_LEVEL); }
  get balance() { return this.collected.size - this.spent; }
  get hasResonance() { return this.level >= 2; }

  questText() {
    switch (this.questStage) {
      case 0: return 'Find the Sanctuary Stone in the eastern meadow and press E / X to awaken it.';
      case 1: return `Gather Discovery Shards — ${Math.min(this.collected.size, SHARDS_NEEDED)}/${SHARDS_NEEDED} found. The compass at the top of the screen points to the nearest one.`;
      case 2: return this.hasResonance
        ? 'You have Resonance (Level 2). Activate the Obelisk on the terrace!'
        : `Gather shards to earn XP and reach Level 2 Resonance (${this.xp}/${XP_PER_LEVEL} XP), then activate the Obelisk.`;
      default: return `The island is yours. Complete the catalog (${this.collected.size}/${SHARDS.length} shards), grow your sanctuary, and offer spare shards at the Obelisk — Starlight Offerings ${this.offerings}/${OFFERING_MAX}, each crowns it and quickens your stride.`;
    }
  }

  addXP(n, events) {
    const before = this.level;
    this.xp += n;
    if (this.level > before) events.push({ type: 'levelup', level: this.level });
  }

  collectShard(id, events) {
    if (this.collected.has(id)) return false;
    this.collected.add(id);
    this.addXP(10, events);
    events.push({ type: 'shard', id, count: this.collected.size });
    if (this.questStage === 1 && this.collected.size >= SHARDS_NEEDED) {
      this.questStage = 2;
      this.addXP(25, events);
      events.push({ type: 'quest', stage: 2 });
    }
    this.save();
    return true;
  }

  visitLandmark(id, events) {
    if (this.landmarks.has(id)) return;
    this.landmarks.add(id);
    this.addXP(5, events);
    events.push({ type: 'landmark', id });
    this.save();
  }

  interactSanctuary(events) {
    if (this.questStage === 0) {
      this.questStage = 1;
      this.addXP(25, events);
      events.push({ type: 'quest', stage: 1 });
      this.save();
      return 'awaken';
    }
    return 'already';
  }

  interactObelisk(events) {
    if (this.questStage < 2) return 'locked-early';
    if (!this.hasResonance) return 'locked-xp';
    if (this.questStage === 2) {
      this.questStage = 3;
      this.finaleDone = true;
      this.addXP(50, events);
      events.push({ type: 'finale' });
      this.save();
      return 'finale';
    }
    return 'already';
  }

  // The Lore Stone in Starwhisper Grove: a one-time discovery read, off the
  // quest line entirely. Worth 15 XP; the cosmetic half of the reward (the
  // firefly companions) is applied by main.js via player.setFireflies.
  readLoreStone(events) {
    if (this.loreRead) return 'already';
    this.loreRead = true;
    this.addXP(15, events);
    events.push({ type: 'lore' });
    this.save();
    return 'read';
  }

  // The Secondkeeper's Lore Stone on the south-east Shoreline: the same
  // one-time discovery pattern as the Firstkeeper's — 15 XP, off the quest
  // line. Its cosmetic half (the starlight trail behind the player while
  // moving) is applied by main.js via player.setStarlightTrail.
  readLoreStone2(events) {
    if (this.lore2Read) return 'already';
    this.lore2Read = true;
    this.addXP(15, events);
    events.push({ type: 'lore2' });
    this.save();
    return 'read';
  }

  // The Meadowkeeper's Lore Stone in Sunspire Meadow, west of the spawn
  // hollow: the same one-time discovery pattern as the other two keepers'
  // stones — 15 XP, off the quest line. Its cosmetic half (petals drifting
  // around the player) is applied by main.js via player.setPetalDrift.
  readLoreStone3(events) {
    if (this.lore3Read) return 'already';
    this.lore3Read = true;
    this.addXP(15, events);
    events.push({ type: 'lore3' });
    this.save();
    return 'read';
  }

  // The Cliffkeeper's Lore Stone on Mistfall Heights, on the clifftop
  // above the Cascade: the same one-time discovery pattern as the other
  // three keepers' stones — 15 XP, off the quest line. Its cosmetic half
  // (violet wisps drifting at the player's shoulders) is applied by
  // main.js via player.setWisps.
  readLoreStone4(events) {
    if (this.lore4Read) return 'already';
    this.lore4Read = true;
    this.addXP(15, events);
    events.push({ type: 'lore4' });
    this.save();
    return 'read';
  }

  // The Stormkeeper's Lore Stone on Stormwatch Shore, the south shore
  // among the driftwood posts: the same one-time discovery pattern as the
  // other four keepers' stones — 15 XP, off the quest line. Its cosmetic
  // half (storm motes swirling at the player's feet) is applied by main.js
  // via player.setStormMotes.
  readLoreStone5(events) {
    if (this.lore5Read) return 'already';
    this.lore5Read = true;
    this.addXP(15, events);
    events.push({ type: 'lore5' });
    this.save();
    return 'read';
  }

  // The Duskkeeper's Lore Stone on Duskfall Headland, the north-west
  // headland among the burnt sentinels: the same one-time discovery
  // pattern as the other five keepers' stones — 15 XP, off the quest
  // line. Its cosmetic half (dusk embers rising at the player's back)
  // is applied by main.js via player.setDuskEmbers.
  readLoreStone6(events) {
    if (this.lore6Read) return 'already';
    this.lore6Read = true;
    this.addXP(15, events);
    events.push({ type: 'lore6' });
    this.save();
    return 'read';
  }

  // The Wrackkeeper's Lore Stone on The Wrackshore, the south-west shore
  // among the ribs of a wreck: the same one-time discovery pattern as the
  // other six keepers' stones — 15 XP, off the quest line. Its cosmetic
  // half (gull motes circling high above the player) is applied by main.js
  // via player.setGullMotes.
  readLoreStone7(events) {
    if (this.lore7Read) return 'already';
    this.lore7Read = true;
    this.addXP(15, events);
    events.push({ type: 'lore7' });
    this.save();
    return 'read';
  }

  buyUpgrade(id, events) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up || this.upgrades[id] || this.balance < up.cost) return false;
    this.spent += up.cost;
    this.upgrades[id] = true;
    events.push({ type: 'upgrade', id });
    this.save();
    return true;
  }

  // Starlight Offering: the repeatable post-finale spend. Gated on the finale
  // (the Obelisk must be awakened), capped at OFFERING_MAX, priced from the
  // same shard balance the Sanctuary upgrades draw on.
  offerShard(events) {
    if (!this.finaleDone || this.offerings >= OFFERING_MAX || this.balance < OFFERING_COST) return false;
    this.spent += OFFERING_COST;
    this.offerings += 1;
    events.push({ type: 'offering', count: this.offerings });
    this.save();
    return true;
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        collected: [...this.collected], spent: this.spent, xp: this.xp,
        questStage: this.questStage, finaleDone: this.finaleDone, offerings: this.offerings, loreRead: this.loreRead, lore2Read: this.lore2Read, lore3Read: this.lore3Read, lore4Read: this.lore4Read, lore5Read: this.lore5Read, lore6Read: this.lore6Read, lore7Read: this.lore7Read,
        upgrades: this.upgrades, landmarks: [...this.landmarks], started: this.started,
      }));
    } catch (e) { /* storage unavailable — session-only play */ }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      this.collected = new Set(d.collected || []);
      this.spent = d.spent || 0;
      this.xp = d.xp || 0;
      this.questStage = d.questStage || 0;
      this.finaleDone = !!d.finaleDone;
      this.offerings = Math.min(OFFERING_MAX, d.offerings || 0);
      this.loreRead = !!d.loreRead; // absent in pre-grove saves — defaults unread
      this.lore2Read = !!d.lore2Read; // absent in pre-shoreline saves — defaults unread
      this.lore3Read = !!d.lore3Read; // absent in pre-meadow saves — defaults unread
      this.lore4Read = !!d.lore4Read; // absent in pre-heights saves — defaults unread
      this.lore5Read = !!d.lore5Read; // absent in pre-gale saves — defaults unread
      this.lore6Read = !!d.lore6Read; // absent in pre-dusk saves — defaults unread
      this.lore7Read = !!d.lore7Read; // absent in pre-wrack saves — defaults unread
      this.upgrades = Object.assign({ lanterns: false, garden: false, arch: false }, d.upgrades);
      this.landmarks = new Set(d.landmarks || []);
      this.started = !!d.started;
    } catch (e) { /* corrupted save — start fresh */ }
  }

  wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} this.reset(); }
  static hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
}
