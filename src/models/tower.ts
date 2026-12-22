import * as THREE from 'three';
import { BuildCtx, box, extraFloors, labelSprite, mat, roundArchShape } from '../kit';
import { GOLD, STAFF_WHITE, TOWER } from '../siteplan';
import { Gather, latticeMaterial, leafGeometry, rockGeometry, rosetteGeometry, along } from './carving';
import { cartouche, roundArch } from './ornament';

// The Beacon Tower.
//
// Read from the Detroit Publishing photographs of 1905 ("In Dreamland",
// "Dreamland Park" from the top of the Chutes, "Dreamland at twilight"):
//
//  - A plain white square shaft about 50 ft on a side (the 1907 atlas), with a
//    great round-arched portal at the foot under a deep carved surround and a
//    crest of carved foliage.
//  - Up the middle of each face, a recessed panel holding three tall windows
//    filled with light diamond lattice, in tiers divided by little balconies:
//    one tier, then two, then a round-headed tier, capped by three roundels.
//  - Dark bronze spread eagles on the plain wall either side of the panel, three pairs.
//  - A deep frieze of carved garlands where the shaft ends, with round domed
//    bartizans corbelled out at the corners.
//  - Above, stepped stages: a balconied stage with a big window on each face
//    between paired columns, a segmental pediment and corner urns; an attic;
//    an octagonal cupola with arched openings under a bell-shaped roof; a
//    lantern, ball and eagle.
//
// Heights are fractions of the total, measured off the 1905 photographs, so
// the stages keep their proportions whatever height the site plan gives.

