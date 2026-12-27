export class Keyboard {
  constructor(controls, onPause, active) {
    this.controls = controls;
    this.keys = new Set();
    this.pressed = new Set();
    this.down = (e) => {
      if (e.code === 'Escape' && !e.repeat) {
        onPause();
        return;
      }
      if (!active() || e.altKey || e.ctrlKey || e.metaKey) return;
      if ([...Object.values(this.controls), 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) {
          this.keys.add(e.code);
          this.pressed.add(e.code);
        }
      }
    };
    this.up = (e) => this.keys.delete(e.code);
    this.blur = () => this.clear();
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', this.up);
    window.addEventListener('blur', this.blur);
  }
  intent() {
    // Deliver even a complete press/release between consecutive simulation ticks.
    const held = (key) => this.keys.has(key) || this.pressed.has(key);
    const has = (name, alias) => held(this.controls[name]) || held(alias);
    const intent = {
      move: Number(has('right', 'ArrowRight')) - Number(has('left', 'ArrowLeft')),
      jump: has('jump', 'ArrowUp'),
      kick: held(this.controls.kick),
    };
    this.pressed.clear();
    return intent;
  }
  clear() {
    this.keys.clear();
    this.pressed.clear();
  }
  destroy() {
    window.removeEventListener('keydown', this.down);
    window.removeEventListener('keyup', this.up);
    window.removeEventListener('blur', this.blur);
  }
}
