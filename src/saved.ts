import { World } from './world/ecology';

/** O mundo guardado no aparelho. Sem espaço ou sem permissão, o jogo segue sem guardar. */
const KEY = 'troven.mundo';

export function store(world: World): boolean {
  try {
    localStorage.setItem(KEY, world.save());
    return true;
  } catch {
    return false;
  }
}
export function forget() {
  try { localStorage.removeItem(KEY); } catch { /* não havia nada guardado */ }
}
export function load(): World | null {
  try {
    const text = localStorage.getItem(KEY);
    return text ? World.load(text) : null;
  } catch {
    return null;
  }
}
