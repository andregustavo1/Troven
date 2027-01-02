import type { Pad } from './life/hero';

/** Medidas dos controles, em pixels do jogo. */
export const STICK_RADIUS = 20;
export const BUTTON_RADIUS = 15;
/** Distância do centro, em pixels do jogo, a partir da qual o direcional vale. */
const DEAD_ZONE = STICK_RADIUS * 0.1;

export interface View {
  width: number;
  height: number;
  /** Pixels CSS por pixel do jogo. */
  scale: number;
  safe: { left: number; right: number; top: number; bottom: number };
}

export type ButtonName = 'jump' | 'attack' | 'parry';
const BUTTONS: ButtonName[] = ['jump', 'attack', 'parry'];

const KEYS: Record<string, ButtonName | 'left' | 'right' | 'up' | 'down'> = {
  Space: 'jump', KeyJ: 'attack', KeyF: 'attack', KeyK: 'parry', KeyG: 'parry',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
};

/** Direcional fixo na metade esquerda; na direita, cada toque vale para o botão mais próximo. */
export class Input {
  touch = matchMedia('(pointer: coarse)').matches;
  stick = { active: false, knobX: 0, knobY: 0 };
  private asleep = false;
  private stickId = -1;
  private touches = new Map<number, ButtonName>();
  private keys = new Set<string>();
  private pressed = new Set<ButtonName>();
  private released = new Set<ButtonName>();

  /** Quem mais quer os toques e as teclas antes dos controles: a bolsa. Verdadeiro é dele. */
  tap: ((x: number, y: number, pointer: number) => boolean) | null = null;
  key: ((code: string) => boolean) | null = null;
  /** A pausa vem antes de todos, e vale até com ele caído. */
  menu: { tap(x: number, y: number): boolean; key(code: string): boolean } | null = null;