export function buildTower(ctx: BuildCtx) {
  const { root, bulbs, balusters, solid } = ctx;
  const { x, z } = TOWER;
  const H = TOWER.height;
  const W = TOWER.base;
  const at = (f: number) => f * H;

  const white = mat(STAFF_WHITE);
  const trim = mat('#e9e2d2');
  const carved = mat('#ece5d4');
  const gold = mat(GOLD, { metalness: 0.7, roughness: 0.35 });
  const dark = mat('#2c2b2a', { roughness: 0.9 });
  const bronze = mat('#4b3d2c', { metalness: 0.55, roughness: 0.45 });
  const lattice = latticeMaterial('#ddd6c6', 5, 5);
  const latticeArch = latticeMaterial('#ddd6c6', 5, 3);

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  root.add(group);
  /** A round drum or collar on the tower's axis, bottom at y0. */
  const cyl = (rTop: number, rBot: number, h: number, m: THREE.Material, y0: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24), m);
    c.position.y = y0 + h / 2;
    c.castShadow = true;
    return c;
  };

  /** Adds a mesh to all four faces: built for the face whose outward normal is +z. */
  const faces = (geo: THREE.BufferGeometry, m: THREE.Material) => {
    for (let k = 0; k < 4; k++) {
      const mesh = new THREE.Mesh(geo, m);
      mesh.rotation.y = (k * Math.PI) / 2;
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  };
  /** A bulb on all four faces, at face-local coordinates (u along the face, y up, n outward). */
  const fb = (u: number, y: number, n: number) => {
    bulbs.add(x + u, y, z + n);
    bulbs.add(x + n, y, z - u);
    bulbs.add(x - u, y, z - n);
    bulbs.add(x - n, y, z + u);
  };
  const fbLine = (u0: number, y0: number, u1: number, y1: number, n: number, sp = 1.6) => {
    const len = Math.hypot(u1 - u0, y1 - y0), c = Math.max(1, Math.round(len / sp));
    for (let i = 0; i <= c; i++) fb(u0 + ((u1 - u0) * i) / c, y0 + ((y1 - y0) * i) / c, n);
  };
  const fbPath = (pts: THREE.Vector2[], n: number, sp = 1.5) => along(pts, sp, (p) => fb(p.x, p.y, n));

  const hw = W / 2;
  // Per-face geometry, gathered by material
  const gW = new Gather(), gT = new Gather(), gC = new Gather(), gD = new Gather(), gG = new Gather();
  const gL = new Gather(true), gLA = new Gather(true);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  /** Box on the face: centre u, bottom y, front at n (outward), size w x h, depth d back from the front. */
  const fbox = (g: Gather, u: number, y: number, n: number, w: number, h: number, d: number) =>
    g.add(cube, [u, y + h / 2, n - d / 2], [0, 0, 0], [w, h, d]);

  // --- Shaft ----------------------------------------------------------------
  const shaftTop = at(0.585);
  const panelW = W * 0.43, p0 = at(0.186) + 2.2, p1 = shaftTop;
  const pz = hw - 1.5; // face of the recessed window panel
  // Portal opening. Measured on the 1905 glass negatives (LoC 4a17571, 4a12420):
  // 0.42 of the tower's width across, and 1.4 times as tall as it is wide.
  const F0 = 6; // floor of the terrace the tower stands on
  const pw = W * 0.42, ph = pw * 1.42, R = pw / 2, spring = F0 + ph - R;
  const archTop = F0 + ph;
  // The core is set back 1.5 ft, and starts above the open base; the wall either
  // side of the window panel stands proud to full width.
  group.add(box(W - 3, shaftTop - archTop - 1.5, W - 3, white, 0, archTop + 1.5, 0));
  for (const sd of [-1, 1]) fbox(gW, sd * (panelW / 2 + (hw - panelW / 2) / 2), p0, hw, hw - panelW / 2, shaftTop - p0, 1.6);

  // --- The open base ---------------------------------------------------------
  // The tower stands on arches: every photograph taken square on (4a17571,
  // 4a12418, 4a12420) looks clean through it. Behind each portal is a deep
  // vaulted passage; four pale piers stand inside, leaving a narrow gap on the
  // axis, and the oblique views (4a12419) show daylight past their outer sides.
  const wallN = hw - 8; // inner face of the 8 ft thick outer walls
  const coreA = 4, coreB = R; // the inner piers, |u| and |v| from coreA to coreB
  const plaster = mat('#efe8d8', { emissive: '#efe2c4', emissiveIntensity: 0.12, side: THREE.DoubleSide });
  {
    const wallG = new THREE.Shape([new THREE.Vector2(-hw + 0.04, F0), new THREE.Vector2(hw - 0.04, F0), new THREE.Vector2(hw - 0.04, p0), new THREE.Vector2(-hw + 0.04, p0)]);
    wallG.holes.push(new THREE.Path(roundArch(pw, ph, 0, F0, 24).reverse()));
    gW.add(new THREE.ExtrudeGeometry(wallG, { depth: 8, bevelEnabled: false }), [0, 0, wallN]);
    // the vault: two barrels crossing over the middle. Each face builds the web
    // from its wall in to the diagonal groins.
    const pos: number[] = [], N = 24;
    for (let i = 0; i < N; i++) {
      const A = Math.PI - (i / N) * Math.PI, B = Math.PI - ((i + 1) / N) * Math.PI;
      const ua = Math.cos(A) * R, ya = spring + Math.sin(A) * R, ub = Math.cos(B) * R, yb = spring + Math.sin(B) * R;
      const na = Math.abs(ua), nb = Math.abs(ub), n1 = wallN + 0.02;
      pos.push(ua, ya, na, ub, yb, n1, ua, ya, n1, ua, ya, na, ub, yb, nb, ub, yb, n1);
    }
    const web = new THREE.BufferGeometry();
    web.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    web.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    web.computeVertexNormals();
    faces(web, plaster);
    // flat ceilings over the four corners of the walk round the piers
    const cs = wallN - R, cc = R + cs / 2;
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      group.add(box(cs + 0.1, 1, cs + 0.1, plaster, su * cc, spring, sv * cc));
      const pc = (coreA + coreB) / 2, ps = coreB - coreA;
      group.add(box(ps, archTop - F0 + 0.5, ps, plaster, su * pc, F0, sv * pc));
      group.add(box(ps + 0.5, 1.6, ps + 0.5, trim, su * pc, F0, sv * pc));
      group.add(box(ps + 0.5, 0.8, ps + 0.5, trim, su * pc, spring - 0.8, sv * pc));
      solid(x + su * pc, z + sv * pc, ps, ps, 0, archTop + 2);
      // the outer corners, an L of thick wall
      solid(x + su * (R + hw) / 2, z + sv * (wallN + hw) / 2, hw - R, hw - wallN, 0, archTop + 2);
      solid(x + su * (wallN + hw) / 2, z + sv * (R + hw) / 2, hw - wallN, hw - R, 0, archTop + 2);
    }
    // bulbs round the vault: the outer edge, the inner edge of the wall and the groin side (4a12424)
    for (const n of [hw - 0.6, hw - 4.5, wallN]) fbPath(roundArch(pw - 0.5, ph - 0.25, 0, F0, 24).slice(1, -1), n, 1.4);
    // Lift gates: two elevators ran to the deck and there were no stairs. No
    // photograph shows where they opened, so the gates here are a guess.
    const iron = mat('#3a332a', { metalness: 0.5, roughness: 0.5 });
    const gate = new Gather();
    for (const s of [-1, 1]) {
      const gx = s * (coreA - 0.06), gz = (coreA + coreB) / 2;
      gate.add(cube, [gx, F0 + 8.3, gz], [0, 0, 0], [0.3, 0.5, 5.4]);
      gate.add(cube, [gx, F0 + 4.6, gz], [0, 0, 0], [0.24, 0.2, 5]);
      for (let k = -5; k <= 5; k++) gate.add(cube, [gx, F0 + 4.1, gz + k * 0.48], [0, 0, 0], [0.2, 8.2, 0.12]);
      gate.add(new THREE.TorusGeometry(1.3, 0.12, 5, 20, Math.PI), [gx, F0 + 8.7, gz], [0, Math.PI / 2, 0]);
    }
    group.add(gate.mesh(iron));
  }

  // --- The terrace, with stairs on three sides and a balcony over the lake ----
  group.add(box(W + 6, 5, W + 6, trim, 0, 0, 0));
  group.add(box(W + 7, 1, W + 7, trim, 0, 5, 0));
  {
    const edge = hw + 3, hb = (W + 5) / 2, gap = pw / 2 + 2;
    const stairRun = 6.6, balc = 6.5;
    // the terrace's own bulk: cut back at the stairs, so the top step is not in the way
    const inner = edge - 2.5;
    solid(x, z, inner * 2, inner * 2, 0, F0);
    for (let k = 0; k < 4; k++) {
      const c = Math.cos((k * Math.PI) / 2), sn = Math.sin((k * Math.PI) / 2);
      const P = (u: number, n: number) => [x + u * c + n * sn, z - u * sn + n * c] as const;
      /** Collider on this face: centre u, from n0 to n1 outward. */
      const wall = (u: number, w: number, n0: number, n1: number, y0: number, y1: number) => {
        const [wx, wz] = P(u, (n0 + n1) / 2);
        const across = k % 2 === 0;
        solid(wx, wz, across ? w : n1 - n0, across ? n1 - n0 : w, y0, y1);
      };
      const lake = k === 0;
      for (const [u0, u1] of [[-hb, -gap], [gap, hb]]) {
        const [ax, az] = P(u0, hb), [bx, bz] = P(u1, hb);
        balusters.run(root, trim, ax, az, bx, bz, F0, 1.6);
        wall((u0 + u1) / 2, Math.abs(u1 - u0) + 1, inner, edge, 0, F0 + 4);
      }
      // newel posts at the opening
      for (const u of [-gap, gap]) { const [px, pz] = P(u, hb); root.add(box(1.6, 4.4, 1.6, trim, px, F0, pz)); }
      if (lake) {
        // a balustraded balcony on brackets, bowed out over the walk (4a17571, 4a12420)
        wall(0, 2 * gap, inner, edge, 0, F0);
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 8; i++) { const t = -1 + i / 4; pts.push(new THREE.Vector2(t * gap, edge + balc - 2.2 * t * t)); }
        const deck = new THREE.Shape([new THREE.Vector2(-gap, edge - 0.5), ...pts, new THREE.Vector2(gap, edge - 0.5)]);
        const dg = new THREE.ExtrudeGeometry(deck, { depth: 1.1, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, F0, 0);
        const dm = new THREE.Mesh(dg, trim);
        dm.castShadow = dm.receiveShadow = true;
        group.add(dm);
        for (let i = 0; i < 8; i++) {
          const a = pts[i], b = pts[i + 1], [ax, az] = P(a.x, a.y - 0.6), [bx, bz] = P(b.x, b.y - 0.6);
          balusters.run(root, trim, ax, az, bx, bz, F0, 1.4);
          wall((a.x + b.x) / 2, Math.abs(b.x - a.x) + 0.1, Math.min(a.y, b.y) - 1, Math.max(a.y, b.y), F0 - 1, F0 + 4);
        }
        for (const s of [-1, 1]) {
          const [ax, az] = P(s * gap, edge), [bx, bz] = P(s * gap, pts[0].y - 0.6);
          balusters.run(root, trim, ax, az, bx, bz, F0, 1.4);
          wall(s * (gap + 0.3), 1, edge, pts[0].y, F0 - 1, F0 + 4);
          for (const u of [0.35, 0.9]) { const [px, pz] = P(s * gap * u, edge + 1.8); root.add(box(1.2, 2.6, 3.6, trim, px, F0 - 3.7, pz)); }
        }
      } else {
        // steps down from the terrace, between low walls
        for (let i = 0; i < 6; i++) {
          const [sx, sz] = P(0, edge + 0.5 + i * 1.1);
          const st = box(2 * gap, 6 - (i + 1) * (6 / 7), 1.2, trim, sx, 0, sz);
          st.rotation.y = (k * Math.PI) / 2;
          root.add(st);
        }
        for (const s of [-1, 1]) {
          const [px, pz] = P(s * (gap + 0.75), edge + stairRun / 2);
          const w = box(1.5, 6.6, stairRun, trim, px, 0, pz);
          w.rotation.y = (k * Math.PI) / 2;
          root.add(w);
          wall(s * (gap + 0.75), 1.5, edge, edge + stairRun, 0, F0 + 4);
        }
      }
    }
    extraFloors.push((wx, wz) => {
      const dx = wx - x, dz = wz - z, ax = Math.abs(dx), az = Math.abs(dz);
      if (ax <= edge && az <= edge) return F0;
      if (ax <= gap && dz > edge) { const t = dx / gap; return dz <= edge + balc - 2.2 * t * t ? F0 : null; }
      const n = Math.max(ax, az), u = Math.min(ax, az);
      if (u > gap || dz > edge) return null;
      return n < edge + stairRun ? F0 * (1 - (n - edge) / stairRun) : null;
    });
  }
  // Corner strips: the faces are framed by slightly proud bands at the corners
  for (const s of [-1, 1]) fbox(gT, s * (hw - 2.6), spring + 6, hw + 0.5, 5.2, shaftTop - spring - 6, 1.5);

  // Channelled stonework from the terrace up to the springing of the arch, with a ledge on top
  for (const s of [-1, 1]) {
    const cw = hw - R - 0.4, cu = s * (R + 0.4 + cw / 2);
    for (let y = F0; y < spring - 1.5; y += 2.6) fbox(gT, cu, y, hw + 0.7, cw + (y === F0 ? 0.5 : 0), Math.min(2.25, spring - 1.2 - y), 0.9);
    fbox(gT, cu, spring - 1.2, hw + 1.3, cw + 0.6, 1.2, 1.6);
  }

  // The archivolt is a broad band set with big daisy rosettes, between a leaf
  // moulding inside and a bead outside (LoC det 4a12424, 4a12420).
  const leaf = leafGeometry(0.6, 3, 0.4);
  const arcAt = (r: number, a: number, n: number): [number, number, number] => [Math.sin(a) * r, spring + Math.cos(a) * r, n];
  {
    const ring = (r0: number, r1: number, d: number) => {
      const sh = new THREE.Shape();
      sh.absarc(0, spring, r1, 0, Math.PI, false);
      sh.absarc(0, spring, r0, Math.PI, 0, true);
      gT.add(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 28 }), [0, 0, hw]);
    };
    ring(R + 0.02, R + 0.9, 1.3);
    ring(R + 0.9, R + 5, 0.7);
    ring(R + 5, R + 5.9, 1.5);
    // sunburst rosettes: ten round the arch, and one beyond each shoulder cartouche
    const ros = rosetteGeometry(14);
    for (let i = 0; i < 10; i++) {
      const a = (i - 4.5) * 0.29 + Math.sign(i - 4.5) * 0.09;
      gC.add(ros, arcAt(R + 3, a, hw + 0.8), [0, 0, 0], 1.95);
    }
    for (const s of [-1, 1]) gC.add(ros, [s * (hw - 2.7), spring + 2.6, hw + 0.9], [0, 0, 0], 2.1);
    for (let a = -1.5; a <= 1.501; a += 0.05) gT.add(new THREE.SphereGeometry(0.3, 6, 4), arcAt(R + 5.45, a, hw + 1.6));
    for (let a = -1.5; a <= 1.501; a += 0.0835) gC.add(leaf, arcAt(R + 0.5, a, hw + 1.1), [0, 0, -a], [1.5, 1.7, 1.4]);
  }
  fbPath(roundArch(2 * R + 11.8, ph + 5.9, 0, F0, 28).slice(1, -1), hw + 1.9, 1.4);
  for (let i = 0; i < 10; i++) {
    const a = (i - 4.5) * 0.29 + Math.sign(i - 4.5) * 0.09;
    for (let k = 0; k < 6; k++) { const p = arcAt(R + 3, a, hw + 1.9); fb(p[0] + Math.sin(k * 1.047) * 1.2, p[1] + Math.cos(k * 1.047) * 1.2, p[2]); }
  }
  // the keystone cartouche, and the great fan of fluted ribs over the arch,
  // edged with scrolls, between two torch-bearers standing on rocks
  gC.add(cartouche(8, 9.5, 1.4), [0, archTop - 0.8, hw + 1.4]);
  for (let i = -8; i <= 8; i++) {
    const a = i * 0.085, len = 7.6 - Math.abs(i) * 0.22;
    const p = arcAt(R + 5.9 + len / 2, a, hw + 0.9);
    gC.add(cube, p, [-0.14, 0, -a], [0.95, len, 0.9]);
    if (i < 8) { const q = arcAt(R + 5.9 + len / 2 - 0.4, a + 0.0425, hw + 0.4); gC.add(cube, q, [-0.14, 0, -a], [0.5, len - 1, 0.7]); }
    const t = arcAt(R + 6.3 + len, a, hw + 1.7);
    gC.add(new THREE.TorusGeometry(0.62, 0.27, 5, 10), t);
    gC.add(new THREE.SphereGeometry(0.42, 6, 5), [t[0], t[1] + 0.8, t[2]]);
  }
  for (const s of [-1, 1]) {
    const ux = s * (R + 4.6), uy = spring + 9.6;
    gC.add(rockGeometry(s > 0 ? 3 : 5), [ux, uy - 1.2, hw + 1.2], [0, 0, 0], [2.9, 1.8, 1.7]);
    gC.add(statueGeometry(s > 0 ? 1 : 0), [ux, uy, hw + 1.6], [0, -s * 0.25, 0], 1.2);
    // shoulder cartouche on the ledge, lion masks and drops of fruit below it
    gC.add(cartouche(7, 8.5, 1.2), [s * (R + 7.4), spring, hw + 1]);
    for (const u of [R + 2.6, hw - 1.9]) {
      gC.add(new THREE.SphereGeometry(1.25, 10, 8), [s * u, spring - 1.6, hw + 1.3], [0, 0, 0], [1, 1.1, 0.8]);
      gC.add(new THREE.SphereGeometry(0.6, 8, 6), [s * u, spring - 2.1, hw + 2.3]);
      for (let k = 0; k < 9; k++) gC.add(new THREE.SphereGeometry(0.62 - k * 0.035, 6, 5), [s * u + (k % 2 ? 0.35 : -0.35), spring - 3.6 - k * 0.75, hw + 1.1]);
    }
    // a scroll-prowed basin of flowers hung on the pier (4a12420, 4a12424)
    const bx = s * (R + 7);
    gC.add(new THREE.SphereGeometry(2.6, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [bx, F0 + 6.6, hw + 1.4], [0, 0, 0], [1, 1.35, 0.8]);
    gC.add(cube, [bx, F0 + 6.8, hw + 1.6], [0, 0, 0], [5.4, 0.6, 4]);
    gC.add(new THREE.TorusGeometry(1.5, 0.5, 6, 14, Math.PI * 1.3), [bx - s * 1.2, F0 + 8.8, hw + 1.9], [0, 0, s > 0 ? 0.6 : -0.3]);
  }

  // Window panel up the middle of the face
  for (const s of [-1, 1]) fbox(gT, s * (panelW / 2 + 0.6), p0, hw + 0.9, 1.2, p1 - p0, 1.6);
  const winW = panelW / 3 - 1.6;
  const tier = (y0: number, y1: number, arched: boolean) => {
    for (let i = -1; i <= 1; i++) {
      const u = i * (panelW / 3);
      const h = y1 - y0;
      // dark opening with the lattice grille in it, framed by a moulding
      fbox(gD, u, y0, pz + 0.05, winW, arched ? h - winW / 2 : h, 0.1);
      if (arched) gD.add(new THREE.CircleGeometry(winW / 2, 12, 0, Math.PI), [u, y0 + h - winW / 2, pz + 0.06]);
      const lg = new THREE.PlaneGeometry(winW, h);
      (arched ? gLA : gL).add(lg, [u, y0 + h / 2, pz + 0.25]);
      fbox(gT, u - winW / 2 - 0.35, y0, pz + 0.7, 0.7, arched ? h - winW / 2 : h, 0.9);
      fbox(gT, u + winW / 2 + 0.35, y0, pz + 0.7, 0.7, arched ? h - winW / 2 : h, 0.9);
      if (arched) along(roundArch(winW + 0.7, h + 0.35, u, y0, 12).slice(1, -1), 0.5, (p, ang) => gT.add(cube, [p.x, p.y, pz + 0.35], [0, 0, ang], [0.55, 0.7, 0.9]));
      else fbox(gT, u, y1, pz + 0.7, winW + 1.4, 0.7, 0.9);
    }
    fbox(gT, 0, y0 - 1.2, pz + 1.2, panelW + 1, 1.2, 1.6); // sill
  };
  // little balconies dividing the tiers
  const balcony = (y: number) => {
    fbox(gT, 0, y - 1.4, hw + 3.4, panelW + 2, 1.4, 4.9);
    const n = Math.round(panelW / 1.5);
    for (let i = 0; i <= n; i++) {
      const u = -panelW / 2 + (panelW * i) / n;
      gT.add(cube, [u, y + 1.3, hw + 3.0], [0, 0, 0], [0.55, 2.6, 0.55]);
    }
    fbox(gT, 0, y + 2.6, hw + 3.4, panelW + 2, 0.6, 1.0);
    for (const s of [-1, 1]) fbox(gT, s * (panelW / 2 + 0.6), y - 3.2, hw + 3.2, 1.2, 1.8, 3.0);
    fbLine(-panelW / 2 - 1, y + 3.4, panelW / 2 + 1, y + 3.4, hw + 3.8, 1.4);
  };
  tier(at(0.205), at(0.275), false);
  balcony(at(0.288));
  tier(at(0.31), at(0.372), false);
  fbox(gT, 0, at(0.376), pz + 1.0, panelW, 1.4, 1.4);
  tier(at(0.385), at(0.452), false);
  balcony(at(0.465));
  tier(at(0.488), at(0.553), true);
  // three roundels over the top tier
  for (let i = -1; i <= 1; i++) {
    const u = i * (panelW / 3), yr = at(0.571);
    gC.add(rosetteGeometry(12), [u, yr, pz + 0.4], [0, 0, 0], winW * 0.42);
    gT.add(new THREE.TorusGeometry(winW * 0.5, 0.35, 6, 20), [u, yr, pz + 0.4]);
  }
  // panel outline in bulbs
  fbLine(-panelW / 2 - 1.2, p0, -panelW / 2 - 1.2, p1, hw + 1.9, 1.6);
  fbLine(panelW / 2 + 1.2, p0, panelW / 2 + 1.2, p1, hw + 1.9, 1.6);

  // Spread eagles on the plain wall beside the panel, three pairs per face
  const eagleGeo = eagleGeometry();
  const shieldEagle = displayedEagleGeometry();
  for (const fy of [0.285, 0.39, 0.478]) {
    for (const s of [-1, 1]) gG.add(shieldEagle, [s * W * 0.34, at(fy), hw + 0.8], [0, 0, 0], 4.6);
  }
  // Shaft corners and edges in bulbs
  for (const s of [-1, 1]) fbLine(s * (hw + 0.6), 7, s * (hw + 0.6), shaftTop, hw + 0.6, 1.6);

  // --- Frieze of garlands and the cornice where the shaft ends ----------------
  const fr0 = at(0.585), fr1 = at(0.625);
  group.add(box(W + 2, fr1 - fr0, W + 2, white, 0, fr0, 0));
  fbox(gT, 0, fr0 - 1.2, hw + 1.9, W + 3.8, 1.6, 2.6);
  // swags: hanging garlands of leaves between rosettes
  const swags = 5;
  for (let i = 0; i < swags; i++) {
    const u0 = -hw + 2 + (i * (W - 4)) / swags, u1 = u0 + (W - 4) / swags;
    const pts: THREE.Vector2[] = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      pts.push(new THREE.Vector2(u0 + (u1 - u0) * t, fr1 - 2.5 - Math.sin(Math.PI * t) * (fr1 - fr0) * 0.5));
    }
    along(pts, 0.7, (p, ang) => gC.add(leaf, [p.x, p.y, hw + 1.2], [0, 0, ang - Math.PI / 2], [1.8, 1.6, 1.6]));
    gC.add(rosetteGeometry(8), [u0, fr1 - 2.4, hw + 1.3], [0, 0, 0], 1.2);
  }
  // the cornice: corbel table and a deep projecting crown
  for (let u = -hw; u <= hw; u += 2.2) gT.add(cube, [u, fr1 - 0.6, hw + 1.6], [0, 0, 0], [1.1, 1.8, 2.2]);
  fbox(gT, 0, fr1, hw + 3.2, W + 6.4, 1.2, 4.2);
  fbox(gT, 0, fr1 + 1.2, hw + 3.8, W + 7.6, 1.4, 4.8);
  fbLine(-hw - 3.8, fr1 + 2.8, hw + 3.8, fr1 + 2.8, hw + 3.9, 1.4);

  // --- Stage A: above the cornice, with domed bartizans at the corners --------
  const A0 = fr1 + 2.6, A1 = at(0.69), aw = W * 0.86;
  group.add(box(aw, A1 - A0, aw, white, 0, A0, 0));
  // a square window on each face, with a balcony
  fbox(gD, 0, A0 + (A1 - A0) * 0.25, aw / 2 + 0.05, aw * 0.18, (A1 - A0) * 0.5, 0.1);
  gL.add(new THREE.PlaneGeometry(aw * 0.18, (A1 - A0) * 0.5), [0, A0 + (A1 - A0) * 0.5, aw / 2 + 0.2]);
  fbox(gT, 0, A0 + (A1 - A0) * 0.25 - 1, aw / 2 + 0.8, aw * 0.18 + 2.4, (A1 - A0) * 0.5 + 2, 0.9);
  fbox(gT, 0, A1 - 1.6, aw / 2 + 1.2, aw + 2.4, 1.6, 2.4);
  // the balcony round stage B: a deck on top of stage A
  group.add(box(aw + 3, 1.2, aw + 3, trim, 0, A1, 0));
  balusters.square(root, trim, x, z, aw + 1.6, A1 + 1.2);
  fbLine(-aw / 2 - 1.5, A1 + 4.6, aw / 2 + 1.5, A1 + 4.6, aw / 2 + 1.5, 1.4);
  // Bartizans: round turrets corbelled out at the corners
  const bz = W * 0.11, bc = hw + 1.2 - bz * 0.55;
  const b0 = at(0.6), b1 = at(0.705);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tx = sx * bc, tz = sz * bc;
    const corbel = new THREE.Mesh(new THREE.ConeGeometry(bz, b0 - at(0.55), 16, 1, false), carved);
    corbel.rotation.x = Math.PI;
    corbel.position.set(tx, (b0 + at(0.55)) / 2, tz);
    group.add(corbel);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(bz, bz, b1 - b0, 20), white);
    drum.position.set(tx, (b0 + b1) / 2, tz);
    drum.castShadow = true;
    group.add(drum);
    // arched slit windows round the drum
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4 + (sx * sz > 0 ? 0 : 0);
      const ww = new THREE.Mesh(new THREE.PlaneGeometry(1.6, (b1 - b0) * 0.45), dark);
      ww.position.set(tx + Math.sin(a) * (bz + 0.05), b0 + (b1 - b0) * 0.5, tz + Math.cos(a) * (bz + 0.05));
      ww.rotation.y = a;
      group.add(ww);
    }
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(bz + 0.8, bz + 0.8, 1.2, 20), trim);
    ring.position.set(tx, b1, tz);
    group.add(ring);
    const dome = new THREE.Mesh(new THREE.LatheGeometry(bellProfile(bz + 0.2, bz * 1.5), 20), white);
    dome.position.set(tx, b1 + 0.6, tz);
    dome.castShadow = true;
    group.add(dome);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), gold);
    fin.position.set(tx, b1 + 0.6 + bz * 1.5 + 0.6, tz);
    group.add(fin);
    bulbs.ring(x + tx, z + tz, bz + 0.9, b1 + 0.6, 1.3);
    bulbs.ring(x + tx, z + tz, bz + 0.3, b0, 1.3);
  }

  // --- Stage B: big window between paired columns, pediment, corner urns -----
  const B0 = A1 + 1.2, B1 = at(0.77), bw = W * 0.64;
  group.add(box(bw, B1 - B0, bw, white, 0, B0, 0));
  const bwinW = bw * 0.3, bwinH = (B1 - B0) * 0.62;
  fbox(gD, 0, B0 + 3, bw / 2 + 0.05, bwinW, bwinH - bwinW / 2, 0.1);
  gD.add(new THREE.CircleGeometry(bwinW / 2, 14, 0, Math.PI), [0, B0 + 3 + bwinH - bwinW / 2, bw / 2 + 0.06]);
  gLA.add(new THREE.PlaneGeometry(bwinW, bwinH), [0, B0 + 3 + bwinH / 2, bw / 2 + 0.2]);
  along(roundArch(bwinW + 1, bwinH + 0.5, 0, B0 + 3, 14).slice(1, -1), 0.6, (p, ang) => gT.add(cube, [p.x, p.y, bw / 2 + 0.4], [0, 0, ang], [0.6, 0.8, 1.0]));
  fbPath(roundArch(bwinW + 2, bwinH + 1, 0, B0 + 3, 14).slice(1, -1), bw / 2 + 1.0, 1.3);
  const col = new THREE.CylinderGeometry(0.75, 0.85, B1 - B0 - 3, 12);
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const u = s * (bwinW / 2 + 2.2 + k * 2.4);
    gT.add(col, [u, B0 + (B1 - B0 - 3) / 2 + 1, bw / 2 + 1.2]);
    fbox(gT, u, B0, bw / 2 + 2.1, 2.0, 1.2, 1.8);
    fbox(gC, u, B1 - 2.2, bw / 2 + 2.2, 2.1, 1.2, 2.0);
  }
  fbox(gT, 0, B1 - 1, bw / 2 + 2.6, bw + 5.2, 1.4, 3.4);
  // segmental pediment over the window
  {
    const pts: THREE.Vector2[] = [];
    const span = bwinW + 12, rise = (B1 - B0) * 0.28;
    const R = (span * span / 4 + rise * rise) / (2 * rise);
    for (let i = 0; i <= 16; i++) {
      const u = -span / 2 + (span * i) / 16;
      pts.push(new THREE.Vector2(u, B1 + 0.4 + Math.sqrt(R * R - u * u) - (R - rise)));
    }
    along(pts, 0.6, (p, ang) => gT.add(cube, [p.x, p.y, bw / 2 + 2.0], [0, 0, ang], [0.65, 1.6, 2.8]));
    fbPath(pts, bw / 2 + 3.5, 1.3);
    gC.add(rosetteGeometry(10), [0, B1 + rise * 0.45, bw / 2 + 1.0], [0, 0, 0], 1.6);
    const tymp = new THREE.Shape([new THREE.Vector2(-span / 2, B1 + 0.4), ...pts.slice(1, -1), new THREE.Vector2(span / 2, B1 + 0.4)]);
    gW.add(new THREE.ExtrudeGeometry(tymp, { depth: 1.6, bevelEnabled: false }), [0, 0, bw / 2 + 0.4]);
  }
  // corner urns
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const urn = new THREE.Mesh(new THREE.LatheGeometry(urnProfile(1.6), 14), carved);
    urn.position.set(sx * (bw / 2 + 0.6), B1 + 0.4, sz * (bw / 2 + 0.6));
    urn.castShadow = true;
    group.add(urn);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.4, 8), gold);
    flame.position.set(sx * (bw / 2 + 0.6), B1 + 0.4 + 5.4, sz * (bw / 2 + 0.6));
    group.add(flame);
  }
  bulbs.corners(x, z, bw + 0.6, bw + 0.6, B0 + 1, B1, 1.5);
  bulbs.rect(x, z, bw + 5.6, bw + 5.6, B1 + 0.6, 1.4);

  // --- Attic and balustrade round the cupola -----------------------------------
  const C0 = B1 + 0.4, C1 = at(0.83), cw = W * 0.5;
  group.add(box(cw, C1 - C0, cw, white, 0, C0, 0));
  for (const s of [-1, 1]) fbox(gT, s * (cw / 2 - 1.5), C0, cw / 2 + 0.8, 2.6, C1 - C0, 1.2);
  group.add(box(cw + 4, 1.2, cw + 4, trim, 0, C1, 0));
  balusters.square(root, trim, x, z, cw + 2.6, C1 + 1.2, 1.4);
  bulbs.rect(x, z, cw + 3, cw + 3, C1 + 4.4, 1.3);
  // LoC 4a12419: each face of this stage has one tall narrow arched window in
  // a moulded frame under a carved cartouche, and great scrolled consoles
  // lean in at the corners, each with a finial.
  {
    const ah = (C1 - C0) * 0.66, aw = 4.0, ay = C0 + (C1 - C0) * 0.16, an = cw / 2;
    fbox(gD, 0, ay, an + 0.05, aw, ah - aw / 2, 0.1);
    gD.add(new THREE.CircleGeometry(aw / 2, 12, 0, Math.PI), [0, ay + ah - aw / 2, an + 0.06]);
    for (const sd of [-1, 1]) fbox(gT, sd * (aw / 2 + 0.45), ay, an + 0.7, 0.9, ah - aw / 2, 0.9);
    along(roundArch(aw + 0.9, ah + 0.45, 0, ay, 12).slice(1, -1), 0.5, (p, ang) => gT.add(cube, [p.x, p.y, an + 0.35], [0, 0, ang], [0.6, 0.9, 0.9]));
    fbox(gT, 0, ay - 1, an + 1.2, aw + 2.6, 1, 1.6); // sill
    gC.add(rosetteGeometry(10), [0, ay + ah + 1.6, an + 0.4], [0, 0, 0], 1.4);
    // corner consoles: a big reversed scroll from the stage below up the edge
    const scroll = new THREE.TorusGeometry(3.2, 1.0, 6, 12, Math.PI * 1.3);
    for (const sd of [-1, 1]) {
      gC.add(scroll, [sd * (an - 0.8), C0 + 3.0, an - 0.8], [0, sd * Math.PI / 4, sd > 0 ? -0.6 : Math.PI - 0.9 + 0.6], [1, 1, 1]);
      gC.add(scroll, [sd * (an - 0.8), C1 - 4.0, an - 0.8], [0, sd * Math.PI / 4, sd > 0 ? Math.PI - 0.3 : 0.3 - 0.9], [0.8, 0.8, 1]);
      gC.add(new THREE.BoxGeometry(1, 1, 1), [sd * (an - 0.8), (C0 + C1) / 2 - 0.5, an - 0.8], [0, sd * Math.PI / 4, 0], [1.8, C1 - C0 - 11, 2.2]);
    }
  }

  // --- Cupola: octagonal drum with arched openings, bell roof -----------------
  const D0 = C1 + 1.2, D1 = at(0.9), dr = W * 0.17;
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, D1 - D0, 8), white);
  oct.position.set(0, (D0 + D1) / 2, 0);
  oct.rotation.y = Math.PI / 8;
  oct.castShadow = true;
  group.add(oct);
  const side = 2 * dr * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const apo = dr * Math.cos(Math.PI / 8);
    const op = new THREE.Mesh(new THREE.ShapeGeometry(roundArchShape(side * 0.55, (D1 - D0) * 0.62), 10), dark);
    op.position.set(Math.sin(a) * (apo + 0.05), D0 + (D1 - D0) * 0.16, Math.cos(a) * (apo + 0.05));
    op.rotation.y = a;
    group.add(op);
    // buttress scroll at each angle
    const b = Math.PI / 8 + a;
    const scroll = new THREE.Mesh(new THREE.BoxGeometry(1.2, (D1 - D0) * 0.9, 2.4), trim);
    scroll.position.set(Math.sin(b) * (dr + 0.6), D0 + (D1 - D0) * 0.45, Math.cos(b) * (dr + 0.6));
    scroll.rotation.y = b;
    group.add(scroll);
    bulbs.line({ x: x + Math.sin(b) * (dr + 1.9), y: D0 + 1, z: z + Math.cos(b) * (dr + 1.9) }, { x: x + Math.sin(b) * (dr + 1.9), y: D1, z: z + Math.cos(b) * (dr + 1.9) }, 1.4);
  }
  const ocap = new THREE.Mesh(new THREE.CylinderGeometry(dr + 1.4, dr + 1.0, 1.6, 8), trim);
  ocap.position.set(0, D1 + 0.8, 0);
  ocap.rotation.y = Math.PI / 8;
  group.add(ocap);
  const R0 = D1 + 1.6, R1 = at(0.955);
  // In LoC 4a12419 the bell roof narrows to a stout neck carrying an open
  // crown, and the eagle stands on the crown with its wings spread.
  const neckR = 3.0;
  const roofProf = bellProfile(dr + 0.6, R1 - R0).map((p) => new THREE.Vector2(Math.max(neckR, p.x), p.y));
  roofProf[roofProf.length - 1].set(0.01, R1 - R0);
  const roof = new THREE.Mesh(new THREE.LatheGeometry(roofProf, 24), white);
  roof.position.y = R0;
  roof.castShadow = true;
  group.add(roof);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const prof = bellProfile(dr + 0.9, R1 - R0);
    for (let k = 1; k < prof.length - 1; k += 1) {
      const p = prof[k];
      if (p.x < neckR + 0.6) continue;
      bulbs.add(x + Math.sin(a) * p.x, R0 + p.y, z + Math.cos(a) * p.x);
    }
  }

  // --- Crown and eagle ---------------------------------------------------------
  const K0 = R1, K1 = at(0.975) + 1.5, kr = 4.4;
  group.add(cyl(neckR + 0.6, neckR + 0.9, 1.0, trim, K0 - 0.2));
  const crownBase = new THREE.Mesh(new THREE.TorusGeometry(kr, 0.55, 8, 28), carved);
  crownBase.rotation.x = Math.PI / 2;
  crownBase.position.y = K0 + 1.2;
  group.add(crownBase);
  // a flared cup, then twelve ribs rising to the rim, each tipped with a little ball
  group.add(cyl(neckR + 0.3, kr - 0.3, 1.2, white, K0 + 0.4));
  const ribs = new Gather();
  const ribG = new THREE.BoxGeometry(0.7, K1 - K0 - 1.4, 0.7);
  const tip = new THREE.SphereGeometry(0.55, 8, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ribs.add(ribG, [Math.sin(a) * kr, (K0 + 1.2 + K1) / 2 - 0.1, Math.cos(a) * kr], [0, a, 0]);
    ribs.add(tip, [Math.sin(a) * kr, K1 + 0.3, Math.cos(a) * kr]);
    // jewels between the ribs on the band
    ribs.add(tip, [Math.sin(a + Math.PI / 12) * (kr + 0.35), K0 + 2.6, Math.cos(a + Math.PI / 12) * (kr + 0.35)], [0, 0, 0], 0.7);
    bulbs.add(x + Math.sin(a) * (kr + 0.9), K0 + 2.6, z + Math.cos(a) * (kr + 0.9));
  }
  group.add(ribs.mesh(carved));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(kr, 0.4, 6, 28), carved);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = K1 - 0.3;
  group.add(rim);
  // a gilt cushion inside the crown for the eagle to stand on
  const ball = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), gold);
  ball.position.y = K1 - 0.8;
  ball.scale.y = 0.7;
  group.add(ball);
  const top = new THREE.Mesh(eagleGeo, bronze);
  top.scale.setScalar(11);
  top.position.set(0, K1 + 4.0, 0);
  // turned on the diagonal so its spread wings read from every walk
  top.rotation.y = Math.PI / 4;
  group.add(top);

  // Merge per-face ornament and put it on all four faces
  faces(gW.geometry(), white);
  faces(gT.geometry(), trim);
  faces(gC.geometry(), carved);
  faces(gD.geometry(), dark);
  // the eagles are dark bronze in every photograph (souvenir plate, LoC 3c07838)
  faces(gG.geometry(), bronze);
  faces(gL.geometry(), lattice);
  faces(gLA.geometry(), latticeArch);

  // --- Statues on pedestals flanking the lagoon portal ------------------------
  for (const s of [-1, 1]) {
    const px = x + s * 18, pz = z + hw + 8;
    root.add(box(7, 9, 7, trim, px, 0, pz));
    root.add(box(8, 1, 8, gold, px, 9, pz));
    const fig = figure(white, s > 0 ? 1 : 0);
    fig.position.set(px, 10, pz);
    fig.rotation.y = s * 0.3;
    root.add(fig);
    solid(px, pz, 7, 7, 0, 20);
  }

  // --- The Tower Walk: crowned columns along the lake front ------------------
  // The souvenir plate "The Tower Walk" and the 1907 panorama from the Chutes
  // show the lake side of the tower flanked by two pairs of tall free-standing
  // columns, each carrying a globe lamp in a leafy crown, joined by a balustrade, with a figure on a
  // globe at each end.
  {
    const cw = new Gather(), ct = new Gather(), cg = new Gather();
    const globeGeo = new THREE.SphereGeometry(2.3, 20, 14);
    const zc = z + hw + 10;
    const colH = 24, rad = 1.35;
    const shaft = new THREE.CylinderGeometry(rad * 0.88, rad, colH, 16);
    const leaf = leafGeometry(1.0, 3, 0.35);
    const crown = new THREE.LatheGeometry(
      [[0.01, 0], [1.5, 0], [1.9, 0.8], [2.1, 1.8], [1.7, 2.8], [0.9, 3.4], [0.5, 3.9], [0.7, 4.3], [0.01, 4.6]]
        .map(([r, yy]) => new THREE.Vector2(r, yy)), 16);
    const column = (cx: number) => {
      ct.add(cube, [cx, 2.6, zc], [0, 0, 0], [4.4, 5.2, 4.4]);
      ct.add(cube, [cx, 5.5, zc], [0, 0, 0], [4.8, 0.6, 4.8]);
      ct.add(new THREE.CylinderGeometry(rad + 0.4, rad + 0.5, 0.8, 16), [cx, 6.2, zc]);
      cw.add(shaft, [cx, 6.6 + colH / 2, zc]);
      const cy = 6.6 + colH;
      // a bell capital wrapped in two rows of leaves, then the abacus
      ct.add(new THREE.CylinderGeometry(rad * 1.25, rad * 0.88, 3, 16), [cx, cy + 1.5, zc]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        for (const [row, sc] of [[0, 1.6], [1, 2.2]] as const) {
          const aa = a + row * (Math.PI / 8);
          ct.add(leaf, [cx + Math.sin(aa) * rad * 0.95, cy + row * 0.7, zc + Math.cos(aa) * rad * 0.95], [-0.35, aa, 0], sc);
        }
      }
      ct.add(cube, [cx, cy + 3.3, zc], [0, 0, 0], [3.8, 0.6, 3.8]);
      // a crown-like cradle of upturned leaves holding a big globe lamp (the
      // 1905 photographs "Cafe and Outdoor Vaudeville" and "Dreamland at night")
      cw.add(crown, [cx, cy + 3.6, zc], [0, 0, 0], [1, 0.45, 1]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        cw.add(leaf, [cx + Math.sin(a) * 1.6, cy + 4.2, zc + Math.cos(a) * 1.6], [-0.3, a, 0], 1.6);
      }
      cg.add(globeGeo, [cx, cy + 7.4, zc]);
      bulbs.add(x + cx, cy + 7.4, zc);
      for (let i = 0; i < 6; i++) bulbs.add(x + cx + Math.sin(i) * 2.0, cy + 4.0, zc + Math.cos(i) * 2.0);
      solid(x + cx, zc, 4.4, 4.4, 0, cy + 8);
    };
    for (const s of [-1, 1]) {
      const pair = [s * 37, s * 47];
      pair.forEach(column);
      // a balustrade between the pair, and on out to the figure on a globe
      balusters.run(root, trim, x + pair[0] + s * 2.2, zc, x + pair[1] - s * 2.2, zc, 0, 1.6);
      const ex = s * 60;
      balusters.run(root, trim, x + pair[1] + s * 2.2, zc, x + ex - s * 2.4, zc, 0, 1.6);
      ct.add(cube, [ex, 3, zc], [0, 0, 0], [4.8, 6, 4.8]);
      ct.add(cube, [ex, 6.3, zc], [0, 0, 0], [5.2, 0.6, 5.2]);
      cw.add(new THREE.SphereGeometry(2.6, 18, 12), [ex, 9.1, zc]);
      cw.add(statueGeometry(s > 0 ? 0 : 1), [ex, 11.2, zc], [0, s * 0.4, 0], 0.9);
      solid(x + ex, zc, 4.8, 4.8, 0, 18);
    }
    for (const [g, m] of [[cw, white], [ct, carved], [cg, mat('#f3f0e6', { roughness: 0.2 })]] as const) {
      const mesh = g.mesh(m);
      mesh.position.set(x, 0, 0);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  // --- Lines of pennants from the tower down to the walks ---------------------
  // Both the 1907 panorama and the souvenir plate from the Chutes show strings
  // of little flags running from the top of the shaft down to the buildings on
  // either walk.
  {
    const cols = ['#b8322c', '#f1ece0', '#2e4a8a', '#d9a72e'].map((c) => mat(c, { roughness: 0.85, side: THREE.DoubleSide }));
    const flagG = cols.map(() => new Gather());
    const ropeG = new Gather();
    const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1.1, 0, 0, 1.1, 0, 0, 0, -2.8, 0], 3));
    tri.computeVertexNormals();
    const y0 = at(0.6);
    const lines: [THREE.Vector3, THREE.Vector3][] = [
      [new THREE.Vector3(x - hw - 0.6, y0, z + hw + 0.6), new THREE.Vector3(-114.5, 45.5, 520)],
      [new THREE.Vector3(x + hw + 0.6, y0, z + hw + 0.6), new THREE.Vector3(108.5, 40.5, 600)],
      // more strings from higher up and lower down, as the 1906 photograph shows
      [new THREE.Vector3(x - hw - 0.6, at(0.72), z + hw + 0.6), new THREE.Vector3(-114.5, 45.5, 470)],
      [new THREE.Vector3(x + hw + 0.6, at(0.72), z + hw + 0.6), new THREE.Vector3(108.5, 55.5, 470)],
      [new THREE.Vector3(x - hw - 0.6, at(0.45), z + hw + 0.6), new THREE.Vector3(-114.5, 45.5, 570)],
      [new THREE.Vector3(x + hw + 0.6, at(0.45), z + hw + 0.6), new THREE.Vector3(108.5, 40.5, 640)],
    ];
    let k = 0;
    for (const [a, b] of lines) {
      const len = a.distanceTo(b), sag = len * 0.05;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        pts.push(new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0)));
      }
      ropeG.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.12, 4), [0, 0, 0]);
      const yaw = -Math.atan2(b.z - a.z, b.x - a.x);
      const n = Math.floor(len / 5);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const p = new THREE.Vector3().lerpVectors(a, b, t);
        p.y -= sag * 4 * t * (1 - t);
        flagG[k++ % cols.length].add(tri, [p.x, p.y, p.z], [0, yaw, 0]);
      }
    }
    root.add(ropeG.mesh(mat('#3b3631', { roughness: 0.9 })));
    flagG.forEach((g, i) => root.add(g.mesh(cols[i])));
  }

  // Walls round the deck so nobody walks off, and the core of stage B
  for (const [dx, dz, w, d] of [[0, -(aw / 2 + 0.8), aw + 2, 1], [0, aw / 2 + 0.8, aw + 2, 1], [-(aw / 2 + 0.8), 0, 1, aw + 2], [aw / 2 + 0.8, 0, 1, aw + 2]]) {
    solid(x + dx, z + dz, w, d, A1, A1 + 4);
  }
  solid(x, z, bw, bw, A1 + 0.5, H);
  solid(x, z, W, W, archTop + 2, A1 - 1);

  const lab = labelSprite('Beacon Tower', `${H} ft`);
  lab.position.set(x, H + 20, z);
  lab.scale.set(96, 24, 1);
  root.add(lab);
  return lab;
}

