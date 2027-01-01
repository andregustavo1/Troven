import { describe, expect, it } from 'vitest';
import { COMBAT, Combat, type CombatControls } from '../src/combat';
import { Penguin, type Act } from '../src/penguin';
import { Player, TUNING, touches, type Controls } from '../src/player';
import { flat } from '../src/terrain';
import { Slug } from '../src/slug';
import { SpearView } from '../src/spear';

const DT = 1 / 120;
const GROUND = 100;
const IDLE = { axis: 0, aimX: 0, aimY: 0, jumpPressed: false, jumpHeld: false, attackPressed: false, attackHeld: false, attackReleased: false, parryPressed: false };
type Input = Partial<Controls & CombatControls>;

/** Roda `steps` passos com o pinguim desenhado em cada um; `see` recebe o que saiu na tela. */
function play(steps: number, input: (n: number) => Input, see: (f: { n: number; spear: SpearView; cells: [number, number][]; player: Player; combat: Combat; hand: { x: number; y: number } | null }) => void, penguin: Penguin | Slug = new Penguin()) {
  const player = new Player();
  const combat = new Combat();
  const spear = new SpearView();
  player.x = 200;
  for (let n = 0; n < steps; n++) {
    const controls = { ...IDLE, ...input(n), slow: combat.aiming };
    for (const event of player.step(DT, controls, flat(0, 400))) penguin.react(event, player);
    combat.step(DT, controls, player, flat(0, 400), []);
    const ahead = player.facing > 0 ? 0 : Math.PI;
    const act: Act | null = combat.stabbing ? { kind: 'stab', angle: combat.stabAngle, power: combat.stabReach / COMBAT.stabReach }
      : combat.aiming ? { kind: 'aim', angle: combat.aim, power: combat.power }
      : combat.guarding ? { kind: 'guard', angle: ahead, power: 1 } : null;
    penguin.act = act;
    penguin.update(DT, player);
    spear.update(DT, player, combat, penguin);
    // O desenho é a parte cara: só sai para quem olha para ele.
    let drawn: [number, number][] | null = null;
    const held = () => spear.held(() => {}, GROUND, player, penguin, combat);
    see({
      n, spear, player, combat,
      get cells() {
        if (!drawn) { const out: [number, number][] = (drawn = []); penguin.draw((x, y) => out.push([x, y]), player.x, GROUND + player.y, player, held()); }
        return drawn;
      },
      get hand() { return held()?.hand ?? null; },
    });
  }
}

const tap = (n: number, at: number) => ({ attackPressed: n === at, attackHeld: n >= at && n < at + 3, attackReleased: n === at + 3 });
const SCENES: Record<string, (n: number) => Input> = {
  parado: () => ({}),
  andando: (n) => ({ axis: n < 60 ? 1 : -1, aimX: n < 60 ? 1 : -1 }),
  espeto: (n) => tap(n, 10),
  'espeto para cima': (n) => ({ ...tap(n, 10), aimX: -0.7, aimY: -0.7 }),
  parry: (n) => ({ parryPressed: n === 10 }),
  'pulo cheio': (n) => ({ jumpPressed: n === 10, jumpHeld: n >= 10 }),
  'pulo curto correndo': (n) => ({ axis: 1, aimX: 1, jumpPressed: n === 20 }),
  bote: (n) => (n < 60 ? { aimY: 1, jumpPressed: n === 10, jumpHeld: n >= 10 } : { axis: 1, aimX: 1 }),
  'salto do deslize': (n) => ({ aimX: 0.7, aimY: 0.7, jumpPressed: n === 10 || n === 40 }),
  deslize: (n) => ({ aimX: 0.7, aimY: 0.7, jumpPressed: n === 10 }),
  abaixado: (n) => ({ aimY: 1, jumpPressed: n === 10, jumpHeld: n >= 10 && n < 80 }),
  mirando: (n) => ({ aimX: 0.9, aimY: -0.4, attackPressed: n === 10, attackHeld: n >= 10 }),
};