  constructor(target: HTMLElement, private view: View) {
    target.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const x = e.clientX / view.scale;
      const y = e.clientY / view.scale;
      if (this.menu?.tap(x, y)) return;
      if (!this.asleep && this.tap?.(x, y, e.pointerId)) return;
      if (e.pointerType === 'mouse') return;
      this.touch = true;
      if (x < view.width / 2) {
        if (this.stickId !== -1) return;
        this.stickId = e.pointerId;
        this.stick.active = true;
        this.drag(x, y);
      } else if (!this.asleep) {
        this.press(this.nearest(x, y), () => this.touches.set(e.pointerId, this.nearest(x, y)));
      }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stickId) this.drag(e.clientX / view.scale, e.clientY / view.scale);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) {
      addEventListener(type, (e) => {
        const button = this.touches.get(e.pointerId);
        this.touches.delete(e.pointerId);
        // Só soltar de verdade age; um toque cancelado pelo sistema, não.
        if (button && type === 'pointerup' && !this.held(button)) this.released.add(button);
        if (e.pointerId === this.stickId) this.releaseStick();
      });
    }

    addEventListener('keydown', (e) => {
      if (!e.repeat && this.menu?.key(e.code)) { e.preventDefault(); return; }
      if (!e.repeat && !this.asleep && this.key?.(e.code)) { e.preventDefault(); return; }
      const action = KEYS[e.code];
      if (!action) return;
      e.preventDefault();
      if (e.repeat) return;
      if (isButton(action)) {
        if (!this.asleep) this.press(action, () => this.keys.add(e.code));
      }
      else this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => {
      const action = KEYS[e.code];
      if (this.keys.delete(e.code) && action && isButton(action) && !this.held(action)) this.released.add(action);
    });

    // Uma ligação ou troca de app pode engolir o "soltar": zera tudo.
    addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => this.reset());

    // No Safari, sem isto, toques longos e pinças ainda acionam gestos da página.
    for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) {
      document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
    }
  }

  /**
   * Derrubado, os botões se apagam e nenhum toque vale, nem os que já estavam na tela. Só o dedo no
   * direcional continua acompanhado, para valer assim que a luta recomeça.
   */
  get off() {
    return this.asleep;
  }

  set off(asleep: boolean) {
    if (asleep && !this.asleep) {
      this.touches.clear();
      this.pressed.clear();
      this.released.clear();
      for (const code of this.keys) if (isButton(KEYS[code]!)) this.keys.delete(code);
    }
    this.asleep = asleep;
  }

  /** Centro do direcional. */
  get stickHome() {
    const { height, safe } = this.view;
    return { x: safe.left + STICK_RADIUS + 16, y: height - safe.bottom - STICK_RADIUS - 8 };
  }

  buttonHome(name: ButtonName) {
    const { width, height, safe } = this.view;
    const x = width - safe.right - BUTTON_RADIUS - 14;
    const y = height - safe.bottom - BUTTON_RADIUS - 11;
    const gap = BUTTON_RADIUS * 2 + 7;
    if (name === 'jump') return { x, y };
    if (name === 'attack') return { x: x - gap, y };
    return { x: x - gap * 2, y };
  }

  held(name: ButtonName) {
    if ([...this.touches.values()].includes(name)) return true;
    return [...this.keys].some((code) => KEYS[code] === name);
  }

  /** Para onde o direcional aponta, de -1 a 1 em cada eixo (y para baixo). */
  get aim() {
    if (this.asleep) return { x: 0, y: 0 };
    const { knobX, knobY } = this.stick;
    if (Math.hypot(knobX, knobY) >= DEAD_ZONE) return { x: knobX / STICK_RADIUS, y: knobY / STICK_RADIUS };
    const key = (name: string) => Number([...this.keys].some((code) => KEYS[code] === name));
    return { x: key('right') - key('left'), y: key('down') - key('up') };
  }

  /** Lê os controles do próximo passo; apertar e soltar são entregues uma única vez. */
  read(): Pad {
    const { x: aimX, y: aimY } = this.aim;
    const { knobX, knobY } = this.stick;
    const axis = !this.asleep && Math.hypot(knobX, knobY) >= DEAD_ZONE ? stickAxis(knobX, knobY) : aimX;
    const controls = {
      axis,
      aimX,
      aimY,
      jumpPressed: this.pressed.has('jump'),
      jumpHeld: this.held('jump'),
      attackPressed: this.pressed.has('attack'),
      attackHeld: this.held('attack'),
      attackReleased: this.released.has('attack'),
      parryPressed: this.pressed.has('parry'),
      parryHeld: this.held('parry'),
    };
    this.pressed.clear();
    this.released.clear();
    return controls;
  }

  private press(name: ButtonName, hold: () => void) {
    if (!this.held(name)) this.pressed.add(name);
    hold();
  }

  private nearest(x: number, y: number): ButtonName {
    const distance = (name: ButtonName) => {
      const home = this.buttonHome(name);
      return Math.hypot(home.x - x, home.y - y);
    };
    return BUTTONS.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  }

  private drag(x: number, y: number) {
    const home = this.stickHome;
    const dx = x - home.x;
    const dy = y - home.y;
    const reach = Math.max(1, Math.hypot(dx, dy) / STICK_RADIUS);
    this.stick.knobX = dx / reach;
    this.stick.knobY = dy / reach;
  }

  private releaseStick() {
    this.stickId = -1;
    this.stick = { active: false, knobX: 0, knobY: 0 };
  }

  reset() {
    this.releaseStick();
    this.touches.clear();
    this.keys.clear();
    this.pressed.clear();
    this.released.clear();
  }
}

const isButton = (action: string): action is ButtonName => (BUTTONS as string[]).includes(action);

/** O raio dá o passo. Na diagonal, a borda ainda dá a corrida inteira. */
export function stickAxis(dx: number, dy = 0): number {
  const radius = Math.hypot(dx, dy);
  if (radius <= DEAD_ZONE || Math.abs(dx) < Math.abs(dy) * Math.tan(Math.PI / 8)) return 0;
  return Math.sign(dx) * Math.min(1, (radius - DEAD_ZONE) / (STICK_RADIUS - DEAD_ZONE));
}
