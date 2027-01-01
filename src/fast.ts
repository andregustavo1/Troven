/** Distância em linha reta. O `Math.hypot` do navegador cuida de números absurdos e por isso é várias vezes mais lento. */
export const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y);
