/** Barra de vida no centro inferior da tela. */
export class HealthBar {
  private readonly bar = document.getElementById('health')!;
  private readonly fill = document.getElementById('health-fill')!;
  private readonly label = document.getElementById('health-label')!;
  private shown = '';

  update(hp: number, max: number) {
    const text = `${Math.ceil(hp)}/${max}`;
    if (text === this.shown) return;
    this.shown = text;
    this.label.textContent = text;
    this.fill.style.transform = `scaleX(${hp / max})`;
    this.bar.setAttribute('aria-valuemax', String(max));
    this.bar.setAttribute('aria-valuenow', String(Math.ceil(hp)));
  }
}
