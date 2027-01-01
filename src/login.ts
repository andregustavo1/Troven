import type { Cloud } from './cloud';

/** A tela de entrar na conta: dois campos e um botão, sem palavras. É página comum, para o iPhone oferecer a senha guardada. */
const svg = (d: string, size = 20) => `<svg viewBox="0 0 10 10" width="${size}" height="${size}" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${d.split(' ').map((r) => { const [x, y, w, h] = [...r].map(Number); return `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`; }).join('')}</svg>`;
const MAIL = svg('0191 0116 9116 0791 2211 7211 3311 6311 4421');
const LOCK = svg('3041 2114 7114 1586 1581 1585');
const GO = svg('0461 5214 6323 8411 5631 5711');
const WAIT = svg('1421 4421 7421');

export function openLogin(cloud: Cloud, entered: () => void) {
  if (document.querySelector('.entrar')) return;
  const box = document.createElement('div');
  box.className = 'entrar';
  box.innerHTML = `<form novalidate><label>${MAIL}<input type="email" name="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="E-mail"></label><label>${LOCK}<input type="password" name="password" autocomplete="current-password" aria-label="Senha"></label><button aria-label="Entrar">${GO}</button><output aria-live="polite"></output></form>`;
  const form = box.querySelector('form')!;
  const [email, password] = [...form.querySelectorAll('input')] as [HTMLInputElement, HTMLInputElement];
  const button = form.querySelector('button')!;
  const say = form.querySelector('output')!;
  const close = () => { (document.activeElement as HTMLElement | null)?.blur(); box.remove(); };
  // O jogo prende os toques e as teclas da página inteira; aqui dentro, não.
  for (const type of ['touchstart', 'touchmove', 'contextmenu', 'dblclick', 'keydown', 'keyup', 'pointerdown']) box.addEventListener(type, (e) => { e.stopPropagation(); if ((e as KeyboardEvent).key === 'Escape') close(); });
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  let busy = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    form.classList.remove('nao');
    say.innerHTML = '';
    const mail = email.value.trim();
    if (!mail.includes('@') || password.value.length < 6) { refuse(); return; }
    busy = true;
    button.innerHTML = WAIT;
    const got = await cloud.enter(mail, password.value);
    busy = false;
    button.innerHTML = GO;
    if (got === 'ok') { close(); entered(); return; }
    // Falta confirmar pelo e-mail: o envelope fica aceso até ele voltar e tocar de novo.
    if (got === 'mail') { say.innerHTML = MAIL; say.setAttribute('aria-label', 'Confirme pelo e-mail e toque de novo'); return; }
    refuse();
    if (got === 'net') say.innerHTML = WAIT;
  });
  const refuse = () => { void form.offsetWidth; form.classList.add('nao'); };
  document.body.append(box);
  email.focus();
}
