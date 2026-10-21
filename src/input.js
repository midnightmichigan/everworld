// EVERWORLD — unified input: keyboard/mouse, touch joystick, Gamepad API (Xbox controller).
export class Input {
  constructor(canvas) {
    this.moveX = 0; this.moveZ = 0;         // -1..1, camera-relative applied by player
    this.camDX = 0; this.camDY = 0;         // camera orbit deltas (consumed per-frame)
    this.jumpQueued = false;
    this.interactQueued = false;
    this.pauseQueued = false;
    this.keys = {};
    this.usingTouch = false;
    this.usingGamepad = false;
    this._padPrev = [];
    this._joy = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0 };

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space') { this.jumpQueued = true; e.preventDefault(); }
      if (e.code === 'KeyE') this.interactQueued = true;
      if (e.code === 'Escape' || e.code === 'KeyP') this.pauseQueued = true;
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    // Mouse-drag camera orbit on the canvas.
    let dragging = false, lx = 0, ly = 0;
    canvas.addEventListener('mousedown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      this.camDX += (e.clientX - lx) * 0.005; this.camDY += (e.clientY - ly) * 0.004;
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener('mouseup', () => { dragging = false; });
    canvas.addEventListener('touchstart', () => { this.usingTouch = true; }, { passive: true });

    this._bindTouch();
  }

  _bindTouch() {
    const joy = document.getElementById('joystick');
    const knob = document.getElementById('joystick-knob');
    if (!joy) return;
    const R = 46;
    const setKnob = (dx, dy) => { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; };
    joy.addEventListener('touchstart', (e) => {
      this.usingTouch = true;
      const t = e.changedTouches[0], r = joy.getBoundingClientRect();
      this._joy = { active: true, id: t.identifier, cx: r.left + r.width / 2, cy: r.top + r.height / 2, dx: 0, dy: 0 };
      e.preventDefault();
    }, { passive: false });
    window.addEventListener('touchmove', (e) => {
      if (!this._joy.active) return;
      for (const t of e.changedTouches) {
        if (t.identifier !== this._joy.id) continue;
        let dx = t.clientX - this._joy.cx, dy = t.clientY - this._joy.cy;
        const len = Math.hypot(dx, dy);
        if (len > R) { dx = dx / len * R; dy = dy / len * R; }
        this._joy.dx = dx / R; this._joy.dy = dy / R; setKnob(dx, dy);
      }
    }, { passive: true });
    const end = (e) => {
      for (const t of e.changedTouches) if (t.identifier === this._joy.id) {
        this._joy.active = false; this._joy.dx = 0; this._joy.dy = 0; setKnob(0, 0);
      }
    };
    window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);

    // Camera orbit: drag anywhere on the right half of the screen (outside buttons).
    let camId = null, clx = 0, cly = 0;
    window.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX > window.innerWidth * 0.45 && camId === null && t.target.id === 'game-canvas') {
          camId = t.identifier; clx = t.clientX; cly = t.clientY;
        }
      }
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) if (t.identifier === camId) {
        this.camDX += (t.clientX - clx) * 0.006; this.camDY += (t.clientY - cly) * 0.005;
        clx = t.clientX; cly = t.clientY;
      }
    }, { passive: true });
    const cend = (e) => { for (const t of e.changedTouches) if (t.identifier === camId) camId = null; };
    window.addEventListener('touchend', cend); window.addEventListener('touchcancel', cend);

    const bj = document.getElementById('btn-touch-jump');
    const bi = document.getElementById('btn-touch-interact');
    if (bj) bj.addEventListener('touchstart', (e) => { this.jumpQueued = true; e.preventDefault(); }, { passive: false });
    if (bi) bi.addEventListener('touchstart', (e) => { this.interactQueued = true; e.preventDefault(); }, { passive: false });
  }

  _pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    for (const p of pads) if (p && p.connected) { pad = p; break; }
    if (!pad) { this._pad = null; return; }
    this.usingGamepad = true; this._pad = pad;
    const dz = (v) => (Math.abs(v) < 0.16 ? 0 : v);
    this._padMove = { x: dz(pad.axes[0] || 0), y: dz(pad.axes[1] || 0) };
    this._padCam = { x: dz(pad.axes[2] || 0) * 0.045, y: dz(pad.axes[3] || 0) * 0.035 };
    const pressed = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
    const edge = (i) => pressed(i) && !this._padPrev[i];
    if (edge(0)) this.jumpQueued = true;          // A — jump
    if (edge(2)) this.interactQueued = true;       // X — interact
    if (edge(1)) this.interactQueued = true;       // B — also interact (Edge browser focus quirks)
    if (edge(9)) this.pauseQueued = true;          // Menu/Start — pause
    this._padPrev = pad.buttons.map((b) => b.pressed);
  }

  // Called once per frame by the player controller.
  read() {
    this._pollGamepad();
    let x = 0, z = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) z += 1;
    if (this._joy.active) { x += this._joy.dx; z += this._joy.dy; }
    if (this._pad) { x += this._padMove.x; z += this._padMove.y; this.camDX += this._padCam.x; this.camDY += this._padCam.y; }
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    this.moveX = x; this.moveZ = z;
    this.running = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']) || len > 0.92;
    const out = {
      moveX: this.moveX, moveZ: this.moveZ, running: this.running,
      camDX: this.camDX, camDY: this.camDY,
      jump: this.jumpQueued, interact: this.interactQueued, pause: this.pauseQueued,
    };
    this.camDX = 0; this.camDY = 0;
    this.jumpQueued = false; this.interactQueued = false; this.pauseQueued = false;
    return out;
  }
}
