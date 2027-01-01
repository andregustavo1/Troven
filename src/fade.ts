/** Quanto resta de um som a `far` pixels da beira da tela. A pancada que fere (`carries`) se ouve da sala inteira; o resto some logo. */
export const fade = (far: number, carries: boolean) => (carries ? 1 / (1 + far / 320) : Math.max(0, 1 - far / 230) ** 1.5);
