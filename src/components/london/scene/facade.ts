import * as THREE from "three";

export interface FacadeUniforms {
  uNight: { value: number };
  uWet: { value: number };
  uSnow: { value: number };
  uLights: { value: number };
  uDetail: { value: THREE.Texture | null };
}

/**
 * One material for every mapped building. Walls get window bays drawn from their own measurements (metres along the
 * wall and above its foot), fading to an even tone with distance so nothing shimmers; windows light up at night and
 * stone landmarks are floodlit. Roofs darken when wet and whiten under snow.
 */
export function facadeMaterial(detail: THREE.Texture | null): { material: THREE.MeshStandardMaterial; uniforms: FacadeUniforms } {
  const uniforms: FacadeUniforms = {
    uNight: { value: 0 },
    uWet: { value: 0 },
    uSnow: { value: 0 },
    uLights: { value: 1 },
    uDetail: { value: detail },
  };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aUvw;\nvarying vec3 vUvw;\nvarying float vSeed;\nvarying float vUp;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvUvw = aUvw;\nvSeed = color.a;\nvUp = normal.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
varying vec3 vUvw; varying float vSeed; varying float vUp;
uniform float uNight, uWet, uSnow, uLights; uniform sampler2D uDetail;
float fHash(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float gWin = 0.0; float gLit = 0.0; float gFlood = 0.0;`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
{
  float kind = vUvw.z;
  if (kind < 2.5) {
    vec2 bay = kind > 1.5 ? vec2(1.7, 3.7) : (kind > 0.5 ? vec2(2.3, 4.6) : vec2(2.9, 3.3));
    vec2 cell = vec2(vUvw.x, vUvw.y) / bay;
    vec2 id = floor(cell), f = fract(cell);
    vec2 lo = kind > 1.5 ? vec2(0.05, 0.07) : (kind > 0.5 ? vec2(0.32, 0.14) : vec2(0.24, 0.26));
    vec2 hi = kind > 1.5 ? vec2(0.95, 0.93) : (kind > 0.5 ? vec2(0.68, 0.9) : vec2(0.76, 0.84));
    vec2 fw = fwidth(cell);
    vec2 aa = fw * 0.75 + 0.002;
    float w = smoothstep(lo.x - aa.x, lo.x + aa.x, f.x) * smoothstep(hi.x + aa.x, hi.x - aa.x, f.x)
            * smoothstep(lo.y - aa.y, lo.y + aa.y, f.y) * smoothstep(hi.y + aa.y, hi.y - aa.y, f.y);
    float cover = (hi.x - lo.x) * (hi.y - lo.y);
    float sharp = clamp(1.0 - max(fw.x, fw.y) * 1.6, 0.0, 1.0);
    float rnd = fHash(id + vSeed * 91.0);
    float share = kind > 1.5 ? 0.34 : (kind > 0.5 ? 0.1 : 0.2);
    float on = step(1.0 - share, rnd);
    gWin = mix(cover, w, sharp);
    gLit = mix(cover * share, w * on, sharp) * (0.55 + 0.45 * fHash(id.yx + 3.1));
    vec3 tex = texture2D(uDetail, vec2(vUvw.x, vUvw.y) * (kind > 0.5 && kind < 1.5 ? 0.16 : 0.24)).rgb;
    float d = dot(tex, vec3(0.333));
    diffuseColor.rgb *= kind > 1.5 ? 1.0 : mix(1.0, 0.55 + d * 1.1, 0.75);
    // string courses and a darker ground storey
    float course = smoothstep(0.06, 0.0, abs(f.y - 0.04)) * sharp;
    diffuseColor.rgb *= 1.0 - course * (kind > 1.5 ? 0.5 : 0.22);
    if (kind < 0.5 && vUvw.y < 3.4) diffuseColor.rgb *= 0.72;
    if (kind > 0.5 && kind < 1.5) {
      float rib = smoothstep(0.1, 0.0, min(f.x, 1.0 - f.x)) * sharp;
      diffuseColor.rgb *= 1.0 + rib * 0.16;
      gFlood = 1.0;
    }
    vec3 glass = kind > 1.5 ? vec3(0.06, 0.09, 0.12) : vec3(0.05, 0.06, 0.075);
    diffuseColor.rgb = mix(diffuseColor.rgb, glass, gWin * 0.88);
  } else {
    float up = clamp(vUp, 0.0, 1.0);
    diffuseColor.rgb *= 0.9 + 0.2 * fHash(floor(vUvw.xy * 0.6));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.6, uWet * 0.8);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.96), uSnow * up * 0.85);
  }
}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.06, gWin);
if (vUvw.z > 2.5) roughnessFactor = mix(roughnessFactor, 0.25, uWet);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        /* glsl */ `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.6, gWin * step(1.5, vUvw.z) * step(vUvw.z, 2.5));`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
{
  vec3 warm = mix(vec3(1.0, 0.72, 0.4), vec3(0.82, 0.9, 1.0), step(0.7, fHash(vec2(vSeed * 7.0, 1.3))));
  totalEmissiveRadiance += warm * gLit * uNight * uLights * 1.9;
  // floodlighting on stone landmarks, brightest near the ground
  float fall = 1.0 / (1.0 + vUvw.y * 0.035);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.45) * gFlood * (1.0 - gWin) * uNight * uLights * 0.9 * fall;
}`,
      );
  };
  return { material, uniforms };
}
