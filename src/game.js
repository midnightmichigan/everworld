import { SHARDS } from './world.js';

const SAVE_KEY = 'everworld-save-v1';
export const UPGRADES = [
  { id: 'lanterns', name: 'Lantern Posts', icon: '🏮', cost: 2, desc: 'Warm lanterns light your sanctuary at all hours.' },
  { id: 'garden', name: 'Crystal Garden', icon: '💎', cost: 3, desc: 'A garden of singing crystals around the platform.' },
  { id: 'arch', name: 'Golden Arch', icon: '🌟', cost: 4, desc: 'A golden gateway worthy of the island\'s heart.' },
];
export const SHARDS_NEEDED = 6;
export const XP_PER_LEVEL = 60;

export class GameState {
  constructor() { this.reset(); this.load(); }

  reset() {
    this.collected = new Set();
    this.spent = 0;
    this.xp = 0;
    this.questStage = 0; // 0 awaken sanctuary · 1 gather shards · 2 activate obelisk · 3 complete
    this.finaleDone = false;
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
      default: return `The island is yours. Complete the catalog (${this.collected.size}/${SHARDS.length} shards) and grow your sanctuary!`;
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

  buyUpgrade(id, events) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up || this.upgrades[id] || this.balance < up.cost) return false;
    this.spent += up.cost;
    this.upgrades[id] = true;
    events.push({ type: 'upgrade', id });
    this.save();
    return true;
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        collected: [...this.collected], spent: this.spent, xp: this.xp,
        questStage: this.questStage, finaleDone: this.finaleDone,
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
      this.upgrades = Object.assign({ lanterns: false, garden: false, arch: false }, d.upgrades);
      this.landmarks = new Set(d.landmarks || []);
      this.started = !!d.started;
    } catch (e) { /* corrupted save — start fresh */ }
  }

  wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} this.reset(); }
  static hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
}