describe('pinguim', () => {
  for (const [name, input] of Object.entries(SCENES)) {
    it(`${name}: na grade de pixels, sem entrar no chão, com a mão na lança`, () => {
      let last: { x: number; y: number } | null = null;
      play(160, input, ({ cells, player, combat, hand }) => {
        expect(cells.length).toBeGreaterThan(200);
        for (const [x, y] of cells) {
          if (!Number.isInteger(x) || !Number.isInteger(y) || y >= GROUND) throw new Error(`pixel em ${x}, ${y}`);
        }
        expect(combat.armed).toBe(true);
        // Ao alcance do braço, que sai do meio do corpo.
        expect(Math.hypot(hand!.x, hand!.y + 14)).toBeLessThan(22);
        // Sem saltos de um quadro para o outro, a não ser quando ele se vira.
        const forward = { x: hand!.x * player.facing, y: hand!.y };
        if (last && Math.sign(last.x) === Math.sign(forward.x)) expect(Math.hypot(forward.x - last.x, forward.y - last.y)).toBeLessThan(9);
        last = forward;
      });
    });
  }

  it('no parry a lança gira sempre no mesmo sentido, freia sem tranco e o vento sopra uma vez', () => {
    let last: number | null = null;
    let [spin, before, winds] = [0, 0, 0];
    play(110, SCENES.parry!, ({ n, spear, player, combat }) => {
      const hidden = spear as unknown as { carry: { angle: number }; twirl: { angle: number }; coast: object | null };
      const angle = combat.guarding ? hidden.twirl.angle : hidden.carry.angle;
      if (spear.whirled) winds++;
      if (last !== null && n >= 10 && (combat.guarding || hidden.coast)) {
        const turn = Math.atan2(Math.sin(angle - last), Math.cos(angle - last));
        expect(turn).toBeGreaterThan(-0.01);
        // Num quadro de 60 por segundo, menos de um quarto de volta: o olho acompanha.
        expect(turn).toBeLessThan(Math.PI / 4);
        if (spin > 1) expect(Math.abs(turn - before)).toBeLessThan(0.12);
        before = turn;
        spin += turn;
      }
      last = angle;
      expect(player.dead).toBe(false);
    });
    expect(spin).toBeGreaterThan(Math.PI * 3);
    expect(winds).toBe(1);
  });

  it('de pé e parado tem a altura do modelo e fica com os pés no chão', () => {
    play(5, () => ({}), ({ cells }) => {
      const rows = cells.map(([, y]) => y);
      expect(Math.max(...rows)).toBe(GROUND - 1);
      expect(Math.min(...rows)).toBe(GROUND - 27);
    });
  });

  it('de pé, leva golpe até o alto da cabeça desenhada, mas esbarra só com o corpo', () => {
    play(5, () => ({}), ({ cells, player }) => {
      const tall = GROUND - Math.min(...cells.map(([, y]) => y));
      expect(player.hurtbox.y0).toBe(-tall);
      expect(player.height).toBe(tall);
      expect(player.body.y0).toBe(-TUNING.solidHeight);
      expect(touches(player.hurtbox, player.x, -tall + 1)).toBe(true);
      expect(touches(player.hurtbox, player.x, -tall - 1)).toBe(false);
    });
  });

  it('abaixado cabe no corpo que pode ser atingido, com no máximo a cabeça passando', () => {
    play(60, SCENES.abaixado!, ({ n, cells }) => {
      if (n < 40) return;
      expect(GROUND - Math.min(...cells.map(([, y]) => y))).toBeLessThanOrEqual(17);
    });
  });

  it('parado há um tempo, apoia a lança em pé no chão e depois a recolhe; qualquer golpe sai dela na hora', () => {
    const angles: number[] = [];
    play(120 * 10, () => ({}), ({ n, spear, cells, hand }) => {
      const { angle, y, ahead } = (spear as unknown as { carry: { angle: number; y: number; ahead: number } }).carry;
      angles[n] = angle;
      for (const [, row] of cells) if (row >= GROUND) throw new Error(`pixel em ${row}`);
      expect(Math.hypot(hand!.x, hand!.y + 14)).toBeLessThan(22);
      // Em pé, o cabo não sai do chão com a respiração.
      if (n > 120 * 4 && n < 120 * 7.9) expect(y - ahead).toBeCloseTo(-17, 1);
    });
    expect(angles[120 * 2]).toBeCloseTo(-0.08, 1);
    expect(angles[120 * 5]).toBeCloseTo(-Math.PI / 2, 2);
    expect(angles[120 * 9]).toBeCloseTo(-0.08, 1);
    play(120 * 5, (n) => tap(n, 120 * 4), ({ n, combat }) => {
      if (n === 120 * 4 + 4) expect(combat.stabbing).toBe(true);
    });
  });

  it('sem a lança, não há o que segurar', () => {
    play(200, (n) => ({ aimX: 1, attackPressed: n === 10, attackHeld: n >= 10 && n < 60, attackReleased: n === 60 }), ({ combat, hand, cells }) => {
      expect(hand === null).toBe(!combat.armed);
      expect(cells.length).toBeGreaterThan(200);
    });
  });
});