/** Profile of a bell-shaped (ogee) roof: radius r at the eaves, height h. */
function bellProfile(r: number, h: number) {
  const pts: THREE.Vector2[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // flare at the eaves, swell, then a concave neck to the top
    const rad = r * (t < 0.08 ? 1 - t * 0.6 : 0.95 * Math.cos(t * Math.PI * 0.5) ** 0.7 * (1 - 0.15 * Math.sin(t * Math.PI)));
    pts.push(new THREE.Vector2(Math.max(0.05, rad), t * h));
  }
  pts.push(new THREE.Vector2(0.01, h));
  return pts;
}

function urnProfile(s: number) {
  return [[0.01, 0], [0.8, 0], [0.8, 0.5], [0.45, 0.8], [0.5, 1.2], [1.0, 1.8], [1.1, 2.4], [0.9, 3.0], [0.55, 3.2], [0.7, 3.5], [0.01, 3.6]]
    .map(([r, y]) => new THREE.Vector2(r * s, y * s));
}

/**
 * A spread eagle, about 2 units across, facing +z: a breasted body, a hooked
 * head turned aside, raised wings of layered feathers, and a fanned tail.
 */
function eagleGeometry() {
  const g = new Gather();
  const body = new THREE.SphereGeometry(0.22, 10, 8);
  g.add(body, [0, 0, 0.05], [0, 0, 0], [1, 1.7, 0.8]);
  g.add(new THREE.SphereGeometry(0.12, 8, 6), [0.06, 0.42, 0.1]);
  g.add(new THREE.ConeGeometry(0.05, 0.14, 6), [0.17, 0.42, 0.12], [0, 0, -Math.PI / 2]);
  const feather = leafGeometry(0.35, 1, 0.15, 8); // few points: dozens of feathers to an eagle, dozens of eagles
  for (const s of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const ang = s * (0.35 + t * 1.1) - (row * s * 0.08);
        const len = 0.55 + t * 0.25 - row * 0.12;
        g.add(feather, [s * (0.15 + t * 0.55), 0.2 + t * 0.35 - row * 0.06, 0.02 + row * 0.02], [0, 0, -ang], [0.5, len, 0.5]);
      }
    }
  }
  for (let i = -2; i <= 2; i++) g.add(feather, [i * 0.04, -0.3, 0.02], [0, 0, Math.PI + i * 0.25], [0.45, 0.45, 0.4]);
  return g.geometry();
}

