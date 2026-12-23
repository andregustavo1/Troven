interface BatteryManager extends EventTarget {
  level: number;
}

/** De 1 a 4 barras. */
export const batteryBars = (level: number) => Math.min(4, Math.max(1, Math.ceil(level * 4)));

/**
 * Mostra a carga real do aparelho. O Safari do iPhone não a informa a páginas
 * web; lá o ícone continua escondido.
 */
export async function showBattery(icon: HTMLElement) {
  const { getBattery } = navigator as { getBattery?: () => Promise<BatteryManager> };
  if (!getBattery) return;
  try {
    const battery = await getBattery.call(navigator);
    const update = () => {
      const bars = batteryBars(battery.level);
      icon.dataset.bars = String(bars);
      icon.setAttribute('aria-label', `Bateria ${bars}/4`);
      icon.hidden = false;
    };
    battery.addEventListener('levelchange', update);
    update();
  } catch {
    // Leitura negada pelo navegador: segue sem o ícone.
  }
}
