import { SHARDS, LANDMARKS } from './world.js';
import { UPGRADES, XP_PER_LEVEL, OFFERING_COST, OFFERING_MAX } from './game.js';

// DOM/HUD wiring. Callbacks are supplied by main.js.
export class UI {
  constructor(game, callbacks) {
    this.game = game;
    this.cb = callbacks;
    this.$ = (id) => document.getElementById(id);
    this._toastTimer = null;
    this._areaTimer = null;
    this._bind();
    this.refresh();
  }

  _bind() {
    this.$('btn-pause').addEventListener('click', () => this.cb.onPauseToggle());
    this.$('btn-resume').addEventListener('click', () => this.cb.onPauseToggle());
    this.$('btn-catalog').addEventListener('click', () => this.toggleCatalog(true));
    document.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => this.$(b.dataset.close).classList.add('hidden')));
    this.$('btn-save-exit').addEventListener('click', () => this.cb.onSaveExit());
    this.$('btn-wipe').addEventListener('click', () => { if (confirm('Erase your EVERWORLD save and start over?')) this.cb.onWipe(); });
    this.$('btn-finale-close').addEventListener('click', () => this.$('finale-overlay').classList.add('hidden'));
    this.$('setting-quality').addEventListener('change', (e) => this.cb.onQuality(e.target.value));
    this.$('setting-music').addEventListener('input', (e) => this.cb.onVolume('music', e.target.value / 100));
    this.$('setting-sfx').addEventListener('input', (e) => this.cb.onVolume('sfx', e.target.value / 100));
    this.$('setting-amb').addEventListener('input', (e) => this.cb.onVolume('amb', e.target.value / 100));
  }

  refresh() {
    const g = this.game;
    this.$('shard-count').textContent = g.balance;
    this.$('shard-noun').textContent = g.balance === 1 ? 'shard' : 'shards';
    const into = g.xp % XP_PER_LEVEL;
    this.$('xp-bar').style.width = `${(into / XP_PER_LEVEL) * 100}%`;
    this.$('xp-label').textContent = `Lv ${g.level} · ${g.xp} XP`;
    this.$('quest-text').textContent = g.questText();
    this._renderShop();
  }

  _renderShop() {
    const g = this.game;
    const list = this.$('shop-list');
    list.innerHTML = '';
    for (const up of UPGRADES) {
      const row = document.createElement('div'); row.className = 'shop-row';
      const owned = g.upgrades[up.id];
      row.innerHTML = `<span>${up.icon} <b>${up.name}</b> — ${up.desc}</span>` +
        (owned ? '<span class="owned">OWNED ✓</span>' : `<button ${g.balance < up.cost ? 'disabled' : ''}>Buy · 🔷${up.cost}</button>`);
      const btn = row.querySelector('button');
      if (btn) btn.addEventListener('click', () => this.cb.onBuy(up.id));
      list.appendChild(row);
    }
    // Starlight Offering — the repeatable post-finale sink (game.js). Unlike
    // the one-time upgrades above, its button stays live until the crown is
    // complete; before the finale it explains its own gate instead of
    // silently disabling. The same purchase is offered at the Obelisk itself.
    const orow = document.createElement('div'); orow.className = 'shop-row';
    const odesc = `🌟 <b>Starlight Offering</b> — Crown the awakened Obelisk in orbiting starlight; each offering quickens your stride (+5%). Offered ${g.offerings}/${OFFERING_MAX}.`;
    if (!g.finaleDone) {
      orow.innerHTML = `<span>${odesc}</span><span class="owned">Awaken the Obelisk first</span>`;
    } else if (g.offerings >= OFFERING_MAX) {
      orow.innerHTML = `<span>${odesc}</span><span class="owned">COMPLETE ✓</span>`;
    } else {
      orow.innerHTML = `<span>${odesc}</span>` +
        `<button ${g.balance < OFFERING_COST ? 'disabled' : ''}>Offer · 🔷${OFFERING_COST}</button>`;
      const obtn = orow.querySelector('button');
      if (obtn) obtn.addEventListener('click', () => this.cb.onBuy('offering'));
    }
    list.appendChild(orow);
  }

  renderCatalog() {
    const g = this.game;
    const list = this.$('catalog-list');
    list.innerHTML = '';
    const add = (icon, name, desc, found, hint) => {
      const d = document.createElement('div');
      d.className = 'cat-item' + (found ? '' : ' locked');
      d.innerHTML = `<span class="cat-icon">${found ? icon : '❔'}</span><span><b>${found ? name : 'Undiscovered'}</b> — ${found ? desc : hint}</span>`;
      list.appendChild(d);
    };
    // Locked entries carry a where-to-look hint: a whole zone (Ember Springs,
    // 3 of 15 shards) went unfound in the Nov 18 live playtest because nothing
    // told the player it existed. The hint names the area, never the spot.
    for (const s of SHARDS) add(s.icon, `${s.name} (${s.zone})`, s.desc, g.collected.has(s.id), `Somewhere in ${s.zone} — keep exploring…`);
    for (const lm of LANDMARKS) add(lm.icon, lm.name, lm.desc, g.landmarks.has(lm.id), `${lm.name} is out there somewhere — keep exploring…`);
    const total = SHARDS.length + LANDMARKS.length;
    const found = g.collected.size + g.landmarks.size;
    const head = document.createElement('div');
    head.style.cssText = 'padding:6px;font-weight:700;color:#8fd0ff';
    head.textContent = `Discovered ${found} / ${total}`;
    list.prepend(head);
  }

  toggleCatalog(open) {
    const p = this.$('catalog-panel');
    if (open) { this.renderCatalog(); p.classList.remove('hidden'); }
    else p.classList.add('hidden');
  }

  // Objective compass: `angle` is the signed bearing to the current objective
  // relative to the camera's view direction (0 = straight ahead, + = to the
  // right), or null to hide. The marker pins to the bar edge past ±60°.
  setCompass(angle, text) {
    const wrap = this.$('compass');
    if (angle === null || angle === undefined) { wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');
    const clamped = Math.max(-1.05, Math.min(1.05, angle));
    this.$('compass-marker').style.left = `${50 + (clamped / 1.05) * 46}%`;
    if (text !== this._compassText) { this._compassText = text; this.$('compass-label').textContent = text; }
  }

  setInteractPrompt(text) {
    const el = this.$('interact-prompt');
    if (text) { el.textContent = text; el.classList.remove('hidden'); }
    else el.classList.add('hidden');
  }

  toast(msg, ms = 3400) {
    const el = this.$('toast');
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  showArea(label) {
    const el = this.$('area-label');
    el.textContent = label; el.classList.remove('hidden');
    clearTimeout(this._areaTimer);
    this._areaTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  showFinale() { this.$('finale-overlay').classList.remove('hidden'); }
  setPaused(paused) { this.$('pause-panel').classList.toggle('hidden', !paused); if (paused) this.refresh(); }
}
