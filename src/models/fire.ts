import * as THREE from 'three';

// Flames: crossed quads drawn with a shader that shapes a flickering tongue
// from scrolling noise, white-yellow at the root fading through orange to dark
// red tips, blended additively so they glow by day and by night. Every flame
// shares one material and one clock: call `tickFire(dt)` once a frame (the
// owning module's update does it).

const uniforms = { uTime: { value: 0 } };
let material: THREE.ShaderMaterial | null = null;

function fireMaterial() {
  if (material) return material;
  material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    vertexShader: /* glsl */`
      attribute float seed;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = seed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      float fbm(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03) + 0.125 * noise(p * 4.01); }
      void main() {
        float t = uTime * 1.6 + vSeed * 17.0;
        vec2 uv = vUv;
        float y = uv.y;
        // sway grows toward the tip
        float x = uv.x - 0.5 + (fbm(vec2(y * 2.0 - t * 0.6, vSeed * 9.0)) - 0.5) * 0.35 * y;
        float n = fbm(vec2(x * 3.5, y * 2.6 - t * 1.8));
        // a teardrop that narrows upward, eaten away at the top by the noise
        float width = 0.42 * (1.0 - y) * (0.55 + 0.45 * smoothstep(0.0, 0.18, y));
        float body = smoothstep(width, width * 0.35, abs(x));
        float heat = body * smoothstep(1.0, 0.25, y + (n - 0.5) * 0.9) * smoothstep(0.0, 0.06, y);
        if (heat < 0.02) discard;
        vec3 col = mix(vec3(0.55, 0.05, 0.0), vec3(1.0, 0.42, 0.06), smoothstep(0.1, 0.5, heat));
        col = mix(col, vec3(1.0, 0.86, 0.45), smoothstep(0.55, 0.95, heat));
        gl_FragColor = vec4(col * heat * 1.6, heat);
      }`,
  });
  return material;
}

export function tickFire(dt: number) {
  uniforms.uTime.value += dt;
}

/**
 * Flames as one mesh: each [x, y, z, w, h] is a flame standing at (x, y, z),
 * w wide and h tall, made of three crossed quads.
 */
export function flameMesh(flames: [number, number, number, number, number][]) {
  const pos: number[] = [], uv: number[] = [], seed: number[] = [], idx: number[] = [];
  let s = 0.37;
  for (const [x, y, z, w, h] of flames) {
    s = (s * 9301 + 0.49297) % 1;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + s * 2;
      const dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2;
      const b = pos.length / 3;
      pos.push(x - dx, y, z - dz, x + dx, y, z + dz, x + dx, y + h, z + dz, x - dx, y + h, z - dz);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      seed.push(s, s, s, s);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, fireMaterial());
  m.userData.dynamic = true;
  m.userData.noPick = true;
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}
