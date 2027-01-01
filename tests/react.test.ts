import { describe, expect, it } from 'vitest';
import { fullLife } from '../src/life/being';
import { reserveOf } from '../src/life/hunger';
import type { Act } from '../src/life/acts';
import type { Kind } from '../src/life/species';
import { arena, corners, put, run, someone, still } from './arena';

/** Segundos que `kind` passa em cada coisa, diante de outro inteiro ou no fim das forças. */
function facing(kind: Kind, other: Kind, ill: 'well' | 'hurt' | 'thin', { gap = 110, left = 0.75, seconds = 12, pack = 0, hour = 400 } = {}) {
  const sums: Partial<Record<Act, number>> = {};
  let close = 0;
  for (let n = 0; n < 5; n++) {
    const st = arena({ cols: 150 });
    st.time = hour;
    corners(st);
    const a = someone(kind, { pack, seed: 500 + n * 31 });
    a.fuel = reserveOf(a) * left;
    const b = someone(other, { pack, seed: 900 + n * 17 });
    if (ill === 'hurt') b.life = fullLife(b) * 0.14;
    if (ill === 'thin') b.fuel = 0;
    const [me, o] = [put(st, a, 400), put(st, b, 400 + gap)];
    still(o);
    run(st, seconds, undefined, {}, () => { const { act } = me.mind.intent; const k = (me.mind.intent.who?.life === o ? '' : '-') + act as Act; sums[k] = (sums[k] ?? 0) + 1 / 600; });
    close += Math.abs(me.x - o.x) / 5;
  }
  return { sums, close, of: (...acts: Act[]) => acts.reduce((n, k) => n + (sums[k] ?? 0), 0) };
}

describe('o corpo dos outros pesa nas decisões', () => {
  it('entre duas presas iguais, quem caça vai atrás da que sangra, mesmo mais longe', () => {
    let [chose, right, wrong] = [0, 0, 0];
    for (let n = 0; n < 8; n++) {
      const st = arena({ cols: 150 });
      st.time = 400;
      corners(st);
      const a = someone('raio', { seed: 500 + n * 31 });
      a.fuel = reserveOf(a) * 0.4;
      const me = put(st, a, 400);
      const [near, far] = [640, 664].map((x, i) => { const b = someone('bule', { seed: 900 + n * 17 + i }); if (i) b.life = fullLife(b) * 0.2; const o = put(st, b, x); still(o); return o; });
      let who = null;
      for (let i = 0; i < 600 && !who; i++) { run(st, 0.1); const { act, who: t } = me.mind.intent; if (act === 'hunt' || act === 'stalk') who = t!.life; }
      // Dá tempo de reparar no sangue: quem já escolheu a boa muda de ideia.
      for (let i = 0; i < 25 && who === near; i++) { run(st, 0.1); who = me.mind.intent.who?.life ?? who; }
      if (who) chose++;
      if (who === far) right++;
      else if (who === near) wrong++;
    }
    expect(chose).toBeGreaterThanOrEqual(5);
    expect(right).toBeGreaterThan(wrong * 2);
  });
  it('reparar que alguém está mal faz parar e olhar', () => {
    const [well, hurt] = [facing('chifre', 'bule', 'well', { left: 0.95 }), facing('chifre', 'bule', 'hurt', { left: 0.95 })];
    expect(hurt.of('watch')).toBeGreaterThan(well.of('watch') + 0.3);
  });
  it('do predador magro se guarda mais distância do que do gordo', () => {
    const [well, thin] = [facing('bule', 'folha', 'well'), facing('bule', 'folha', 'thin')];
    const shun = (f: typeof well) => f.of('flee', 'hide', 'back', 'freeze', 'warn');
    expect(shun(thin) + thin.close / 100).toBeGreaterThan(shun(well) + well.close / 100);
  });
  it('o bando espera pelo ferido que ficou para trás', () => {
    const [well, hurt] = [facing('lobo', 'lobo', 'well', { pack: 77, gap: 200, left: 0.95, seconds: 20, hour: 610 }), facing('lobo', 'lobo', 'hurt', { pack: 77, gap: 200, left: 0.95, seconds: 20, hour: 610 })];
    expect(hurt.of('follow', 'groom', 'give', 'watch')).toBeGreaterThan(well.of('follow', 'groom', 'give', 'watch') + 0.5);
  });
});
