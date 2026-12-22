import * as THREE from 'three';
import { BLOCKS, CHUTES, TOWER } from '../siteplan';
import { usFlagTexture } from './textures';

// Flags on the rooftops: the 45-star flag of 1906 on a gilded pole at the two
// highest points of each show building, streaming north in the sea breeze.
// Poles are found by probing each building's footprint from above, so they
// follow the buildings wherever the other modules put them.

const POLE = 16;
const FW = 9, FH = 5;

export interface Flags {
  group: THREE.Group;
  /** `wind`: 1 = the usual sea breeze. */
  update(dt: number, wind?: number): void;
}

export function buildFlags(root: THREE.Object3D, castShadows: boolean): Flags {
  const group = new THREE.Group();
  group.name = 'flags';
  root.updateMatrixWorld(true);
  // World boxes of every pickable mesh, so each probe only tests the few meshes right under it.
  const targets: { mesh: THREE.Mesh; box: THREE.Box3 }[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !m.userData.noPick) {
      targets.push({ mesh: m, box: new THREE.Box3().setFromObject(m) });
    }
  });
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const under: THREE.Mesh[] = [];
  const topAt = (x: number, z: number) => {
    ray.set(new THREE.Vector3(x, 700, z), down);
    under.length = 0;
    for (const t of targets) if (x >= t.box.min.x && x <= t.box.max.x && z >= t.box.min.z && z <= t.box.max.z) under.push(t.mesh);
    const hit = ray.intersectObjects(under, false)[0];
    return hit ? hit.point.y : 0;
  };

  const spots: THREE.Vector3[] = [];
  const add = (x0: number, z0: number, w: number, d: number, minH: number) => {
    const cand: THREE.Vector3[] = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const x = x0 + (i / 4 - 0.5) * w * 0.86, z = z0 + (j / 4 - 0.5) * d * 0.86;
      const y = topAt(x, z);
      if (y > minH) cand.push(new THREE.Vector3(x, y, z));
    }
    cand.sort((a, b) => b.y - a.y);
    const picked: THREE.Vector3[] = [];
    for (const c of cand) {
      if (picked.length >= 2) break;
      if (picked.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < Math.max(24, Math.min(w, d) * 0.5))) continue;
      if (picked.length && c.y < picked[0].y - 25) continue;
      picked.push(c);
    }
    spots.push(...picked);
  };
  for (const b of BLOCKS) {
    if (b.shape === 'pier' || b.shape === 'village') continue;
    add(b.x, b.z, b.w, b.d, (b.base ?? 0) + 12);
  }
  // Chutes station roof
  add(0, CHUTES.z1 + 28, 40, 12, CHUTES.top + 10);
  // Keep poles off the tower itself
  const free = spots.filter((p) => Math.hypot(p.x - TOWER.x, p.z - TOWER.z) > 40);

  const poleMat = new THREE.MeshStandardMaterial({ color: '#f1ece0', roughness: 0.6 });
  const ballMat = new THREE.MeshStandardMaterial({ color: '#d29a32', metalness: 0.9, roughness: 0.36 });
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, POLE, 6).translate(0, POLE / 2, 0), poleMat, free.length);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 8, 6), ballMat, free.length);

  const flagGeo = new THREE.PlaneGeometry(FW, FH, 12, 4).translate(FW / 2, 0, 0);
  const uniforms = { uTime: { value: 0 }, uWind: { value: 1 } };
  const flagMat = new THREE.MeshStandardMaterial({ map: usFlagTexture(), side: THREE.DoubleSide, roughness: 0.85 });
  flagMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWind = uniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime, uWind;')
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3( position );
        {
          float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.11;
          float u = position.x / ${FW.toFixed(1)};
          float w = sin( position.x * 0.9 - uTime * 7.0 + ph ) + 0.5 * sin( position.x * 1.7 - uTime * 11.0 + ph * 2.0 );
          transformed.z += w * 0.55 * u;
          // Lighter air lets the fly hang down; a stiff wind holds it out flat.
          float droop = clamp( 1.3 - uWind * 1.3, 0.0, 1.0 );
          transformed.y -= u * u * 0.6 + droop * droop * u * u * 7.0;
          transformed.x -= droop * droop * u * 5.0;
          transformed.x -= abs( w ) * 0.12 * u;
        }`);
  };
  flagMat.customProgramCacheKey = () => 'flag';
  const flags = new THREE.InstancedMesh(flagGeo, flagMat, free.length);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  free.forEach((p, i) => {
    poles.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.5, p.z));
    balls.setMatrixAt(i, m4.makeTranslation(p.x, p.y + POLE, p.z));
    // Breeze off the ocean: flags stream north (-z), give or take.
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2 + Math.sin(i * 2.3) * 0.25);
    flags.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, p.y + POLE - FH / 2 - 0.4, p.z), q, one));
  });
  for (const m of [poles, balls, flags]) {
    m.castShadow = castShadows;
    m.receiveShadow = true;
    m.userData.noPick = true;
    m.frustumCulled = false;
    group.add(m);
  }
  console.info(`[dreamland] ${free.length} flags`);
  return {
    group,
    update(dt, wind = 1) {
      uniforms.uTime.value += dt * (0.4 + 0.6 * wind);
      uniforms.uWind.value = wind;
    },
  };
}
