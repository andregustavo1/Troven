import { edgeOf } from '../src/relics';
/**
 * As tabelas de `docs/tabelas/` saem do código, para a documentação não mentir sobre número nenhum. Mudou o jogo, este
 * teste falha até se refazer com `DOCS=1 npm test -- docs`. Os textos em volta (`docs/*.md`) são escritos à mão.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMBAT } from '../src/combat';
import { DAMAGE } from '../src/damage';
import { worth } from '../src/items';
import { APEXES, DAZZLE, KINDS, SPECIES, has, isApex, type Kind, type Species } from '../src/life/species';
import { BAG, KING } from '../src/life/being';
import { HUNGER } from '../src/life/hunger';
import { DIZZY, STUN } from '../src/living';
import { MATERIALS } from '../src/materials';
import { NAMES, PLACES } from '../src/names';
import { PACE, WARN } from '../src/pace';
import { SWIM, TUNING } from '../src/player';
import { BURROWS, FALLS, ROOMS, SHELTERS, doorsOf, type RegionKey } from '../src/world/atlas';
import { FALLEN, FRUITS, OVER, ROTS } from '../src/world/fruits';
import { RELICS, RELICS_AT_FIRST, TREASURES, lodesOf } from '../src/world/lodes';
import { THRONES, limits, most, whole } from '../src/world/settlers';
import { CLIMES, DAY, DROUGHT, FLOOD, SEASONS, YEAR } from '../src/world/sky';

const REGIONS = [...new Set(ROOMS.map((r) => r.region))];
const n = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100)).replace('.', ',');
const table = (head: string[], rows: (string | number)[][]) =>
  [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map((c) => (typeof c === 'number' ? n(c) : c || '—')).join(' | ')} |`)].join('\n');
const page = (title: string, intro: string, ...parts: string[]) => `# ${title}\n\n> Gerado do código por \`tests/docs.test.ts\`. Não editar à mão: \`DOCS=1 npm test -- docs\`.\n\n${intro}\n\n${parts.join('\n\n')}\n`;
const pairs = (o: object) => Object.entries(o).map(([k, v]) => `${k} ${typeof v === 'number' ? n(v) : v}`).join(', ');

const APEX_KIND = { lair: 'da toca', hunter: 'caçador', roamer: 'errante', omen: 'de catástrofe' } as const;
const HOURS = { any: 'híbrido', day: 'dia', night: 'noite', dusk: 'crepúsculo' } as const;
const FOOD = { meat: 'carne', fish: 'peixe', bug: 'inseto', plant: 'planta', ore: 'minério', light: 'luz', fruit: 'fruta' } as const;
const REST = { ground: 'chão', fly: 'ar', swim: 'água', wall: 'parede' } as const;
const NEST = { floor: 'chão', high: 'alto', hollow: 'oco', roof: 'teto', water: 'água', deep: 'fundo' } as const;
const WAY = { egg: 'ovo', live: 'cria viva', bud: 'brota de um só' } as const;
/** Estes dizem o que o usuário pediu para nunca saber: só entram na página de segredos. */
const HIDDEN = new Set(['mount', 'rider', 'cannibal']);

const kinds = [...KINDS].sort((a, b) => +isApex(a) - +isApex(b) || NAMES[a].localeCompare(NAMES[b]));
const who = (k: Kind) => `**${NAMES[k]}** \`${k}\``;
const range = ([a, b]: readonly [number, number]) => (a === b ? n(a) : `${n(a)}–${n(b)}`);
const diet = (s: Species) => Object.entries(s.diet).map(([f, v]) => `${FOOD[f as keyof typeof FOOD]} ${n(v)}`).join(', ');
const homes = (s: Species) => Object.entries(s.homes).map(([r, v]) => `${PLACES[r as RegionKey]} ${v}`).join(', ');

function species() {
  const body = table(
    ['Espécie', 'Apex', 'Massa', 'Vida', 'Tamanho', 'Anda', 'Corre', 'Vê', 'Ouve', 'Meia largura × altura'],
    kinds.map((k) => { const s = SPECIES[k]; return [who(k), isApex(k) ? APEX_KIND[APEXES[k]] : '', s.mass, s.life, range(s.size), s.walk, s.run, s.sight, s.ears, `${n(s.half)} × ${n(s.tall)}`]; }),
  );
  const ways = table(
    ['Espécie', 'Hora', 'Bando', 'Come (peso)', 'Metabolismo', 'Casca', 'Feito de', 'Descansa', 'Regiões de origem (bandos)', 'Dons', 'Luz forte'],
    kinds.map((k) => { const s = SPECIES[k]; return [who(k), HOURS[s.hours], range(s.group), diet(s), s.thrift, s.shell || '', FOOD[s.made], REST[s.rest], homes(s), s.gifts.filter((g) => !HIDDEN.has(g)).join(', '), DAZZLE[k] ? { shy: 'foge', still: 'encolhe', drawn: 'vem ver' }[DAZZLE[k]!] : '']; }),
  );
  return page('Espécies', `São ${KINDS.length}: ${KINDS.filter((k) => !isApex(k)).length} comuns e ${KINDS.filter(isApex).length} apex. Distâncias e velocidades em pixels do jogo (e por segundo). O nome em \`código\` é o do programa. Os dons estão explicados em [criaturas.md](../criaturas.md).`, '## Corpo', body, '## Jeito de viver', ways);
}

