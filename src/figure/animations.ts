/**
 * Animações do personagem do Veloren (voxygen/anim/src/character), portadas do
 * Rust. Os números são os originais; só saiu o que não usamos (lanterna, planador,
 * ombreiras, outras armas). Cada função parte da pose recebida e a modifica.
 */
import { Quaternion, Vector3 } from 'three';
import type { Bone, Skeleton } from './skeleton';

const { sin, cos, abs, min, max, floor, sqrt, sign, PI } = Math;

export interface Motion {
  /** Velocidade e direção no plano: x direita do mundo, y frente, z cima. */
  velocity: Vector3;
  averageVelocity: Vector3;
  orientation: Vector3;
  /** Orientação suavizada; a diferença para a atual inclina o corpo nas curvas. */
  lastOrientation: Vector3;
  /** Distância "de passada" acumulada; marca o ritmo das pernas. */
  stride: number;
  time: number;
  /** Segundos desde que entrou no estado atual. */
  stateTime: number;
  /** Alterna a perna que vai à frente a cada pulo. */
  jumpSide: 1 | -1;
}

/** Medidas do humano masculino (SkeletonAttr). */
const SCALER = 1.05;
const HEAD_SCALE = 0.9;
const HEAD = [-2.3, 9.5] as const;
const CHEST = [0, 8] as const;
const BELT = [0, -2] as const;
const SHORTS = [0, -5] as const;
const HAND = [7, -0.25, 0.5] as const;
const FOOT = [3.4, 0.5, 2] as const;
/** Mão esquerda no cabo e posição da espada em guarda. */
const SHL = [-0.75, -1, 0.5, 1.47, -0.2] as const;
const SC = [-6, 6, 0, -0.5] as const;

/** Centro da base da cabeça, a partir do osso dela. */
const NECK = new Vector3(0, -HEAD[0], -4.2 * HEAD_SCALE);

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const rx = (a: number) => new Quaternion().setFromAxisAngle(X, a);
const ry = (a: number) => new Quaternion().setFromAxisAngle(Y, a);
const rz = (a: number) => new Quaternion().setFromAxisAngle(Z, a);
const orient = (bone: Bone, first: Quaternion, ...rest: Quaternion[]) => {
  bone.q.copy(first);
  for (const q of rest) bone.q.multiply(q);
};
/** Quanto o personagem está virando, com sinal, até `limit` radianos. */
function turning({ orientation: o, lastOrientation: l }: Motion, limit: number) {
  const lengths = Math.hypot(o.x, o.y) * Math.hypot(l.x, l.y);
  if (lengths < 0.001) return 0;
  const angle = Math.acos(min(1, max(-1, (o.x * l.x + o.y * l.y) / lengths)));
  return min(angle, limit) * sign(o.x * l.y - o.y * l.x);
}

const swing = (phase: number, a: number, b: number) =>
  sqrt(1 / (a + b * sin(phase) ** 2)) * sin(phase);

/**
 * Mantém a base da cabeça no centro do topo do tronco, seja qual for o giro dela.
 * Chamar uma vez, depois das outras animações.
 */
export function seatHead({ head }: Skeleton) {
  const neck = NECK.clone().applyQuaternion(head.q);
  head.p.set(-neck.x, -neck.y, head.p.z + NECK.z - neck.z);
}

