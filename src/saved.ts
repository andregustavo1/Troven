import { Cloud } from './cloud';
import { World } from './world/ecology';

/** O mundo guardado no aparelho. Sem espaço ou sem permissão, o jogo segue sem guardar. */
const KEY = 'troven.mundo';

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (text: string) => { try { localStorage.setItem(KEY, text); return true; } catch { return false; } };

/** A cópia que acompanha o jogador de um aparelho para o outro. */
export const cloud = new Cloud({ read, write, opens: (text) => World.load(text) !== null });

export function store(world: World): boolean {
  if (!write(world.save())) return false;
  cloud.touch();
  return true;
}
export function forget() {
  try { localStorage.removeItem(KEY); } catch { /* não havia nada guardado */ }
}
/**
 * Uma era nova: o usuário pediu que todos recomeçassem num mundo novo. Cada aparelho esquece o seu uma vez só; aumentar
 * este número de novo, só a pedido dele.
 */
const ERA = 1, MARK = 'troven.era';
export function dawn(): boolean {
  try {
    if (Number(localStorage.getItem(MARK)) >= ERA) return false;
    const had = read() !== null;
    if (had) { cloud.anew(); forget(); }
    localStorage.setItem(MARK, String(ERA));
    return had;
  } catch { return false; }
}
export function load(): World | null {
  const text = read();
  return text ? World.load(text) : null;
}