function attacks() {
  const rows = kinds.flatMap((k) => SPECIES[k].attacks.map((a) => [who(k), a.kind + (a.shot ? ` (${a.shot})` : ''), `${n(a.near)}–${n(a.far)}`, a.hurt, a.act, a.rest, a.dash, a.r, a.push, a.odds, a.count ?? '', a.in?.join(', ') ?? '']));
  return page('Golpes', 'Alcance de corpo a corpo, dano (o jogador tem 4 de vida), duração do golpe e da recuperação em segundos de jogo, velocidade do bote ou do projétil, raio, empurrão e chance relativa. O aviso antes de cada golpe não está aqui: é sorteado a cada vez (ver [combate.md](../combate.md)).',
    table(['Espécie', 'Golpe', 'Alcance', 'Dano', 'Golpe (s)', 'Recupera (s)', 'Velocidade', 'Raio', 'Empurrão', 'Chance', 'Quantos', 'Só em'], rows));
}

function mind() {
  const temper = table(['Espécie', 'Coragem', 'Ferocidade', 'Curiosidade', 'Tolerância', 'Lealdade', 'Ganância', 'Chuva', 'Simpatias e birras de nascença'],
    kinds.map((k) => { const s = SPECIES[k]; const t = s.temper; return [who(k), t.brave, t.fierce, t.curious, t.tolerant, t.loyal, t.greedy, s.rain || '', Object.entries(s.likes).map(([o, v]) => `${NAMES[o as Kind]} ${n(v)}`).join(', ')]; }));
  const brood = table(['Espécie', 'Como', 'Ninhada', 'Espera (dias)', 'Crescer (dias)', 'Descanso (dias)', 'Ninho'],
    kinds.map((k) => { const b = SPECIES[k].brood; return b ? [who(k), WAY[b.way], range(b.clutch), b.wait, b.grow, b.rest, b.nest.map((x) => NEST[x]).join(', ')] : [who(k), 'não se multiplica', '', '', '', '', '']; }));
  const legs = table(['Espécie', 'Pula (altura)', 'Salto (distância)', 'Queda segura', 'Corpo (alto × largo)', 'Sabe', 'Na água', 'Voz', 'Deixa'],
    kinds.map((k) => { const s = SPECIES[k]; const l = s.legs; return [who(k), l.jump, l.leap, l.drop, `${l.tall} × ${l.wide}`, [l.walls && 'paredes', l.vines && 'cipós', l.fly && 'voar', l.lava && 'lava'].filter(Boolean).join(', '), { no: 'não entra', float: 'boia', dive: 'mergulha', only: 'só vive nela' }[l.swim], s.voice ? `${s.voice.name} ×${n(s.voice.rate)}` : 'muda', s.gives.join(', ')]; }));
  return page('Temperamento, reprodução e movimento', 'O temperamento é o ponto de partida; cada indivíduo nasce um pouco diferente e muda com o que vive. Os dias são do jogo. Em "corpo", a altura é em tijolos de 8 pixels, e a largura é quantos a mais de cada lado.', '## Temperamento', temper, '## Reprodução', brood, '## Movimento, voz e materiais', legs);
}

function population() {
  const rows = kinds.filter((k) => !isApex(k)).flatMap((k) => REGIONS.filter((r) => SPECIES[k].homes[r]).map((r) => { const [lo, hi] = limits(k, r); return [who(k), PLACES[r], `${lo}–${hi}`, most(k, r)]; }));
  const world = table(['Espécie', 'Limite no mundo'], kinds.filter((k) => !isApex(k)).map((k) => [who(k), whole(k)]));
  const thrones = table(['Apex', 'Jeito', 'Sala em que começa'], (Object.keys(THRONES) as (keyof typeof THRONES)[]).map((k) => [who(k), APEX_KIND[APEXES[k]], `\`${k ? THRONES[k] : ''}\``]));
  return page('População', 'Quantos há no começo de um mundo (sorteado entre o mínimo e o máximo), até onde os ninhos vingam na região e no mundo inteiro. O rei dos pinguins é apex e mora na vila.', '## Por região', table(['Espécie', 'Região', 'No começo', 'Teto da região'], rows), '## No mundo inteiro', world, '## Apex', thrones);
}