export function stand(next: Skeleton, m: Motion) {
  const slow = sin(m.stateTime);
  const impact = max(m.averageVelocity.z, -15);
  const glance = floor((m.time + m.stateTime) / 10);
  const lookX = sin(glance * 7331) * 0.15;
  const lookY = sin(glance * 1337) * 0.07;

  next.head.s.setScalar(HEAD_SCALE);
  next.chest.s.setScalar(1.01);
  next.handL.s.setScalar(1.04);
  next.handR.s.setScalar(1.04);

  next.head.p.set(0, HEAD[0], HEAD[1] + slow * 0.3);
  orient(next.head, rz(lookX), rx(impact * -0.02 + abs(lookY)));
  next.chest.p.set(0, CHEST[0], CHEST[1] + slow * 0.3 + impact * 0.2);
  orient(next.chest, rz(lookX * 0.6), rx(impact * 0.04));
  next.belt.p.set(0, BELT[0] + impact * 0.005, BELT[1]);
  orient(next.belt, rz(lookX * -0.1), rx(impact * -0.03));
  next.shorts.p.set(0, SHORTS[0] + impact * -0.2, SHORTS[1]);
  orient(next.shorts, rz(lookX * -0.2), rx(impact * -0.04));

  for (const [hand, side] of [[next.handL, -1], [next.handR, 1]] as const) {
    hand.p.set(
      side * HAND[0],
      HAND[1] + slow * 0.15 - impact * 0.2,
      HAND[2] + slow * 0.5 + impact * -0.1,
    );
    orient(hand, rx(slow * -0.06 + impact * -0.1));
  }
  next.footL.p.set(-FOOT[0], FOOT[1] - impact * 0.15, FOOT[2]);
  orient(next.footL, rx(impact * 0.02));
  next.footR.p.set(FOOT[0], FOOT[1] + impact * 0.15, FOOT[2]);
  orient(next.footR, rx(impact * -0.02));
}

/** Inclinação do tronco na corrida; no original é 0,5 e joga a cabeça para a frente. */
const LEAN = 0.2;

