import type { Controls } from './player';

/** Medidas dos controles, em pixels do jogo. */
export const STICK_RADIUS = 20;
export const JUMP_RADIUS = 17;
const DEAD_ZONE = 0.18;

export interface View {
  width: number;
  height: number;
  /** Pixels CSS por pixel do jogo. */
  scale: number;
  safe: { left: number; right: number; bottom: number };
}

/** Direcional flutuante na metade esquerda; tocar em qualquer ponto da direita pula. */
export class Input {
  touch = matchMedia('(pointer: coarse)').matches;
  stick = { active: false, x: 0, y: 0, knobX: 0, knobY: 0 };
  jumpTouches = new Set<number>();
  private stickId = -1;
  private axis = 0;
  private queued = false;
  private keys = new Set<string>();

  constructor(target: HTMLElement, private view: View) {
    target.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.pointerType === 'mouse') return;
      this.touch = true;
      const x = e.clientX / view.scale;
      const y = e.clientY / view.scale;
      if (x < view.width / 2) {
        if (this.stickId !== -1) return;
        this.stickId = e.pointerId;
        this.stick = { active: true, x, y, knobX: 0, knobY: 0 };
      } else {
        this.jumpTouches.add(e.pointerId);
        this.queued = true;
      }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stickId) this.drag(e.clientX / view.scale, e.clientY / view.scale);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      addEventListener(type, (e) => {
        this.jumpTouches.delete(e.pointerId);
        if (e.pointerId === this.stickId) this.releaseStick();
      });
    }

    addEventListener('keydown', (e) => {
      if (!KEYS.has(e.code)) return;
      e.preventDefault();
      if (!e.repeat && JUMP_KEYS.includes(e.code)) this.queued = true;
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));

    // Uma ligação ou troca de app pode engolir o "soltar": zera tudo.
    addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => this.reset());

    // No Safari, sem isto, toques longos e pinças ainda acionam gestos da página.
    for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) {
      document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
    }
  }

  /** Onde o direcional descansa quando ninguém está tocando. */
  get stickHome() {
    const { height, safe } = this.view;
    return { x: safe.left + STICK_RADIUS + 16, y: height - safe.bottom - STICK_RADIUS - 8 };
  }

  get jumpHome() {
    const { width, height, safe } = this.view;
    return { x: width - safe.right - JUMP_RADIUS - 18, y: height - safe.bottom - JUMP_RADIUS - 11 };
  }

  get jumpHeld() {
    return this.jumpTouches.size > 0 || JUMP_KEYS.some((k) => this.keys.has(k));
  }

  /** Lê os controles do próximo passo; o aperto do pulo é entregue uma única vez. */
  read(): Controls {
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const jumpPressed = this.queued;
    this.queued = false;
    return { axis: this.axis || Number(right) - Number(left), jumpHeld: this.jumpHeld, jumpPressed };
  }

  private drag(x: number, y: number) {
    const s = this.stick;
    let dx = x - s.x;
    let dy = y - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_RADIUS) {
      // A base acompanha o dedo, então inverter a direção responde na hora.
      s.x = x - (dx / dist) * STICK_RADIUS;
      s.y = y - (dy / dist) * STICK_RADIUS;
      dx = x - s.x;
      dy = y - s.y;
    }
    s.knobX = dx;
    s.knobY = dy;
    this.axis = stickAxis(dx / STICK_RADIUS);
  }

  private releaseStick() {
    this.stickId = -1;
    this.axis = 0;
    this.stick.active = false;
  }

  private reset() {
    this.releaseStick();
    this.jumpTouches.clear();
    this.keys.clear();
    this.queued = false;
  }
}

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const KEYS = new Set([...JUMP_KEYS, 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD']);

/** Tira a zona morta e chega ao máximo antes da borda, para correr sem esticar o dedo. */
export function stickAxis(raw: number): number {
  const amount = Math.min(1, Math.max(0, (Math.abs(raw) - DEAD_ZONE) / (0.8 - DEAD_ZONE)));
  return amount === 0 ? 0 : Math.sign(raw) * amount;
}