describe('slugpenguin', () => {
  for (const [name, input] of Object.entries(SCENES)) {
    it(`${name}: inteiro, sem entrar no chão, sem se esticar, com a mão na lança`, () => {
      play(400, input, ({ cells, player, combat, hand }) => {
        expect(cells.length).toBeGreaterThan(200);
        for (const [x, y] of cells) {
          if (!Number.isInteger(x) || !Number.isInteger(y) || y >= GROUND) throw new Error(`pixel em ${x}, ${y}`);
          // O rabo e o cachecol arrastam, mas nada se solta do corpo.
          if (Math.hypot(x - player.x, y - GROUND - player.y + 13) > 44) throw new Error(`solto em ${x}, ${y}`);
        }
        expect(combat.armed).toBe(true);
        expect(Math.hypot(hand!.x, hand!.y + 14)).toBeLessThan(22);
      }, new Slug());
    });
  }

  it('volta a ficar em pé e quieto depois de correr', () => {
    const tops: number[] = [];
    play(400, (n) => ({ axis: n < 60 ? 1 : 0 }), ({ n, cells }) => {
      if (n > 330) tops.push(GROUND - Math.min(...cells.map(([, y]) => y)));
    }, new Slug());
    // Em pé tem a altura da área de acerto; só a respiração mexe.
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(TUNING.height - 1);
    expect(Math.max(...tops)).toBeLessThanOrEqual(TUNING.height + 1);
  });

  it('o rabo nunca fica preso na frente do corpo ao virar', () => {
    for (let first = 5; first <= 100; first += 5) for (const second of [6, 15, 30, 60]) {
      const slug = new Slug();
      play(first + second + 160, (n) => ({ axis: n < first ? 1 : n < first + second ? -1 : 0 }), ({ n, player }) => {
        const nodes = (slug as unknown as { tail: { x: number }[] }).tail;
        // Parado, ele já passou inteiro para trás, esticado.
        if (n === first + second + 159) {
          const behind = nodes.map((t) => (player.x - t.x) * player.facing);
          behind.forEach((b, i) => expect(b, `${first}/${second}, pedaço ${i}`).toBeGreaterThan(i ? behind[i - 1]! : 2));
        }
      }, slug);
    }
  }, 20_000);

  it('todo pulo dá o mortal para a frente, parado ou correndo; o do deslize também, e o bote não', () => {
    for (const side of [1, -1] as const) for (const kind of ['parado', 'correndo', 'deslize', 'bote']) {
      const [player, slug] = [new Player(), new Slug()];
      player.x = 300;
      player.facing = side;
      const spins: number[] = [];
      for (let n = 0; n < 114; n++) {
        const [slide, pounce] = [kind === 'deslize', kind === 'bote'];
        const go = kind === 'correndo' || slide || (pounce && n >= 66) ? side : 0;
        const aimY = (slide && n < 45) || (pounce && n < 66) ? 1 : 0;
        const jumpPressed = n === 10 ? pounce : n === 40 ? slide : n === 66 && !pounce;
        for (const e of player.step(DT, { axis: go, aimX: go, aimY, jumpPressed, jumpHeld: pounce && n < 66 }, flat(0, 600))) slug.react(e, player);
        slug.update(DT, player);
        if (n > 72) spins.push(slug.place(player, 0, 0).spin * side);
      }
      if (kind === 'bote') expect(spins.every((s) => s === 0)).toBe(true);
      else spins.forEach((s, i) => expect(s, kind).toBeGreaterThan(i ? spins[i - 1]! : 0));
    }
  });
});