function materials() {
  const rows = MATERIALS.map((m) => {
    const d = m.density;
    const raw = worth({ type: 'raw', of: m.key });
    return [`**${m.name}** \`${m.key}\``, {cut:"Cortar",crush:"Esmagar",hook:"Fisgar"}[edgeOf(m.key)], d, COMBAT.stabCooldown * d, COMBAT.throwFull * d, 1 - (d - 1) * 0.16, raw, m.story];
  });
  const lodes = table(['Região', 'O que a terra dá (peso no sorteio)'], REGIONS.map((r) => [PLACES[r], lodesOf(r).map(([of, w, where]) => `${of} ${n(w)}${where === 'sea' ? ' (no fundo)' : where === 'hard' ? ' (difícil)' : ''}`).join(', ')]));
  return page('Materiais', 'O cabo define o ritmo e o peso, com até 8% de bônus nas pesadas. A ponta define o efeito. As lendárias dão o dobro do dano e exigem duas peças lendárias.',
    '## Os materiais', table(['Material', 'Ponta', 'Densidade', 'Entre espetos (s)', 'Carga cheia (s)', 'Movimento (×)', 'Valor de troca', 'História (no jogo)'], rows), '## Onde se acham', lodes);
}

function fruits() {
  return page('Frutas', `Madura, uma fruta passa do ponto depois de ${n(OVER)} dia, cai, e apodrece em ${n(ROTS)} dia; o pé caído leva ${n(FALLEN)} dias. Calorias na mesma conta da fome ([constantes.md](constantes.md)).`,
    table(['Fruta', 'Calorias', 'Amadurece (dias)', 'Por pé', 'Nasce de', 'Regiões (pés por tela)', 'Nota'],
      Object.entries(FRUITS).map(([k, f]) => [`\`${k}\``, f.food, f.days, range(f.bunch), f.stems.join(', '), Object.entries(f.homes).map(([r, v]) => `${PLACES[r as RegionKey]} ${n(v!)}`).join(', '), [f.dark && 'cresce no escuro', f.air && 'dá ar', f.glow && 'brilha'].filter(Boolean).join(', ')])));
}

function rooms() {
  const side = { left: 'esq.', right: 'dir.', up: 'cima', down: 'baixo' } as const;
  const sections = REGIONS.map((r) => `## ${PLACES[r]} \`${r}\`\n\n` + table(
    ['Sala', 'Posição (x, y)', 'Telas', 'Estilo', 'Marcos', 'Água / lava', 'Passagens', 'Tocas', 'Notas'],
    ROOMS.filter((m) => m.region === r).map((m) => [`\`${m.id}\``, `${m.x}, ${m.y}`, `${m.w} × ${m.h}`, m.style, m.has?.join(', ') ?? '', [m.water !== undefined && `água ${n(m.water)}`, m.lava !== undefined && `lava ${n(m.lava)}`].filter(Boolean).join(', '),
      doorsOf(m.id).map((d) => `${side[d.side]} \`${d.to}\`${d.fall ? ' (queda d’água)' : ''}`).join(', '),
      BURROWS.flatMap(([a, b]) => (a === m.id ? [b] : b === m.id ? [a] : [])).map((x) => `\`${x}\``).join(', '),
      [SHELTERS.includes(m.id) && 'esconderijo', m.quiet && 'calma', m.bare && 'vazia'].filter(Boolean).join(', ')])));
  return page('Salas', `${ROOMS.length} salas em ${REGIONS.length} regiões, numa grade só (uma tela = 48 × 24 tijolos de 8 pixels). Há ${FALLS.length} quedas d'água e ${BURROWS.length} tocas.`, ...sections);
}

function constants() {
  const block = (name: string, file: string, o: object) => `## ${name} \`${file}\`\n\n${table(['Nome', 'Valor'], Object.entries(o).map(([k, v]) => [`\`${k}\``, typeof v === 'number' ? v : typeof v === 'object' ? pairs(v as object) : String(v)]))}`;
  const climes = table(['Região', 'Calor', 'Amplitude', 'Umidade', 'Poeira', 'Fixo'], REGIONS.map((r) => { const c = CLIMES[r]; return [PLACES[r], c.heat, c.swing, c.damp, c.dust ?? '', c.over ? 'sim' : '']; }));
  return page('Constantes', 'Os números que valem para todos, direto do código. O que cada um faz está nos textos de `docs/`.',
    block('Andar do tempo e avisos', 'src/pace.ts, src/living.ts', { PACE, avisoMinimo: WARN.min, avisoMaximo: WARN.max, atordoamentoDoParry: STUN }),
    block('Movimento do pinguim', 'src/player.ts', TUNING), block('Natação', 'src/player.ts', SWIM), block('Lança', 'src/combat.ts', COMBAT), block('Dano', 'src/damage.ts', DAMAGE),
    block('Fome e cura', 'src/life/hunger.ts', HUNGER), block('Tontura', 'src/living.ts', DIZZY),
    block('Indivíduo', 'src/life/being.ts', { bolsa: BAG, rei: KING }),
    block('Calendário', 'src/world/sky.ts', { segundosPorDia: DAY, diasPorAno: YEAR, estacoes: SEASONS.join(', '), cheia: FLOOD, seca: DROUGHT }),
    `## Clima de cada região \`src/world/sky.ts\`\n\n${climes}`);
}