export function run(next: Skeleton, m: Motion) {
  const { velocity: v, orientation: o } = m;
  const speed = Math.hypot(v.x, v.y);
  const impact = max(m.averageVelocity.z, -8);
  const speednorm = sqrt(speed) * 0.3;
  const lab = 0.6 / SCALER ** 0.75;
  const pace = m.stride * lab;

  const footrotl = swing(pace * 1.6 + PI * 1.4, 0.5, 0.5);
  const footrotr = swing(pace * 1.6 + PI * 0.4, 0.5, 0.5);
  const dirside = sign(o.x * v.x + o.y * v.y);
  // De costas a passada é mais rápida e invertida.
  const beat = pace * (dirside > 0 ? 1.6 : 2.6);
  const foothoril = sin(beat + PI * 1.45) * dirside;
  const foothorir = sin(beat + PI * 0.45) * dirside;
  const footvertl = sin(beat);
  const footvertr = sin(beat + PI);
  const strafeside = sign(o.x * v.y - o.y * v.x);
  const footstrafel = sin(pace * 1.6 + PI * 1.5) * strafeside;
  const footstrafer = sin(pace * 1.6 + PI) * -strafeside;
  const footvertsl = sin(pace * 1.6);
  const footvertsr = sin(pace * 1.6 + PI * 0.5);

  const shortalt = sin(pace * 3.2 + PI);
  const shortalt2 = sin(pace * 3.2);
  const phase = pace * 1.6 + PI * 0.5;
  const short = sqrt(5 / (1.5 + 3.5 * sin(phase) ** 2)) * sin(phase);

  const side = (v.x * -0.098 * o.y + v.y * 0.098 * o.x) * -1;
  const sideabs = abs(side);
  const straight = 1 - sideabs;
  const tilt = turning(m, 0.2) * 1.3;
  const glance = floor(m.time + m.stateTime / 18);
  const lookX = sin(glance * 7331) * 0.2;
  const lookY = sin(glance * 1337) * 0.1;

  next.head.p.set(0, HEAD[0], HEAD[1] + short * 0.1);
  orient(
    next.head,
    rz(tilt * -2.5 + lookX * 0.2 + short * -0.3 * speednorm),
    rx(lookY + 0.18 * speednorm + shortalt2 * -0.05),
  );
  next.head.s.setScalar(HEAD_SCALE);
  next.chest.p.set(0, CHEST[0], CHEST[1] + speednorm + shortalt * 1.1);
  orient(
    next.chest,
    rx(impact * 0.07),
    rz(short * 0.4 * speednorm + tilt * -0.6),
    ry(tilt * 2 + short * 0.2 * speednorm),
    rx(shortalt2 * 0.03 + speednorm * -LEAN + abs(tilt)),
  );
  next.belt.p.set(0, 0.25 + BELT[0], 0.25 + BELT[1]);
  orient(next.belt, rx(0.04 * speednorm), rz(short * -0.2 + tilt * -1.1), ry(tilt * 0.5));
  next.shorts.p.set(0, 0.65 + SHORTS[0], 0.65 * speednorm + SHORTS[1]);
  orient(
    next.shorts,
    rx(0.08 * speednorm),
    rz(short * -0.9 * speednorm + tilt * -1.5),
    ry(tilt * 0.7 + short * 0.08),
  );

  const fast = speednorm ** 2;
  next.handL.p.set(
    -HAND[0] * 1.2 - foothorir * 1.3 * speednorm + (foothoril ** 2 - 0.5) * speednorm * 4,
    HAND[1] * 1.3 + foothorir * -7 * fast * straight,
    HAND[2] - foothorir * 2.75 * speednorm + abs(foothoril) ** 3 * fast * 8,
  );
  orient(
    next.handL,
    rx(0.6 * speednorm + (footrotr * -1.5 + 0.5) * fast * straight),
    ry(footrotr * 0.4 * speednorm + PI * 0.07),
  );
  next.handR.p.set(
    HAND[0] * 1.2 + foothoril * 1.3 * speednorm - (foothorir ** 2 - 0.5) * speednorm * 4,
    HAND[1] * 1.3 + foothoril * -7 * fast * straight,
    HAND[2] - foothoril * 2.75 * speednorm + abs(foothorir) ** 3 * fast * 8,
  );
  orient(
    next.handR,
    rx(0.6 * speednorm + (footrotl * -1.5 + 0.5) * fast * straight),
    ry(footrotl * -0.4 * speednorm - PI * 0.07),
  );

  const forward = (o.x * v.x + o.y * v.y) / (speed + 0.01);
  next.footL.p.set(
    -FOOT[0] + footstrafel * sideabs * 7 + tilt * -5,
    FOOT[1] + straight * (-1.5 * speednorm + foothoril * -10 * speednorm),
    FOOT[2] + straight * (1.25 + max(footvertl * -5, -1)) * speednorm + side * max(footvertsl * 1.5, -1),
  );
  orient(
    next.footL,
    rx(straight * (foothoril + 0.3 * straight) * -2 * speednorm + sideabs * -0.5),
    ry(side * (foothoril * 0.3) + footstrafer * side * 0.5),
    rz(side * 1.3 * forward - tilt * 2),
  );
  next.footR.p.set(
    FOOT[0] + footstrafer * sideabs * 7 + tilt * -5,
    FOOT[1] + straight * (-1.5 * speednorm + foothorir * -10 * speednorm),
    FOOT[2] + straight * (1.25 + max(footvertr * -5, -1)) * speednorm + side * max(footvertsr * -1.5, -1),
  );
  orient(
    next.footR,
    rx(straight * (foothorir + 0.3 * straight) * -2 * speednorm + sideabs * -0.5),
    ry(side * (foothorir * 0.3) - footstrafer * side * 0.5),
    rz(side * 1.3 * forward - tilt * 2),
  );
}

