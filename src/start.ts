import { cloud, dawn } from './saved';

// O mundo que andou mais pode estar em outro aparelho: procura por ele antes de abrir o jogo, sem esperar demais.
dawn();
const asked = new URLSearchParams(location.search);
if (!asked.has('novo') && !asked.has('mundo')) await cloud.arrive().catch(() => {});
await import('./main');