function secrets() {
  const pick = (g: 'mount' | 'rider' | 'cannibal') => KINDS.filter((k) => has(k, g)).map((k) => NAMES[k]).join(', ');
  const tame = [...KINDS].filter((k) => SPECIES[k].tame > 0).sort((a, b) => SPECIES[b].tame - SPECIES[a].tame);
  return page('Segredos em números', '**Quem quer descobrir o jogo jogando não deve ler esta página.**',
    `- **Montarias:** ${pick('mount')}\n- **Cavaleiros:** ${pick('rider')}\n- **Canibais:** ${pick('cannibal')}`,
    '## Quanto cada um aceita confiar em quem não é dos seus', table(['Espécie', 'Confiança'], tame.map((k) => [who(k), SPECIES[k].tame])),
    `## Lanças esquecidas\n\nHá ${RELICS_AT_FIRST} no começo de um mundo; as outras aparecem raramente.\n\n${table(['Sala', 'Cabo', 'Ponta'], RELICS.map(([r, s, t]) => [`\`${r}\``, s, t]))}`,
    '## Tesouros que só há num lugar', table(['Sala', 'O quê'], TREASURES.map(([r, i]) => [`\`${r}\``, 'of' in i ? String(i.of) : i.type])));
}

const PAGES = { especies: species, golpes: attacks, temperamento: mind, populacao: population, materiais: materials, frutas: fruits, salas: rooms, constantes: constants, segredos: secrets };

describe('a documentação acompanha o jogo', () => {
  it.each(Object.entries(PAGES))('docs/tabelas/%s.md está em dia', (name, make) => {
    const path = `docs/tabelas/${name}.md`;
    const now = make();
    if (process.env.DOCS) { mkdirSync('docs/tabelas', { recursive: true }); writeFileSync(path, now); return; }
    expect(readFileSync(path, 'utf8'), 'refazer com DOCS=1 npm test -- docs').toBe(now);
  });
});

/** `doc.md`: tudo num arquivo só, montado dos outros. Os segredos ficam no fim. */
const PARTS = [
  'docs/jogo', 'docs/pinguim', 'docs/combate', 'docs/lancas-e-itens', 'docs/criaturas', 'docs/comportamento', 'docs/ecologia', 'docs/mundo', 'docs/tempo-e-calamidades', 'docs/arte-e-som', 'docs/tecnico',
  ...['especies', 'golpes', 'temperamento', 'populacao', 'materiais', 'frutas', 'salas', 'constantes'].map((t) => `docs/tabelas/${t}`),
  'INIMIGOS', 'ECOSSISTEMA', 'docs/segredos', 'docs/tabelas/segredos',
];
function single() {
  const parts = PARTS.map((name) => {
    const text = readFileSync(`${name}.md`, 'utf8')
      .replace(/^> Gerado do código.*\n\n/m, '')
      // Aqui está tudo junto: um atalho para outro arquivo vira só o nome.
      .replace(/\[([^\]]+)\]\((?!https?:)[^)]+\)/g, '$1')
      .replace(/^(#{1,5}) /gm, '#$1 ')
      .trim();
    return { id: name.replace(/\W+/g, '-').toLowerCase(), title: /^## (.*)$/m.exec(text)![1]!, text };
  });
  const index = parts.map((p) => `- [${p.title}](#${p.id})`).join('\n');
  const body = parts.map((p) => `<a id="${p.id}"></a>\n\n${p.text}`).join('\n\n---\n\n');
  return `# Troven: documentação completa\n\n> Montado de \`docs/\`, \`ECOSSISTEMA.md\` e \`INIMIGOS.md\` por \`tests/docs.test.ts\`. Não editar à mão: \`DOCS=1 npm test -- docs\`.\n\n**Contém o jogo inteiro, segredos inclusive (no fim): ler é estragar a descoberta.**\n\n${index}\n\n---\n\n${body}\n`;
}

describe('o documento único', () => {
  it('doc.md está em dia', () => {
    const now = single();
    if (process.env.DOCS) { writeFileSync('doc.md', now); return; }
    expect(readFileSync('doc.md', 'utf8'), 'refazer com DOCS=1 npm test -- docs').toBe(now);
  });
});