export function jump(next: Skeleton, m: Motion) {
  const slow = sin(m.stateTime * 7);
  const lead = m.jumpSide;
  const falling = min(1, max(-1, m.velocity.z * 0.1));
  const speednorm = min(1, Math.hypot(m.velocity.x, m.velocity.y) / 10);
  const tilt = turning(m, 0.2) * 1.3;

  next.head.s.setScalar(HEAD_SCALE);
  next.head.p.set(0, HEAD[0], -1 + HEAD[1]);
  orient(next.head, rx(0.25 + slow * 0.04), rz(tilt * -2.5));
  next.chest.p.set(0, CHEST[0], CHEST[1] + 1);
  orient(next.chest, rx(speednorm * -0.3), rz(tilt * -2));
  next.belt.p.set(0, BELT[0] + speednorm * 1.2, BELT[1] + speednorm);
  orient(next.belt, rx(speednorm * 0.3), rz(tilt * 2));
  next.shorts.p.set(0, SHORTS[0] + speednorm * 1.2, SHORTS[1] + speednorm);
  orient(next.shorts, rx(speednorm * 0.5), rz(tilt * 3));

  for (const [hand, side] of [[next.handL, -1], [next.handR, 1]] as const) {
    // O braço da frente é o oposto da perna da frente.
    if (side === -lead) {
      hand.p.set(side * HAND[0], HAND[1] + 5, 2 + HAND[2] + slow * 1.5);
      orient(hand, rx(1.9 + slow * 0.4), ry(side * -0.2));
    } else {
      hand.p.set(side * HAND[0], HAND[1] - 3, HAND[2] + slow * 1.5);
      orient(hand, rx(-0.5 + slow * -0.4), ry(side * -0.2));
    }
  }
  for (const [foot, side] of [[next.footL, -1], [next.footR, 1]] as const) {
    foot.p.set(side * FOOT[0], FOOT[1] + side * 5 * lead, 2 + FOOT[2] + slow * 1.5 + falling * -2);
    orient(foot, rx(side * (0.8 + slow * 0.2) * lead));
  }
}

export function swim(next: Skeleton, m: Motion) {
  const { velocity: v, averageVelocity: avg } = m;
  const avgspeed = Math.hypot(avg.x, avg.y);
  const avgtotal = avg.length();
  const lab = 0.4 / SCALER;
  // O ritmo cresce com a velocidade.
  const t = m.stride * 0.35 + m.stateTime;

  const short = sin(t * lab * 6 + PI * 0.9);
  const foot = sin(t * lab * 4 + PI * -0.1);
  const foot2 = sin(t * lab * 4 + PI * -1.6);
  const kick = t * 6 * lab;
  const footrotl = swing(kick + PI * 1.4, 0.2, 0.8);
  const footrotr = swing(kick + PI * 0.4, 0.2, 0.8);
  const foothoril = sin(kick + PI * 1.4);
  const foothorir = sin(kick + PI * 0.4);
  const tilt = turning(m, 0.8) * 1.3;
  const abstilt = abs(tilt);
  const squash = abstilt > 0.2 ? 0.35 : 1;

  const pull = avg.z > 0 && avgspeed < 0.5 ? min(avgtotal, 0.5) : avgtotal;
  // Parado fica de pé na água; nadando, deita para a frente.
  const lean =
    min(PI / 2 / max(pull, 0.001) + avg.z * 0.12, PI / 2) - PI / 2 + avgspeed * avg.z * -0.003;

  next.head.p.set(0, HEAD[0] + foot * 0.8, HEAD[1] + short * 0.2 - foot * 0.2);
  orient(next.head, rz(short * -0.2 - tilt * 2), rx(0.25 + v.z * 0.03 - foot * 0.2));
  next.head.s.setScalar(HEAD_SCALE);
  next.chest.p.set(0, CHEST[0], -10 + CHEST[1] + short * 0.3);
  orient(next.chest, rx(foot * 0.25), rz(short * 0.1));
  next.belt.p.set(0, BELT[0], BELT[1]);
  orient(next.belt, rx(abs(v.z) * -0.005 + abstilt), rz(short * -0.2));
  next.shorts.p.set(0, SHORTS[0], SHORTS[1]);
  orient(next.shorts, rx(abs(v.z) * -0.005 + abstilt), rz(footrotr * 0.3));

  for (const [hand, side] of [[next.handL, -1], [next.handR, 1]] as const) {
    hand.p.set(
      side * (0.5 + HAND[0] - min(foot2, 0) * 4 - foot * 1.5),
      1.5 + HAND[1] + foot * 2 * squash + foot * 2,
      5 + HAND[2] + foot * 4 * squash,
    );
    orient(
      hand,
      rx(-4 * squash),
      ry(side * (foot2 * 0.55 + foot * 1.5 - 1.3)),
      rz(side * (foot2 * -1.25 + 1.6)),
    );
    hand.s.setScalar(1.04);
  }
  next.footL.p.set(-FOOT[0], FOOT[1] + foothoril * 3.5 * squash, -10 + FOOT[2] + footrotl * squash);
  orient(next.footL, rx(-0.8 * squash + footrotl * 0.6 * squash));
  next.footR.p.set(FOOT[0], FOOT[1] + foothorir * 3.5 * squash, -10 + FOOT[2] + footrotr * squash);
  orient(next.footR, rx(-0.8 * squash + footrotr * 0.6 * squash));

  next.torso.p.set(0, 0, 11 - avgspeed * 0.55);
  orient(next.torso, rx(lean), ry(tilt * 2), rz(tilt * 3));
}