/**
 * The heraldic eagles on the shaft, as LoC 4a12419 shows them: displayed,
 * the body upright, head turned to one side, both wings raised in a tall V
 * with the long feathers pointing up and out, legs spread, and a fanned tail.
 * About 1.4 units tall, centred on the breast.
 */
function displayedEagleGeometry() {
  const g = new Gather();
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  g.add(sphere, [0, -0.02, 0.06], [0, 0, 0], [0.17, 0.34, 0.14]); // breast and body
  g.add(sphere, [0, 0.33, 0.08], [0, 0, 0], [0.1, 0.11, 0.1]); // head
  g.add(new THREE.ConeGeometry(0.045, 0.16, 6), [0.13, 0.32, 0.1], [0, 0, -Math.PI / 2 - 0.4]); // hooked beak, turned right
  const feather = leafGeometry(0.35, 1, 0.15, 8); // few points: dozens of feathers to an eagle, dozens of eagles
  for (const s of [-1, 1]) {
    // shoulder of the wing, then the feathers fanning from it
    g.add(sphere, [s * 0.2, 0.17, 0.04], [0, 0, -s * 0.5], [0.15, 0.09, 0.08]);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const ang = s * (0.12 + t * 0.95 + row * 0.06);
        const len = (0.95 - t * 0.38) * (1 - row * 0.3);
        g.add(feather, [s * (0.22 + t * 0.2), 0.2 + t * 0.04 + row * 0.03, 0.03 + row * 0.025], [0, 0, -ang], [0.8, len, 0.5]);
      }
    }
    // legs spread, with talons
    g.add(new THREE.CylinderGeometry(0.035, 0.05, 0.28, 6), [s * 0.11, -0.4, 0.07], [0, 0, s * 0.45]);
    for (let k = -1; k <= 1; k++) g.add(new THREE.ConeGeometry(0.022, 0.1, 5), [s * 0.18 + k * 0.03, -0.55, 0.09], [0, 0, Math.PI + k * 0.4]);
  }
  for (let i = -3; i <= 3; i++) g.add(feather, [i * 0.03, -0.32, 0.02], [0, 0, Math.PI + i * 0.16], [0.45, 0.5, 0.4]);
  return g.geometry();
}

