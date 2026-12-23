const KEY = 'troven:save';
const VERSION = 1;

export interface Save {
  version: number;
  seed: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export function loadSave(): Save | null {
  try {
    const save = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (save?.version !== VERSION) return null;
    return [save.seed, save.x, save.y, save.z, save.yaw].every(Number.isFinite) ? save : null;
  } catch {
    return null;
  }
}

export function writeSave(save: Omit<Save, 'version'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...save }));
  } catch (error) {
    console.warn('Não foi possível salvar o progresso', error);
  }
}