/** Espada nas costas: cabo atrás do ombro esquerdo, lâmina na diagonal. */
const SHEATH = { x: -8, z: 8, q: ry(2.2).multiply(rz(PI / 2)) };
const SHEATH_BLADE = Z.clone().applyQuaternion(SHEATH.q);
/** Quanto a espada fica fora da bainha antes de deslizar para dentro. */
const SHEATH_TRAVEL = 10;

/** Espada guardada. `back` é a profundidade das costas, contando capa e afins. */
export function sheathe(next: Skeleton, back: number) {
  next.main.p.set(SHEATH.x, back - 1.2, SHEATH.z);
  next.main.q.copy(SHEATH.q);
}

const smoothstep = (from: number, to: number, v: number) => {
  const t = min(1, max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * Guarda a espada, por cima de `stand`, `run` ou `jump`: a mão a leva por cima do
 * ombro, desliza para as costas e volta. De 1 para 0, saca.
 */
export function putAway(next: Skeleton, progress: number, back: number) {
  const lift = smoothstep(0, 0.45, progress);
  const slide = smoothstep(0.45, 0.8, progress);
  const release = smoothstep(0.8, 1, progress);
  const { main, handL } = next;

  sheathe(next, back);
  main.p.addScaledVector(SHEATH_BLADE, (slide - 1) * SHEATH_TRAVEL);
  const guard = new Vector3(SC[0] - HAND[0] * 0.2, SC[1], SC[2]);
  main.p.lerpVectors(guard, main.p.clone(), lift);
  // Passa por cima do ombro, e não por dentro do corpo.
  main.p.x -= sin(lift * PI) * 3;
  main.p.z += sin(lift * PI) * 5;
  main.q.slerpQuaternions(rx(SC[3]), SHEATH.q, lift);

  const grip = main.p.clone().add(new Vector3(SHL[0], SHL[1], SHL[2]));
  handL.p.lerpVectors(grip, handL.p.clone(), release);
  handL.q.slerpQuaternions(rx(SHL[3] + lift * 1.2), handL.q.clone(), release);
}

/** Espada empunhada, por cima de `stand`, `run` ou `jump`. */
export function wield(next: Skeleton, m: Motion) {
  const { velocity: v, orientation: o } = m;
  const t = m.stateTime;
  const speed = Math.hypot(v.x, v.y);
  const speednorm = speed / 9.5;
  const slowalt = cos(t * 9 + PI);
  const uSlow = sin(t * 4.5 + PI);
  const uSlowalt = cos(t * 5 + PI);
  const slow = sin(t * 7 + PI);
  const direction = v.y * -0.098 * o.y + v.x * -0.098 * o.x;

  if (speed <= 0.2 || v.z !== 0) {
    const tilt = turning(m, 0.2) * 5;
    const air = v.z === 0 ? 0 : 1;
    const glance = floor(m.time + t / 3);
    const beltstatic = sin(t * 8 + PI / 2);
    const steps = sin(t * 8);

    next.head.p.set(0, HEAD[0], HEAD[1] + uSlow * 0.1);
    orient(next.head, rz(sin(glance * 7331) * 0.2 + tilt * -0.75), rx(abs(sin(glance * 1337) * 0.1)));
    next.chest.p.set(slowalt * 0.2, CHEST[0], CHEST[1] + uSlow * 0.35);
    orient(next.chest, ry(uSlowalt * 0.04), rz(0.15 + tilt * -0.4));
    next.belt.p.set(0, BELT[0], BELT[1]);
    orient(next.belt, rz(0.15 + beltstatic * tilt * 0.1));
    next.shorts.p.set(0, SHORTS[0], SHORTS[1]);
    orient(next.shorts, rz(0.3 + beltstatic * tilt * 0.2));
    orient(next.torso, rz(tilt * 0.4));

    const drag = abs(tilt) * 0.3 * speednorm;
    next.footL.p.set(-FOOT[0], -2 + FOOT[1] + air * -4, FOOT[2] + max(tilt * steps, 0));
    orient(next.footL, rx(air * -0.7 + uSlowalt * 0.035 + tilt * steps * 0.1 - drag), rz(-tilt * 0.3));
    next.footR.p.set(FOOT[0], 2 + FOOT[1] + air * 4, FOOT[2] + max(tilt * -steps, 0));
    orient(next.footR, rx(air * 0.7 + uSlow * 0.035 + tilt * -steps * 0.1 - drag), rz(-tilt * 0.3));
  }

  next.controlL.p.copy(next.handL.p).multiplyScalar(0.2);
  next.controlL.p.x += SC[0];
  next.controlL.p.y += SC[1] - slow * 2 * speednorm;
  next.controlL.p.z += SC[2] + direction * -5 - slow * 2 * speednorm;
  next.controlR.p.copy(next.controlL.p);
  orient(next.controlL, rx(SC[3] + uSlow * 0.05), rz(uSlowalt * 0.04));
  orient(next.controlR, rx(SC[3] + uSlow * 0.15), rz(uSlowalt * 0.08));
  next.handL.p.set(SHL[0] - 0.5, SHL[1], SHL[2]);
  orient(next.handL, rx(SHL[3]), ry(SHL[4]));
  next.handR.p.set(0, 0, 0);
  orient(next.handR, next.handL.q, ry(PI * 0.3));
}

export type AttackStage = 'buildup' | 'action' | 'recover';

/** Rotação que aponta a lâmina para uma direção do tronco. */
const point = (x: number, y: number, z: number) =>
  new Quaternion().setFromUnitVectors(Z, new Vector3(x, y, z).normalize());

/** Um golpe: posição das mãos, lâmina e tronco ao armar, no meio e no fim do corte. */
interface Swing {
  grip: [Vector3, Vector3, Vector3];
  blade: [Quaternion, Quaternion, Quaternion];
  chest: [Quaternion, Quaternion];
}

/** Corte de volta, da direita para a esquerda. */
const BACKHAND: Swing = {
  grip: [new Vector3(8, 4, 3), new Vector3(1, 10, 1), new Vector3(-8, 5, -1)],
  blade: [point(0.9, -0.3, 0.6), point(0.1, 1, 0.1), point(-0.95, 0.2, -0.15)],
  chest: [rz(-0.8), rz(0.8)],
};
/** Golpe de cima para baixo, ao lado do corpo para ser visto de costas. */
const OVERHEAD: Swing = {
  grip: [new Vector3(-4, 3, 20), new Vector3(-6, 11, 13), new Vector3(-7, 9, -1)],
  blade: [point(0, -0.8, 0.7), point(0, 0.8, 0.8), point(0, 0.9, -0.6)],
  chest: [rx(0.25), rx(-0.35)],
};

/** Os três golpes da espada: corte de ida (do Veloren), corte de volta e de cima. */
export function strike(next: Skeleton, kind: number, stage: AttackStage, progress: number) {
  const pullback = stage === 'recover' ? 1 - progress ** 4 : 1;
  const build = stage === 'buildup' ? progress : 1;
  const hit = stage === 'recover' ? 1 : stage === 'action' ? progress : 0;
  next.handL.p.set(SHL[0], SHL[1], SHL[2]);
  orient(next.handL, rx(SHL[3]), ry(SHL[4]));
  if (kind === 0) slash(next, build, hit, pullback);
  else swordSwing(next, kind === 1 ? BACKHAND : OVERHEAD, build, hit, pullback);
}

/** Primeiro golpe do `basic_double_slash`, da esquerda para a direita. */
function slash(next: Skeleton, build: number, hit: number, pullback: number) {
  const move1 = build ** 0.25 * pullback;
  const move2 = hit ** 2 * pullback;
  const move2alt = hit ** 0.25 * pullback;

  next.chest.p.y += move1 * -0.5 + move2;
  orient(next.chest, ry(move1 * 0.1 + move2alt * -0.15), rz(move1 * 1.2 + move2alt * -2));
  orient(
    next.head,
    rx(move1 * 0.2 + move2alt * -0.24),
    ry(move1 * 0.1 + move2alt * -0.12),
    rz(move1 * -0.3 + move2alt * 0.72),
  );
  orient(next.belt, rz(move1 * -0.8 + move2alt));
  orient(next.shorts, rz(-move1 + move2alt * 1.6));
  next.handR.p.set(-SC[0] + 6 + move1 * -12, -4 + move1 * 3, -2);
  orient(next.handR, rx(0.9 + move1 * 0.5));
  next.control.p.set(SC[0] + move1 * -3 + move2 * 20, SC[1], SC[2] + move1 * 10 + move2alt * -10);
  orient(next.control, rx(SC[3] + move2alt * -1.2), ry(move1 * -1.2 + move2 * 2.3), rz(move2alt * -1.5));
}

function swordSwing(next: Skeleton, swing: Swing, build: number, hit: number, pullback: number) {
  const { grip, blade, chest } = swing;
  const { control } = next;
  const guard = { p: new Vector3(SC[0], SC[1], SC[2]), q: rx(SC[3]) };
  const armed = sqrt(build);
  // O corte passa pelo ponto do meio, para a lâmina dar a volta pela frente.
  const half = hit < 0.5 ? 0 : 1;
  const t = hit * 2 - half;
  control.p.lerpVectors(grip[half], grip[half + 1], t);
  control.q.slerpQuaternions(blade[half], blade[half + 1], t);
  // Entra e sai do golpe pela posição de guarda.
  const weight = armed * pullback;
  control.p.lerpVectors(guard.p, control.p.clone(), weight);
  control.q.slerpQuaternions(guard.q, control.q.clone(), weight);

  const still = new Quaternion();
  const body = chest[0].clone().slerp(chest[1], hit);
  next.chest.q.copy(still.clone().slerp(body, weight));
  // A cabeça e as pernas compensam o giro do tronco e seguem de frente.
  const counter = body.clone().invert();
  next.head.q.copy(still.clone().slerp(counter, weight * 0.7));
  next.belt.q.copy(still.clone().slerp(counter, weight * 0.4));
  next.shorts.q.copy(still.clone().slerp(counter, weight * 0.7));
  next.handR.p.set(0, -1, -2);
  orient(next.handR, rx(1.4));
}
