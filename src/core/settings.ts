const KEY = 'troven:settings';

export interface Settings {
  sound: boolean;
  fps: boolean;
}

export function loadSettings(): Settings {
  const settings: Settings = { sound: true, fps: true };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings> | null;
    if (typeof saved?.sound === 'boolean') settings.sound = saved.sound;
    if (typeof saved?.fps === 'boolean') settings.fps = saved.fps;
  } catch {
    // Dados corrompidos: fica com o padrão.
  }
  return settings;
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Não foi possível salvar as configurações', error);
  }
}
