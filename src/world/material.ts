import * as THREE from 'three';

/**
 * Material do mundo. A vegetação (alfa 0 na cor do vértice) entre a câmera e o
 * jogador é recortada com um pontilhado, sem precisar de transparência real.
 */
export function createWorldMaterial() {
  const viewDistance = { value: 0 };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.viewDistance = viewDistance;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float viewDistance;')
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        if (vColor.a < 0.5 && vViewPosition.z < viewDistance - 0.6) {
          float keep = smoothstep(1.3, 2.3, length(vViewPosition.xy));
          float dither = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
          if (keep <= dither) discard;
        }`,
      );
  };
  return { material, viewDistance };
}
