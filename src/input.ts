import type { Controls } from './player';

/** Medidas dos controles, em pixels do jogo. */
export const STICK_RADIUS = 20;
export const JUMP_RADIUS = 17;
/** Distância do centro, em pixels do jogo, a partir da qual o pinguim anda. */
const DEAD_ZONE = 4;

export interface View {
  width: number;
  height: number;
  /** Pixels CSS por pixel do jogo. */
  scale: number;
  safe: { left: number; right: number; bottom: number };
}

/** Direcional fixo, que aceita toques em toda a metade esquerda; na direita, qualquer ponto pula. */
export class Input {
  touch = matchMedia('(pointer: coarse)').matches;
  stick = { active: false, knobX: 0, knobY: 0 };
  jumpTouches = new Set<number>();
  private stickId = -1;
  private axis = 0;
  private released = false;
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
        this.stick.active = true;
        this.drag(x, y);
      } else {
        this.jumpTouches.add(e.pointerId);
      }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stickId) this.drag(e.clientX / view.scale, e.clientY / view.scale);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      addEventListener(type, (e) => {
        // Só soltar de verdade pula; um toque cancelado pelo sistema, não.
        if (this.jumpTouches.delete(e.pointerId) && type === 'pointerup' && !this.jumpHeld) this.released = true;
        if (e.pointerId === this.stickId) this.releaseStick();
      });
    }

    addEventListener('keydown', (e) => {
      if (!KEYS.has(e.code)) return;
      e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => {
      if (this.keys.delete(e.code) && JUMP_KEYS.includes(e.code) && !this.jumpHeld) this.released = true;
    });

    // Uma ligação ou troca de app pode engolir o "soltar": zera tudo.
    addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => this.reset());

    // No Safari, sem isto, toques longos e pinças ainda acionam gestos da página.
    for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) {
      document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
    }
  }

  /** Centro do direcional. */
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

  /** Lê os controles do próximo passo; o soltar do pulo é entregue uma única vez. */
  read(): Controls {
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const jumpReleased = this.released;
    this.released = false;
    return { axis: this.axis || Number(right) - Number(left), jumpHeld: this.jumpHeld, jumpReleased };
  }

  private drag(x: number, y: number) {
    const home = this.stickHome;
    const dx = x - home.x;
    const dy = y - home.y;
    const reach = Math.max(1, Math.hypot(dx, dy) / STICK_RADIUS);
    this.stick.knobX = dx / reach;
    this.stick.knobY = dy / reach;
    this.axis = stickAxis(dx);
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
    this.released = false;
  }
}

const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
const KEYS = new Set([...JUMP_KEYS, 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD']);

/** Tudo ou nada: parado perto do centro, velocidade total fora dele. */
export function stickAxis(dx: number): -1 | 0 | 1 {
  return Math.abs(dx) < DEAD_ZONE ? 0 : dx > 0 ? 1 : -1;
}
