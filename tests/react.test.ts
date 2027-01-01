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
    // Começa olhando para o outro: o que se mede é o que faz quem viu.
    me.body.facing = 1;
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
  it('à mesma distância, o predador magro assusta mais do que o gordo', () => {
    // Os dois presos no lugar: o que muda é só a magreza, e não para onde cada um correu.
    const fear = (thin: boolean) => {
      let [sum, n] = [0, 0];
      for (let k = 0; k < 12; k++) {
        const st = arena({ cols: 150 });
        st.time = 400;
        const [a, b] = [someone('bule', { seed: 500 + k * 31 }), someone('folha', { seed: 900 + k * 17 })];
        if (thin) b.fuel = 0;
        const [me, o] = [put(st, a, 400), put(st, b, 510)];
        still(o);
        me.body.facing = 1;
        run(st, 6, undefined, {}, () => { me.body.x = 400; const t = me.mind.tracks.get(b.id); if (t && t.sure > 0.5) { sum += t.threat / t.sure; n++; } });
      }
      return sum / n;
    };
    expect(fear(true)).toBeGreaterThan(fear(false));
  });
  it('o bando espera pelo ferido que ficou para trás', () => {
    const [well, hurt] = [facing('lobo', 'lobo', 'well', { pack: 77, gap: 200, left: 0.95, seconds: 20, hour: 610 }), facing('lobo', 'lobo', 'hurt', { pack: 77, gap: 200, left: 0.95, seconds: 20, hour: 610 })];
    expect(hurt.of('follow', 'groom', 'give', 'watch')).toBeGreaterThan(well.of('follow', 'groom', 'give', 'watch') + 0.5);
  });
});

describe('a luz da lanterna', () => {
  /** Até onde `kind` fica de quem está parado ali, com ou sem a lanterna acesa; e o que faz. */
  const beside = (kind: Kind, lit: boolean) => {
    let [still_, came] = [0, 0];
    const away: number[] = [];
    for (let n = 0; n < 6; n++) {
      const st = arena({ cols: 150 });
      st.time = 740;
      corners(st);
      const a = someone(kind, { seed: 500 + n * 31 });
      a.fuel = reserveOf(a) * 0.95;
      const b = someone('penguin', { seed: 900 + n * 17 });
      if (lit) b.belt = { type: 'lantern', fuel: 1, color: 0xffffffff };
      const [me, o] = [put(st, a, 560), put(st, b, 620)];
      still(o);
      me.body.facing = 1;
      run(st, 7, undefined, {}, () => { const { act } = me.mind.intent; if (act === 'freeze') still_ += 1 / 840; if (act === 'inspect') came += 1 / 840; });
      away.push(Math.abs(me.x - o.x));
    }
    // O do meio, e não a média: um só que foi passear por conta própria não conta como susto.
    const far = away.sort((p, q) => p - q)[2]!;
    return { far, still: still_, came };
  };
  it('espanta uns, encolhe outros e chama uns poucos; quem não liga para ela, segue igual', () => {
    for (const kind of ['sombra', 'salamandra'] as const) expect(beside(kind, true).far).toBeGreaterThan(beside(kind, false).far + 15);
    expect(beside('geodo', true).still).toBeGreaterThan(beside('geodo', false).still + 0.5);
    expect(beside('mariposa', true).came).toBeGreaterThan(beside('mariposa', false).came + 0.5);
    expect(beside('chifre', true).far).toBeCloseTo(beside('chifre', false).far, -2);
  });
});
