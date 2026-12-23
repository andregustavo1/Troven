const STICK_RADIUS = 52;
const DEAD_ZONE = 0.12;
const LOOK_SPEED = 0.006;

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/**
 * Toque: metade esquerda = direcional que aparece sob o dedo; direita = câmera.
 * Computador: WASD/setas, espaço e arrastar o mouse.
 */
export class Input {
  /** Direção de movimento, com módulo até 1. `moveY` positivo = para frente. */
  moveX = 0;
  moveY = 0;
  jump = false;

  private readonly keys = new Set<string>();
  private readonly stick = el('stick');
  private readonly knob = el('knob');
  private readonly jumpButton = el('jump');
  private stickPointer: number | null = null;
  private lookPointer: number | null = null;
  private jumpPointer: number | null = null;
  private stickX = 0;
  private stickY = 0;
  private originX = 0;
  private originY = 0;
  private lastX = 0;
  private lastY = 0;
  private lookX = 0;
  private lookY = 0;

  constructor(surface: HTMLElement) {
    surface.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.jumpButton.addEventListener('pointerdown', (e) => {
      this.jumpPointer = e.pointerId;
      this.jumpButton.classList.add('pressed');
    });

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', this.reset);
    document.addEventListener('visibilitychange', this.reset);

    // O Safari ignora user-scalable=no; isto impede o zoom, a lupa e o menu.
    const prevent = (e: Event) => e.preventDefault();
    for (const type of ['gesturestart', 'touchstart', 'touchmove', 'contextmenu', 'dblclick']) {
      document.addEventListener(type, prevent, { passive: false });
    }
  }

  /** Recalcula o movimento; chamar uma vez por quadro. */
  update() {
    const held = (...codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    let x = this.stickX + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
    let y = this.stickY + held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown');
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    this.moveX = x;
    this.moveY = y;
    this.jump = this.jumpPointer !== null || this.keys.has('Space');
  }

  /** Giro de câmera acumulado desde a última chamada, em radianos. */
  consumeLook() {
    const look = { x: this.lookX * LOOK_SPEED, y: this.lookY * LOOK_SPEED };
    this.lookX = this.lookY = 0;
    return look;
  }

  private onDown = (e: PointerEvent) => {
    const left = e.pointerType !== 'mouse' && e.clientX < window.innerWidth / 2;
    if (left && this.stickPointer === null) {
      this.stickPointer = e.pointerId;
      this.originX = e.clientX;
      this.originY = e.clientY;
      this.stick.style.left = `${e.clientX}px`;
      this.stick.style.top = `${e.clientY}px`;
      this.moveKnob(0, 0);
      this.stick.hidden = false;
    } else if (!left && this.lookPointer === null) {
      this.lookPointer = e.pointerId;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    }
  };

  private onMove = (e: PointerEvent) => {
    if (e.pointerId === this.stickPointer) {
      let x = (e.clientX - this.originX) / STICK_RADIUS;
      let y = (e.clientY - this.originY) / STICK_RADIUS;
      const length = Math.hypot(x, y);
      if (length > 1) {
        x /= length;
        y /= length;
      }
      this.moveKnob(x, y);
      const active = length > DEAD_ZONE;
      this.stickX = active ? x : 0;
      this.stickY = active ? -y : 0;
    } else if (e.pointerId === this.lookPointer) {
      this.lookX += e.clientX - this.lastX;
      this.lookY += e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    }
  };

  private onUp = (e: PointerEvent) => {
    if (e.pointerId === this.stickPointer) this.releaseStick();
    if (e.pointerId === this.lookPointer) this.lookPointer = null;
    if (e.pointerId === this.jumpPointer) this.releaseJump();
  };

  /** Ao sair do app o iOS pode não avisar que o dedo saiu da tela. */
  private reset = () => {
    this.keys.clear();
    this.releaseStick();
    this.releaseJump();
    this.lookPointer = null;
  };

  private releaseStick() {
    this.stickPointer = null;
    this.stickX = this.stickY = 0;
    this.stick.hidden = true;
  }

  private releaseJump() {
    this.jumpPointer = null;
    this.jumpButton.classList.remove('pressed');
  }

  private moveKnob(x: number, y: number) {
    this.knob.style.transform = `translate(${x * STICK_RADIUS}px, ${y * STICK_RADIUS}px)`;
  }
}
