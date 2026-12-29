import * as THREE from "three";

// The only light once you are behind the stalls. Every material multiplies itself by this cone,
// so whatever the beam misses stays black. Angles are in view space.
export const TORCH = {
  dir: { value: new THREE.Vector3(0, 0, -1) },
  cone: { value: new THREE.Vector2(0.9, 0.98) }, // cos outer, cos inner
  gain: { value: 1 },
  amb: { value: 0.005 },
  dark: { value: 0 }, // 0 = street lights on, 1 = torch only
};

export function lit(mat) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tDir: TORCH.dir, tCone: TORCH.cone, tGain: TORCH.gain, tAmb: TORCH.amb, tDark: TORCH.dark });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTorch;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvTorch = mvPosition.xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTorch; uniform vec3 tDir; uniform vec2 tCone; uniform float tGain, tAmb, tDark;")
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
      { float dist = length(vTorch), c = dot(vTorch / dist, tDir);
        float beam = smoothstep(tCone.x, tCone.y, c) * .8 + smoothstep(tCone.y, 1., c) * .45;
        beam *= tGain / (1. + dist * dist * .035);
        gl_FragColor.rgb *= mix(vec3(1.), tAmb + beam * vec3(1., .95, .84), tDark); }`);
  };
  return mat;
}
