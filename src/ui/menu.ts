import { saveSettings, type Settings } from '../core/settings';
import { showBattery } from './battery';

const el = (id: string) => document.getElementById(id)!;

/** Canto superior direito: fps, bateria e configurações. */
export class Menu {
  /** Média de quadros por segundo do último meio segundo. */
  fps = 0;
  private readonly label = el('fps');
  private readonly panel = el('settings');
  private readonly button = el('settings-button');
  private frames = 0;
  private elapsed = 0;

  constructor(settings: Settings, surface: HTMLElement, onChange: (settings: Settings) => void) {
    this.button.addEventListener('click', () => this.toggle(!!this.panel.hidden));
    surface.addEventListener('pointerdown', () => this.toggle(false));
    for (const input of this.panel.querySelectorAll('input')) {
      const name = input.name as keyof Settings;
      input.checked = settings[name];
      input.addEventListener('change', () => {
        settings[name] = input.checked;
        saveSettings(settings);
        apply();
      });
    }
    const apply = () => {
      this.label.hidden = !settings.fps;
      onChange(settings);
    };
    apply();
    void showBattery(el('battery'));
  }

  /** Chamar a cada quadro, com o tempo real decorrido em segundos. */
  tick(elapsed: number) {
    this.frames++;
    this.elapsed += elapsed;
    if (this.elapsed < 0.5) return;
    this.fps = Math.round(this.frames / this.elapsed);
    this.label.textContent = String(this.fps);
    this.frames = this.elapsed = 0;
  }

  private toggle(open: boolean) {
    this.panel.hidden = !open;
    this.button.setAttribute('aria-expanded', String(open));
    // Sem foco, a barra de espaço volta a ser só o pulo.
    this.button.blur();
  }
}