/**
 * A draped standing figure about 8 ft tall, facing +z, as one geometry: a
 * gown falling in vertical folds from a raised waist, a torso and shoulders,
 * a head with gathered hair, one arm raised with a wreath and one lowered
 * holding the drapery. `pose` varies the arms.
 */
function statueGeometry(pose = 0) {
  const g = new Gather();
  // gown: a lathe whose radius ripples into folds, deeper towards the hem
  const prof = [[0.01, 0], [1.25, 0], [1.3, 0.3], [1.12, 1.6], [0.95, 3.0], [0.74, 4.2], [0.6, 4.6], [0.66, 5.1], [0.62, 5.5], [0.6, 5.8], [0.32, 6.0], [0.2, 6.1], [0.01, 6.12]].map(([r, y]) => new THREE.Vector2(r, y));
  const gown = new THREE.LatheGeometry(prof, 40);
  const pos = gown.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.05) continue;
    const th = Math.atan2(z, x);
    const fold = y < 4.6 ? (0.09 * Math.sin(th * 11 + Math.sin(th * 3) * 1.5) + 0.04 * Math.sin(th * 23)) * (1 - y / 4.8) : 0;
    const sh = THREE.MathUtils.smoothstep(y, 4.9, 5.75) * (1 - THREE.MathUtils.smoothstep(y, 5.85, 6.05));
    pos.setXYZ(i, x * (1 + fold) * (1 + 0.6 * sh), y, z * (1 + fold) * 0.72);
  }
  gown.computeVertexNormals();
  g.add(gown, [0, 0, 0]);
  // girdle, bodice, shoulders, neck, head and hair
  g.add(new THREE.TorusGeometry(0.66, 0.08, 6, 20), [0, 4.55, 0], [Math.PI / 2, 0, 0], [1, 0.78, 1]);
  g.add(new THREE.CylinderGeometry(0.17, 0.2, 0.45, 8), [0, 6.15, 0.02]);
  g.add(new THREE.SphereGeometry(0.42, 16, 12), [0, 6.68, 0.06], [0, 0, 0], [0.86, 1.1, 0.95]);
  g.add(new THREE.SphereGeometry(0.38, 12, 8), [0, 6.82, -0.12], [0, 0, 0], [1.0, 0.85, 1]);
  g.add(new THREE.SphereGeometry(0.2, 8, 6), [0, 6.85, -0.45]);
  // arms as bent tubes from the shoulders
  const arm = (pts: number[][], r: number) =>
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 12, r, 7), [0, 0, 0]);
  const up = pose % 2 === 0 ? 1 : -1;
  // raised arm with a wreath
  arm([[0.8 * up, 5.75, 0], [1.1 * up, 6.4, 0.15], [1.05 * up, 7.2, 0.3], [0.85 * up, 7.85, 0.35]], 0.16);
  g.add(new THREE.TorusGeometry(0.35, 0.08, 6, 14), [0.82 * up, 8.15, 0.37], [0, 0, 0]);
  // lowered arm gathering the drapery at the hip
  arm([[-0.8 * up, 5.75, 0], [-1.02 * up, 5.0, 0.12], [-0.85 * up, 4.4, 0.4], [-0.45 * up, 4.2, 0.5]], 0.16);
  // a mantle falling from the lowered hand
  g.add(new THREE.CylinderGeometry(0.28, 0.5, 3.6, 10, 1, true), [-0.7 * up, 2.4, 0.45], [0, 0, 0.12 * up], [1, 1, 0.55]);
  return g.geometry();
}

/** The same draped figure, about 9 ft tall, as a mesh. */
function figure(m: THREE.Material, pose = 0) {
  const mesh = new THREE.Mesh(statueGeometry(pose), m);
  mesh.scale.setScalar(1.1);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
