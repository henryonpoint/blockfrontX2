// ================================================================ vehicles: city and special machines (sports coupe, pickup, patrol
// interceptor, fire engine, gunship, stealth fighter, hovercraft, lunar hover tank) and the 'hover' physics type
// All names and liveries are invented.

// ---------------------------------------------------------------- a smooth car body from lofted sections
// st: [z, half width, top height, bottom, centre y, roundness]; glass: the cabin as [z, half width, sill y, roof y] stations
function vCarBody(vb, st, P, glass, gtint = [0.42, 0.47, 0.5]) {
  vb.rings(st.map((q) => sect(q[0], q[1], q[2], q[3], q[4], 18, q[5] || 3.2)), P);
  if (glass) {
    const rings = glass.map(([z, w, y0, y1]) => { const r = []; for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; r.push([Math.cos(a) * w, y0 + Math.sin(a) * (y1 - y0), z]); } return r; });
    vb.glassRings(rings, gtint, 0.28, [false, false], true);
    // window frames: a pillar at each station and a roof spine strip, so the glass reads as a cabin
    for (const r of rings) vb.tube([r[0], r[2], r[5], r[8], r[10]], 0.018, 4, { color: [0.05, 0.05, 0.05], rough: 0.5, detail: true });
    if (rings.length > 3) vb.tube(rings.slice(1, -1).map((r) => r[5]), 0.03, 5, P);   // roof spine over the roof only, never down the windscreen
  }
}
function vCarLights(vb, H, zf, zr, xw, y, vertical = false) {
  const housing = { kind: VK.plain, color: [0.065, 0.071, 0.078], rough: 0.43 };
  const white = { kind: VK.lamp, color: [1, 0.96, 0.9], emissive: 8 };
  const red = { kind: VK.lamp, color: [1, 0.12, 0.06], emissive: 3 };
  for (const s of [-1, 1]) {
    vb.bbox([s * xw, H + y, zf], [0.17, 0.093, 0.035], 0.022, housing);
    vb.box([s * xw, H + y + 0.034, zf - 0.038], [0.145, 0.021, 0.013], white);
    vb.box([s * (xw + 0.05), H + y - 0.023, zf - 0.038], [0.071, 0.024, 0.013], { ...white, emissive: 12, detail: true });
    vb.bbox([s * xw, H + y + 0.03, zr], vertical ? [0.105, 0.19, 0.036] : [0.18, 0.09, 0.036], 0.023, housing);
    vb.box([s * xw, H + y + 0.046, zr + 0.04], vertical ? [0.04, 0.145, 0.012] : [0.149, 0.022, 0.012], red);
    vb.box([s * xw, H + y - (vertical ? 0.11 : 0.014), zr + 0.04], [0.067, 0.017, 0.012], { ...white, emissive: 1, detail: true });
  }
}
function vCarInterior(vb, H, z, wheelX = -0.38, gauges = true) {
  vb.box([0, H + 0.62, z - 0.55], [0.75, 0.07, 0.14], { kind: VK.interior });
  // the wheel and dials sit low, at the bottom edge of the driver's view, so the road ahead stays clear
  vb.lathe([[0.16, 0], [0.175, 0.025]], 14, { color: [0.08, 0.08, 0.08], rough: 0.6 }, [wheelX, H + 0.56, z - 0.3], [0.9, 0, 0]);
  if (gauges) { vb.gauge([wheelX - 0.07, H + 0.6, z - 0.5], [0, 0.6, 1], [0, 1, 0], 0.045, 0, 'speed', 260); vb.gauge([wheelX + 0.07, H + 0.6, z - 0.5], [0, 0.6, 1], [0, 1, 0], 0.04, 3, 'rpm', 1); }
  for (const s of [-1, 1]) vb.bbox([s * 0.38, H + 0.45, z + 0.05], [0.24, 0.06, 0.25], 0.04, { layer: LAYER.leather, color: [0.14, 0.13, 0.12], kind: VK.plain });
}

// ---------------------------------------------------------------- faceted bodywork: flat-shaded panels, so every crease stays crisp
// rings: open polylines (equal point counts) at increasing z; each pair of neighbours becomes flat quads facing out
function vFacetLoft(vb, rings, o) {
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], Bq = rings[i + 1];
    let cy = 0; for (const p of A) cy += p[1]; cy /= A.length;
    for (let j = 0; j < A.length - 1; j++) {
      let q = [A[j], Bq[j], Bq[j + 1], A[j + 1]];
      let n = v3norm(v3cross(v3sub(q[1], q[0]), v3sub(q[3], q[0])));
      const mid = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2, (q[0][2] + q[2][2]) / 2];
      if (v3dot(n, [mid[0], mid[1] - cy, 0]) < 0) { q = [q[0], q[3], q[2], q[1]]; n = [-n[0], -n[1], -n[2]]; }
      const qq = q;
      vb._wrap((mb) => mb.quad(qq, [[0, 0], [0, 1], [1, 1], [1, 0]], o, [n, n, n, n]), o);
    }
  }
}
// a flat polygon cap (nose, tail), fanned from its first point, facing `dir`
function vFacetCap(vb, ring, dir, o) {
  for (let j = 1; j < ring.length - 1; j++) {
    let q = [ring[0], ring[j], ring[j + 1], ring[j + 1]];
    const n = v3norm(v3cross(v3sub(q[1], q[0]), v3sub(q[2], q[0])));
    if (v3dot(n, dir) < 0) q = [q[0], q[2], q[1], q[1]];
    const qq = q, nn = v3norm(dir);
    vb._wrap((mb) => mb.quad(qq, [[0, 0], [1, 0], [1, 1], [0, 1]], o, [nn, nn, nn, nn]), o);
  }
}

// ---------------------------------------------------------------- sports coupe: a sharp wedge supercar
// a narrow lower body with a wide shoulder crease that overhangs big wheels (the arches read clearly), a flat
// faceted glasshouse with a steep screen and a fastback, a chopped tail; thin light strips
VModels.sportscar = () => {
  const vb = new VB(), P = { kind: VK.paint, py: -1 }, D = { color: [0.05, 0.05, 0.05], rough: 0.55 };
  // stations: z, sill y0, shoulder y, deck top y, lower half width, shoulder half width, deck half width
  const S = [
    [-2.32, 0.24, 0.42, 0.47, 0.70, 0.83, 0.58], [-2.05, 0.18, 0.53, 0.59, 0.78, 0.96, 0.66], [-1.35, 0.16, 0.66, 0.73, 0.78, 1.02, 0.70],
    [-0.45, 0.16, 0.68, 0.80, 0.80, 0.99, 0.72], [0.55, 0.16, 0.71, 0.84, 0.80, 0.99, 0.74], [1.35, 0.16, 0.74, 0.88, 0.80, 1.0, 0.76],
    [1.95, 0.18, 0.72, 0.84, 0.78, 0.98, 0.72], [2.32, 0.26, 0.66, 0.74, 0.70, 0.90, 0.66],
  ];
  const ring = ([z, y0, ys, yt, wl, ws, wt]) => [[-wl, y0, z], [-wl, 0.46, z], [-ws, ys, z], [-wt, yt, z], [wt, yt, z], [ws, ys, z], [wl, 0.46, z], [wl, y0, z]];
  const rings = S.map(ring);
  vFacetLoft(vb, rings, P);
  vFacetCap(vb, rings[0], [0, 0, -1], P); vFacetCap(vb, rings[rings.length - 1], [0, 0, 1], P);
  vb.box([0, 0.15, 0], [0.76, 0.02, 2.2], D);                                                                 // the floor
  // the glasshouse: sill to roof facets, screen and rear window as glass, black frames on every edge
  const G = [[-0.45, 0.80, 0.80, 0.70, 0.70], [0.30, 0.82, 1.25, 0.70, 0.50], [0.95, 0.84, 1.25, 0.72, 0.50], [1.65, 0.87, 0.98, 0.73, 0.56], [2.0, 0.84, 0.86, 0.72, 0.66]];
  const gp = G.map(([z, ys, yr, ws, wr]) => [[-ws, ys, z], [-wr, yr, z], [wr, yr, z], [ws, ys, z]]);
  const tint = [0.36, 0.4, 0.44];
  vb.glassQuad([gp[0][0], gp[0][3], gp[1][2], gp[1][1]], tint, 0.25);                                        // windscreen
  for (const s of [0, 1]) { const a = s ? 3 : 0, b = s ? 2 : 1; vb.glassQuad([gp[1][a], gp[2][a], gp[2][b], gp[1][b]], tint, 0.25); vb.glassQuad([gp[2][a], gp[3][a], gp[3][b], gp[2][b]], tint, 0.25); vb.glassQuad([gp[0][a], gp[1][a], gp[1][b], gp[0][a]], tint, 0.25); }
  vb.glassQuad([gp[3][1], gp[3][2], gp[4][2], gp[4][1]], tint, 0.25);                                        // rear window
  vFacetLoft(vb, [gp[1].slice(1, 3), gp[2].slice(1, 3), gp[3].slice(1, 3)], P);                              // the roof panel
  for (const s of [0, 3]) { const t = s ? 2 : 1; vb.tube([gp[0][s], gp[1][t], gp[2][t], gp[3][t], gp[4][t]], 0.022, 4, D); vb.tube([gp[0][s], gp[1][s], gp[2][s], gp[3][s], gp[4][s]], 0.018, 4, D); vb.tube([gp[2][s], gp[2][t]], 0.03, 4, D); }
  vb.tube([gp[1][1], gp[1][2]], 0.02, 4, D);
  // arch liners: black flared lips round each wheel under the shoulder
  for (const [z, r] of [[-1.35, 0.36], [1.32, 0.37]]) for (const s of [-1, 1]) {
    const arc = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * (0.08 + 0.84 * k / 8); arc.push([s * 0.97, 0.34 + Math.sin(a) * (r + 0.07), z - Math.cos(a) * (r + 0.07)]); }
    vb.tube(arc, 0.035, 5, D);
  }
  // light strips: a thin blade across the nose, a full-width bar at the tail
  for (const s of [-1, 1]) {
    vb.bbox([s * 0.55, 0.443, -2.32], [0.25, 0.042, 0.026], 0.02, D, [0, -s * 0.10, s * 0.08]);
    vb.box([s * 0.55, 0.45, -2.351], [0.21, 0.012, 0.012], { kind: VK.lamp, color: [1, 0.97, 0.92], emissive: 10 });
    vb.box([s * 0.73, 0.42, -2.353], [0.044, 0.009, 0.01], { kind: VK.lamp, color: [1, 0.53, 0.12], emissive: 2, detail: true });
    vb.bbox([s * 0.83, 0.23, 0.02], [0.085, 0.045, 0.88], 0.025, D);
  }
  vb.bbox([0, 0.68, 2.323], [0.82, 0.052, 0.028], 0.016, D);
  vb.box([0, 0.69, 2.357], [0.76, 0.016, 0.012], { kind: VK.lamp, color: [1, 0.08, 0.04], emissive: 3 });
  // a split intake low in the nose, side intakes behind the doors, a rear diffuser and a ducktail lip
  vb.box([0, 0.26, -2.31], [0.5, 0.06, 0.012], D);
  vb.bbox([0, 0.224, -2.31], [0.78, 0.029, 0.115], 0.02, D);
  for (const s of [-1, 1]) vb.box([s * 0.805, 0.4, 0.95], [0.012, 0.1, 0.32], D);
  for (let i = -3; i <= 3; i++) vb.box([i * 0.14, 0.2, 2.31], [0.012, 0.06, 0.08], { ...D, detail: true });
  vb.bbox([0, 0.763, 2.27], [0.76, 0.038, 0.115], 0.026, P, [-0.19, 0, 0]);
  for (const s of [-1, 1]) { vb.box([s * 0.22, 0.22, 2.36], [0.06, 0.04, 0.04], { kind: VK.exhaust }); vb.box([s * 0.82, 0.83, -0.25], [0.09, 0.04, 0.06], P); }   // pipes, mirrors
  vCarInterior(vb, 0.2, 0.25);
  vb.decal([0, 0.79, -1.3], [0, 1, 0.2], [0, 0, -1], [0.32, 0.32], 1);
  const wheels = [];
  for (const [x, z, steer, r] of [[-0.86, -1.35, 1, 0.34], [0.86, -1.35, 1, 0.34], [-0.87, 1.32, 0, 0.35], [0.87, 1.32, 0, 0.35]]) wheels.push({ x, y: r, z, r, w: 0.27, steer, drive: 1 });
  return { vb, wheels, wheelR: 0.35, wheelW: 0.27 };
};

// ---------------------------------------------------------------- pickup truck
VModels.pickup = () => {
  const vb = new VB(), P = { kind: VK.paint, py: -1 };
  const H = 0.55;
  const clad = { kind: VK.plain, color: [0.079, 0.086, 0.09], rough: 0.66 };
  const satin = { kind: VK.steel, color: [0.42, 0.43, 0.42], rough: 0.32 };
  vCarBody(vb, [[-2.55, 0.72, 0.2, 0.2, H + 0.45, 3], [-2.35, 0.9, 0.3, 0.26, H + 0.48, 3.4], [-1.0, 0.95, 0.36, 0.26, H + 0.5, 3.6], [0.1, 0.96, 0.36, 0.26, H + 0.5, 3.6]], P,
    [[-1.0, 0.88, H + 0.86, H + 0.9], [-0.6, 0.86, H + 0.86, H + 1.42], [0.05, 0.85, H + 0.86, H + 1.45], [0.12, 0.85, H + 0.86, H + 0.9]]);
  // the load bed with its tailgate
  for (const s of [-1, 1]) {
    vb.bbox([s * 0.91, H + 0.62, 1.3], [0.071, 0.38, 1.2], 0.048, P);
    vb.box([s * 0.91, H + 1.0, 1.32], [0.078, 0.029, 1.16], clad);
    vb.bbox([s * 0.93, H + 0.18, -0.25], [0.10, 0.067, 0.63], 0.044, clad);
    vb.box([s * 0.975, H + 0.238, -0.25], [0.045, 0.012, 0.57], { ...satin, detail: true });
    vb.bbox([s * 0.97, H + 1.02, -0.76], [0.105, 0.051, 0.087], 0.025, clad);
    vb.box([s * 0.95, H + 0.71, -0.32], [0.025, 0.018, 0.096], { ...satin, detail: true });
    vWheelFlare(vb, s * 0.89, 0.42, -1.6, 0.53, 0.20, clad);
    vWheelFlare(vb, s * 0.92, 0.42, 1.45, 0.53, 0.19, clad);
  }
  vb.box([0, H + 0.62, 2.48], [0.97, 0.38, 0.04], P); vb.box([0, H + 0.62, 0.12], [0.97, 0.38, 0.04], P);
  vb.box([0, H + 0.28, 1.3], [0.92, 0.03, 1.2], { kind: VK.steel, color: [0.25, 0.25, 0.24] });
  for (let i = 0; i < 6; i++) vb.box([-0.75 + i * 0.3, H + 0.32, 1.3], [0.03, 0.015, 1.18], { kind: VK.steel, color: [0.35, 0.35, 0.33], detail: true });
  vb.tube([[-0.85, H + 1.2, 0.18], [-0.85, H + 1.35, 0.25], [0.85, H + 1.35, 0.25], [0.85, H + 1.2, 0.18]], 0.035, 6, { kind: VK.steel, color: [0.15, 0.15, 0.15] });   // roll bar
  vCarLights(vb, H, -2.56, 2.525, 0.68, 0.47, true);
  vb.box([0, H + 0.42, -2.56], [0.7, 0.18, 0.02], { color: [0.08, 0.08, 0.08] }); for (let i = -3; i <= 3; i++) vb.box([i * 0.18, H + 0.42, -2.58], [0.05, 0.14, 0.01], { kind: VK.steel, color: [0.5, 0.5, 0.48], detail: true });
  vb.bbox([0, H + 0.13, -2.57], [0.94, 0.125, 0.13], 0.06, clad);
  vb.bbox([0, H + 0.09, -2.68], [0.52, 0.078, 0.08], 0.034, satin);
  vb.bbox([0, H + 0.16, 2.51], [0.95, 0.11, 0.16], 0.063, clad);
  vb.box([0, H + 0.255, 2.59], [0.57, 0.021, 0.086], satin);
  vb.bbox([0, H + 0.81, 2.53], [0.21, 0.047, 0.018], 0.012, clad);
  vCarInterior(vb, H, -0.3);
  const wheels = [];
  for (const [x, z, steer] of [[-0.9, -1.6, 1], [0.9, -1.6, 1], [-0.92, 1.45, 0], [0.92, 1.45, 0]]) wheels.push({ x, y: 0.42, z, r: 0.42, w: 0.3, steer, drive: 1 });
  return { vb, wheels, wheelR: 0.42, wheelW: 0.3 };
};

// ---------------------------------------------------------------- patrol interceptor: a long sedan in a two-tone invented livery with a light bar
VModels.interceptor = () => {
  const vb = new VB(), P = { kind: VK.paint, py: -1 };
  const H = 0.4;
  const guard = { kind: VK.plain, color: [0.062, 0.067, 0.074], rough: 0.55 };
  const metal = { kind: VK.steel, color: [0.31, 0.33, 0.35], rough: 0.34 };
  vCarBody(vb, [[-2.45, 0.6, 0.14, 0.14, H + 0.36, 2.6], [-2.25, 0.88, 0.26, 0.22, H + 0.38, 3.2], [-1.0, 0.94, 0.34, 0.24, H + 0.4, 3.6], [0.8, 0.95, 0.34, 0.24, H + 0.4, 3.6], [2.0, 0.92, 0.32, 0.22, H + 0.42, 3.4], [2.45, 0.72, 0.24, 0.16, H + 0.44, 2.8]], P,
    [[-0.95, 0.84, H + 0.72, H + 0.76], [-0.45, 0.82, H + 0.72, H + 1.16], [0.9, 0.8, H + 0.72, H + 1.18], [1.45, 0.78, H + 0.74, H + 0.84]]);
  // the livery: white doors with a bold stripe and a unit number
  for (const s of [-1, 1]) {
    vb.box([s * 0.955, H + 0.42, 0.0], [0.012, 0.24, 1.15], { kind: VK.plain, color: [0.92, 0.92, 0.9], rough: 0.3 });
    vb.box([s * 0.962, H + 0.3, 0.0], [0.012, 0.05, 2.0], { kind: VK.plain, color: [0.95, 0.75, 0.1], rough: 0.4 });
    vb.decal([s * 0.97, H + 0.48, 0.1], [s, 0, 0], [0, 1, 0], [0.5, 0.36], 100 + 17);
    vb.box([s * 0.966, H + 0.19, 0], [0.028, 0.04, 1.6], guard);
    vb.bbox([s * 0.928, H + 0.82, -0.78], [0.102, 0.042, 0.079], 0.021, guard);
    for (const z of [-0.28, 0.74]) vb.box([s * 0.97, H + 0.6, z], [0.016, 0.014, 0.086], { ...metal, detail: true });
  }
  vb.bbox([0, H + 0.148, -2.42], [0.80, 0.12, 0.10], 0.057, P);
  vb.bbox([0, H + 0.36, -2.45], [0.47, 0.138, 0.033], 0.025, guard);
  for (const y of [0.32, 0.39, 0.46]) vb.box([0, H + y, -2.489], [0.34, 0.012, 0.009], { ...metal, detail: true });
  for (const s of [-1, 1]) vb.tube([[s * 0.35, H + 0.12, -2.46], [s * 0.35, H + 0.20, -2.6], [s * 0.35, H + 0.42, -2.6], [s * 0.35, H + 0.48, -2.49]], 0.043, 5, guard);
  vb.tube([[-0.36, H + 0.35, -2.62], [0.36, H + 0.35, -2.62]], 0.026, 5, guard);
  vb.bbox([0, H + 0.2, 2.43], [0.75, 0.078, 0.079], 0.048, guard);
  vb.bbox([0, H + 0.67, 2.33], [0.62, 0.028, 0.15], 0.024, P);
  vCarLights(vb, H, -2.44, 2.47, 0.62, 0.42);
  vCarInterior(vb, H, -0.3);
  vb.box([0, H + 0.62, -0.1], [0.12, 0.08, 0.2], { kind: VK.interior });                                    // radio
  const bar = new VB();                                                                                    // the light bar on the roof
  bar.bbox([0, 0, 0], [0.62, 0.06, 0.14], 0.03, { color: [0.1, 0.1, 0.1] });
  bar.box([-0.32, 0.03, 0], [0.26, 0.05, 0.12], { kind: VK.lamp, color: [0.2, 0.45, 1], emissive: 0.5 });
  bar.box([0.32, 0.03, 0], [0.26, 0.05, 0.12], { kind: VK.lamp, color: [1, 0.25, 0.1], emissive: 0.5 });
  bar.bbox([0, 0.047, 0], [0.65, 0.026, 0.135], 0.021, guard);
  for (const x of [-0.5, 0.5]) bar.box([x, -0.071, 0], [0.071, 0.038, 0.082], guard);
  const wheels = [];
  for (const [x, z, steer] of [[-0.86, -1.45, 1], [0.86, -1.45, 1], [-0.86, 1.5, 0], [0.86, 1.5, 0]]) wheels.push({ x, y: 0.38, z, r: 0.38, w: 0.26, steer, drive: 1 });
  return { vb, wheels, wheelR: 0.38, wheelW: 0.26, parts: { lightbar: { vb: bar, at: [0, H + 1.22, 0.25] } } };
};
// the light bar flashes while the siren is on (L toggles it like the lamps)
const V_BAR_BLUE = [0.25, 0.45, 1], V_BAR_RED = [1, 0.3, 0.12];
function vLightbar(v, dt) {
  const n = v.nodes.lightbar; if (!n) return;
  const on = !!v.lamps && !v.dead;
  v.state.flash = (v.state.flash || 0) + dt * 6;
  const ph = Math.floor(v.state.flash) % 2;
  if (!v._bar) v._bar = { list: [], l: { x: 0, y: 0, z: 0, color: [1, 1, 1], power: 3, radius: 12, type: 1, held: true, flicker: 1 } };
  const L = v._bar.l, list = v._bar.list;
  list.length = 0; v.lightList = list;
  if (on) { const p = v.toWorld(vT().set(ph ? -0.32 : 0.32, 1.7, 0.25), vT()); L.x = p.x; L.y = p.y; L.z = p.z; L.color = ph ? V_BAR_BLUE : V_BAR_RED; list.push(L); }
}

// ---------------------------------------------------------------- fire engine
VModels.firetruck = () => {
  const vb = new VB(), P = { kind: VK.paint, py: 1.0 };
  const H = 0.7;
  const trim = { kind: VK.plain, color: [0.071, 0.077, 0.079], rough: 0.64 };
  const alloy = { kind: VK.steel, color: [0.65, 0.66, 0.64], rough: 0.34 };
  vb.bbox([0, H + 0.66, -2.7], [1.15, 0.55, 0.86], 0.117, P);
  vGlazedCab(vb, [1.08, H + 1.19, -3.56, -1.89], [1.01, H + 1.98, -3.38, -1.94], P, trim, [0.45, 0.5, 0.52]);
  vb.bbox([0, H + 2.025, -3.36], [1.04, 0.048, 0.17], 0.04, trim);
  vb.bbox([0, H + 0.85, 1.0], [1.18, 0.75, 2.85], 0.08, P);                                              // equipment body
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { vb.box([s * 1.19, H + 0.85, -1.2 + i * 1.3], [0.012, 0.6, 0.58], { kind: VK.steel, color: [0.75, 0.75, 0.72], rough: 0.35 }); vb.box([s * 1.2, H + 0.85, -1.2 + i * 1.3], [0.01, 0.03, 0.4], { kind: VK.steel, color: [0.3, 0.3, 0.3], detail: true }); }
  for (const s of [-1, 1]) { vb.box([s * 1.2, H + 0.25, -0.3], [0.015, 0.06, 3.6], { kind: VK.plain, color: [0.95, 0.9, 0.2], rough: 0.4 }); vb.decal([s * 1.2, H + 1.0, -2.7], [s, 0, 0], [0, 1, 0], [0.6, 0.6], 1); }
  vb.bbox([0, H + 0.63, -3.55], [0.84, 0.24, 0.054], 0.04, alloy);
  vb.box([0, H + 0.63, -3.607], [0.71, 0.17, 0.012], trim);
  for (let i = -2; i <= 2; i++) vb.box([0, H + 0.63 + i * 0.056, -3.621], [0.68, 0.008, 0.008], { ...alloy, detail: true });
  vb.bbox([0, H + 0.17, -3.57], [1.15, 0.11, 0.15], 0.065, alloy);
  vb.bbox([0, H + 0.13, 3.8], [1.15, 0.085, 0.20], 0.052, trim);
  vCarLights(vb, H, -3.615, 3.875, 0.91, 0.39, true);
  for (const s of [-1, 1]) {
    vWheelFlare(vb, s * 1.06, 0.55, -2.7, 0.68, 0.17, trim);
    for (const z of [1.4, 2.7]) vWheelFlare(vb, s * 1.10, 0.55, z, 0.605, 0.15, trim);
    vb.bbox([s * 1.13, H + 0.13, -2.0], [0.13, 0.063, 0.34], 0.043, alloy);
    vb.tube([[s * 1.12, H + 1.12, -3.35], [s * 1.30, H + 1.17, -3.36], [s * 1.33, H + 1.51, -3.33]], 0.024, 5, trim);
    vb.bbox([s * 1.34, H + 1.48, -3.32], [0.058, 0.12, 0.067], 0.04, trim);
    vb.box([s * 0.68, H + 2.06, -3.48], [0.23, 0.035, 0.076], { kind: VK.lamp, color: s < 0 ? [1, 0.2, 0.1] : [1, 0.85, 0.2], emissive: 2 });
    vb.box([s * 1.05, H + 1.605, 1.02], [0.082, 0.027, 2.56], alloy);
  }
  // the turntable ladder over the body
  vb.cyl([0, H + 1.72, 2.6], 0.55, 0.15, 14, { kind: VK.steel, color: [0.6, 0.6, 0.58] }, [Math.PI / 2, 0, 0]);
  vb.bbox([0, H + 1.985, 2.60], [0.39, 0.15, 0.34], 0.07, alloy);
  for (const s of [-1, 1]) vb.box([s * 0.35, H + 2.16, 0.2], [0.04, 0.06, 2.8], alloy);
  for (let i = 0; i < 14; i++) vb.box([0, H + 2.16, -2.4 + i * 0.4], [0.35, 0.02, 0.02], { ...alloy, detail: true });
  vb.lathe([[0.18, 0], [0.2, 0.3]], 12, { kind: VK.steel, color: [0.8, 0.7, 0.3] }, [0, H + 2.28, -2.5], [Math.PI, 0, 0]);   // monitor nozzle
  vCarInterior(vb, H + 0.45, -3.0, -0.5);
  const wheels = [];
  for (const [x, z, steer] of [[-1.0, -2.7, 1], [1.0, -2.7, 1], [-1.0, 1.4, 0], [1.0, 1.4, 0], [-1.0, 2.7, 0], [1.0, 2.7, 0]]) wheels.push({ x, y: 0.55, z, r: 0.55, w: 0.34, steer, drive: 1 });
  return { vb, wheels, wheelR: 0.55, wheelW: 0.34 };
};

// ---------------------------------------------------------------- stealth fighter: a faceted wing body of our own design
// lofted from chined sections: sharp side chines, flat facets above and below, a raised spine for the cockpit
VModels.stealth = () => {
  const vb = new VB(), P = { kind: VK.paint, py: 2.2 };
  const cy = 1.7;
  const chine = (z, w, ht, hb, spine) => { const c = Math.min(spine, w * 0.55); return [[w, cy, z], [c, cy + ht, z], [c * 0.35, cy + ht + 0.1, z], [-c * 0.35, cy + ht + 0.1, z], [-c, cy + ht, z], [-w, cy, z], [-c, cy - hb, z], [c, cy - hb, z]]; };
  vb.rings([chine(-7.5, 0.04, 0.03, 0.02, 0.1), chine(-6.2, 0.55, 0.28, 0.16, 0.5), chine(-4.0, 1.25, 0.55, 0.3, 0.9), chine(-1.5, 3.0, 0.62, 0.34, 1.1), chine(1.0, 5.0, 0.5, 0.3, 1.1), chine(2.6, 6.2, 0.38, 0.22, 1.0), chine(3.0, 2.6, 0.3, 0.2, 1.0), chine(3.6, 1.4, 0.22, 0.14, 0.9)], P);
  for (const s of [-1, 1]) {
    // canted twin tails
    surf(vb, { root: [s * 1.5, cy + 0.4, 1.4], dir: [s * 0.55, 1, 0], span: 1.9, rc: 2.2, tc: 1.0, sweep: 0.8, t: 0.05, th: [1, -0.55 * s, 0], n: 2 }, P);
    vb.decal([s * 3.6, cy + 0.33, 1.3], [s * 0.05, 1, 0], [0, 0, -1], [0.8, 0.8], 1);
    // intakes on the chines, shrouded from below
    vb.box([s * 1.25, cy + 0.15, -2.6], [0.28, 0.13, 0.02], { kind: VK.exhaust });
  }
  vb.box([0, cy + 0.2, 3.62], [0.9, 0.08, 0.04], { kind: VK.exhaust });
  // a single gold tinted canopy faired into the spine
  const hood = [];
  for (let i = 0; i <= 5; i++) { const z = lerp(-5.2, -2.6, i / 5), k = 1 - Math.pow(Math.abs((z + 3.9) / 1.3), 2); const ring = []; for (let j = 0; j <= 8; j++) { const a = (j / 8) * Math.PI; ring.push([Math.cos(a) * 0.48, cy + 0.42 + Math.sin(a) * Math.max(0.04, 0.48 * k), z]); } hood.push(ring); }
  vb.glassRings(hood, [0.95, 0.88, 0.62], 0.1, [false, false], true);
  cockpitModel(vb, { at: [0, cy - 0.05, -3.6], w: 0.4, panelY: cy + 0.3, panelZ: -4.35, vmax: 2000, sight: true, horizon: true, gauges: [['speed', 2000], ['alt', 3000], ['thr', 1], ['climb', 80], ['fuel', 1], ['hp', 1]] });
  const gear = new VB();
  for (const s of [-1, 1]) gearLeg(gear, s * 1.8, 0.8, 1.45, 0.38, 0.2);
  gearLeg(gear, 0, -4.6, 1.45, 0.3, 0.14);
  return { vb, gear: [{ x: -1.8, y: 0.38, z: 0.8, r: 0.38 }, { x: 1.8, y: 0.38, z: 0.8, r: 0.38 }, { x: 0, y: 0.3, z: -4.6, r: 0.3, steer: 1 }], parts: { gear: { vb: gear, at: [0, 0, 0] } } };
};

// ---------------------------------------------------------------- gunship: the transport airframe with a side battery
VModels.gunship = () => {
  const m = VModels.transport(), vb = m.vb;
  const G = { kind: VK.steel, color: [0.2, 0.2, 0.19] };
  // barrels point out of the left side (local -X), the way a gunship circles its target in a left bank
  const barrel = (c, len, r) => vb.lathe([[r * 1.3, 0], [r * 1.1, len * 0.5], [r, len], [r * 1.35, len + 0.02], [r * 1.35, len + 0.2], [r * 0.7, len + 0.2]], 12, G, c, [0, -Math.PI / 2, 0]);
  for (const z of [-2.0, 0.5]) { barrel([-1.35, 1.85, z], 1.2, 0.07); vb.bbox([-1.3, 1.85, z], [0.12, 0.2, 0.3], 0.04, G); }
  barrel([-1.35, 1.9, -1.0], 1.35, 0.13);
  vb.bbox([-1.3, 1.9, -1.0], [0.18, 0.3, 0.4], 0.05, G);
  return m;
};

// ---------------------------------------------------------------- hovercraft: a skirted hull on a cushion, twin ducted fans
VModels.hovercraft = () => {
  const vb = new VB(), P = { kind: VK.paint, py: 0.9 };
  const skirt = { kind: VK.plain, color: [0.08, 0.08, 0.08], rough: 0.85, layer: LAYER.leather };
  vb.rings([sect(-3.6, 1.2, 0.35, 0.45, 0.5, 18, 2.2), sect(-3.0, 1.75, 0.4, 0.5, 0.5, 18, 2.6), sect(2.6, 1.8, 0.4, 0.5, 0.5, 18, 2.6), sect(3.2, 1.6, 0.35, 0.45, 0.5, 18, 2.4)], skirt);
  vb.bbox([0, 1.05, 0], [1.6, 0.18, 3.1], 0.12, P);
  vb.bbox([0, 1.6, -0.9], [0.95, 0.45, 1.2], 0.18, P);                                                     // cabin
  vb.glassQuad([[-0.85, 1.45, -2.11], [0.85, 1.45, -2.11], [0.8, 1.95, -1.9], [-0.8, 1.95, -1.9]], [0.5, 0.55, 0.6], 0.25);
  for (const s of [-1, 1]) vb.glassQuad([[s * 0.96, 1.5, -1.8], [s * 0.96, 1.5, -0.3], [s * 0.96, 1.9, -0.3], [s * 0.96, 1.9, -1.8]], [0.5, 0.55, 0.6], 0.25);
  vb.decal([0.96, 1.6, 0.4], [1, 0, 0], [0, 1, 0], [0.5, 0.5], 1); vb.decal([-0.96, 1.6, 0.4], [-1, 0, 0], [0, 1, 0], [0.5, 0.5], 1);
  for (const s of [-1, 1]) {
    vb.lathe([[0.95, -0.25], [1.0, -0.2], [1.0, 0.25], [0.95, 0.3]], 20, P, [s * 0.95, 2.05, 2.4]);           // fan ducts
    vb.box([s * 0.95, 2.05, 2.75], [0.04, 0.9, 0.3], P);                                                     // rudder vanes
    vb.tube([[s * 0.95, 1.15, 2.4], [s * 0.95, 1.2, 2.4]], 0.1, 6, { kind: VK.steel, color: [0.3, 0.3, 0.3] });
  }
  cockpitModel(vb, { at: [-0.4, 1.15, -1.3], w: 0.7, panelY: 1.55, panelZ: -1.85, vmax: 140, gauges: [['speed', 140], ['rpm', 1], ['fuel', 1]] });
  const fans = {}; let i = 0;
  for (const s of [-1, 1]) { const f = new VB(); propModel(f, 5, 0.9, 0.25, { color: [0.2, 0.2, 0.2] }); fans['prop' + i++] = { vb: f, at: [s * 0.95, 2.05, 2.35] }; }
  return { vb, parts: fans, hoverPts: [[-1.4, -2.6], [1.4, -2.6], [-1.4, 2.4], [1.4, 2.4]] };
};

// ---------------------------------------------------------------- lunar hover tank
VModels.hovertank = () => {
  const vb = new VB(), P = { kind: VK.paint, py: 1.4 };
  const tr = (z, w, y0, h) => [[-w, y0, z], [w, y0, z], [w * 0.85, y0 + h, z], [-w * 0.85, y0 + h, z]];
  vb.rings([tr(-3.4, 0.9, 0.7, 0.35), tr(-2.6, 1.7, 0.55, 0.7), tr(2.5, 1.75, 0.55, 0.75), tr(3.2, 1.4, 0.65, 0.55)], P);
  for (const s of [-1, 1]) for (const z of [-2.0, 2.0]) {                                                    // four lift pods glowing underneath
    vb.lathe([[0.55, 0], [0.6, 0.25], [0.45, 0.35]], 16, { kind: VK.steel, color: [0.35, 0.36, 0.38] }, [s * 1.5, 0.55, z], [Math.PI / 2, 0, 0]);
    vb.lathe([[0.42, 0.01], [0.001, 0.02]], 16, { kind: VK.lamp, color: [0.4, 0.75, 1], emissive: 6 }, [s * 1.5, 0.55, z], [Math.PI / 2, 0, 0]);
  }
  for (const s of [-1, 1]) { vb.decal([s * 1.62, 0.95, 0.5], [s, 0.2, 0], [0, 1, 0], [0.6, 0.6], 1); vb.box([s * 1.55, 1.15, 0], [0.12, 0.08, 2.0], { kind: VK.plain, color: [0.86, 0.62, 0.22], metal: 1, rough: 0.28 }); }
  const tur = new VB();
  tur.rings([tr(-1.6, 0.5, 0, 0.45), tr(-0.9, 1.05, 0, 0.55), tr(1.0, 1.1, 0, 0.55), tr(1.5, 0.9, 0, 0.45)], P);
  tur.bbox([0.6, 0.65, 0.2], [0.18, 0.12, 0.2], 0.04, P); tur.box([0.6, 0.67, -0.01], [0.13, 0.07, 0.02], { kind: VK.darkglass });
  const gun = new VB(); gun.bbox([0, 0, 0], [0.3, 0.22, 0.2], 0.05, P);
  for (const s of [-1, 1]) { gun.box([s * 0.12, 0, -1.5], [0.04, 0.09, 1.4], { kind: VK.steel, color: [0.25, 0.26, 0.28] }); gun.box([s * 0.12, 0, -2.9], [0.05, 0.1, 0.05], { kind: VK.lamp, color: [0.4, 0.75, 1], emissive: 4 }); }
  return { vb, parts: { turret: { vb: tur, at: [0, 1.25, 0.1] }, gun: { vb: gun, at: [0, 0.3, -1.5], parent: 'turret' } }, hoverPts: [[-1.5, -2.0], [1.5, -2.0], [-1.5, 2.0], [1.5, 2.0]] };
};

// ---------------------------------------------------------------- physics: hover (a cushion or lift pods over land and water)
// the top of the solid ground below a point, looking from 2.5 above to 6 below (no allocation)
function vHoverGround(world, x, y, z) {
  for (let by = Math.floor(y + 2.5); by > y - 6; by--) if (solidAt(world, x, by + 0.5, z)) return by + 1;
  return -1e9;
}
// ---------------------------------------------------------------- physics: hover (a cushion or lift pods over land and water)
VPhys.hover = {
  init(v) { v.state.prop = 0; v.state.lift = 0; },
  controls(v, c) { const ctl = v.ctl; ctl.fw = c.fw; ctl.st = c.st; ctl.boost = c.boost; ctl.up = c.up; },
  step(v, h, world) {
    const d = v.def, st = v.state, c = v.ctl, g = 9.81 * VEH.gravityScale;
    const live = !!v.driver && !v.dead;
    st.lift += ((live || v.age < 1 ? 1 : 0) - st.lift) * (1 - Math.exp(-h * 1.5));
    const up = v.up(_v1), fwd = v.fwd(_v2);
    const pts = d.hoverPts || [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    // each pod holds its corner at the hover height over the ground or water below it (looking a little ahead)
    let n = 0;
    for (const [px, pz] of pts) {
      const P = v.toWorld(vT().set(px, 0.5, pz), vT());
      const ahead = vT().copy(P).addScaledVector(v.vel, 0.25); ahead.y = P.y;
      let gh = -1e9;
      for (let q = 0; q < 2; q++) {
        const Q = q ? ahead : P;
        gh = Math.max(gh, vHoverGround(world, Q.x, Q.y, Q.z));
        const wsur = waterSurface(world, Q.x, Q.z, Q.y + 1, U.uTime.value);
        if (wsur !== null) gh = Math.max(gh, wsur);
      }
      if (gh < -1e8) continue;
      n++;
      const err = gh + d.hoverH - P.y, vp = v.pointVel(P, vT());
      const F = Math.max(0, (v.mass / pts.length) * (g + err * 18 - vp.y * 6)) * st.lift;
      v.addForceAt(vT().set(0, Math.min(F, v.mass * g * 1.5), 0), P);
    }
    v.onGround = n > 0;
    // keep level, turn on the rudder or fans, push along the heading, skate with little side grip
    v.addTorque(vT().crossVectors(up, VUP).multiplyScalar(5 / v.invI.x));
    v.addTorque(vT().copy(v.angVel).multiplyScalar(-1.5 / v.invI.y));
    const yawRate = v.angVel.y, want = -(c.st || 0) * (d.turnRate || 1.6);
    v.addTorque(vT().set(0, (want - yawRate) * 4 / v.invI.y, 0));
    const fh = vT().set(fwd.x, 0, fwd.z).normalize();
    const thr = live ? (c.fw || 0) * (c.fw < 0 ? 0.5 : 1) * (c.boost ? 1.15 : 1) : 0;
    v.addForce(vT().copy(fh).multiplyScalar(d.power * thr * clamp(v.health / v.maxHealth / 0.3, 0.4, 1)));
    const rh = vT().set(-fh.z, 0, fh.x), vs = v.vel.dot(rh), vf = v.vel.dot(fh);
    v.addForce(vT().copy(rh).multiplyScalar(-vs * v.mass * (d.sideGrip || 0.8)));
    v.addForce(vT().copy(fh).multiplyScalar(-vf * Math.abs(vf) * d.power / (d.vmax * d.vmax)));
    v.vel.y *= Math.exp(-h * 0.5);
    v.throttleState = Math.abs(thr); v.rpm = live ? 0.3 + Math.abs(thr) * 0.7 : st.lift * 0.2; v.load = Math.abs(thr);
  },
  visual(v, dt, world) {
    const st = v.state, N = v.nodes;
    st.prop += v.rpm * dt * 50;
    for (let i = 0; i < 2; i++) if (N['prop' + i]) for (const k of ['g', 's']) N['prop' + i][k].rotation.z = st.prop * (i ? -1 : 1);
    if (!v.lodFar && st.lift > 0.5 && Math.random() < dt * 14) {
      const pts = v.def.hoverPts; const [px, pz] = pts[Math.floor(Math.random() * pts.length)];
      const P = v.toWorld(vT().set(px * 1.1, 0, pz), vT());
      const wsur = waterSurface(world, P.x, P.z, P.y + 1, U.uTime.value);
      const l = v.look.light;
      Effects.parts.push({ type: 0, p: V3(P.x, (wsur !== null ? wsur : P.y - v.def.hoverH + 0.3) + 0.1, P.z), v: V3((Math.random() - 0.5) * 4, 0.6, (Math.random() - 0.5) * 4), s: 0.3, grow: 1.2, c: Effects.litColor(wsur !== null ? [0.85, 0.88, 0.9] : [0.55, 0.5, 0.45], [l.x, l.y, l.z, l.w]), a: 0.35, life: 1.2, age: 0, rot: Math.random() * 6, g: -0.2 });
    }
    v.shakeEngine = v.driver === 'player' ? 0.3 : 0;
  },
  hudInfo(v) { return 'W S thrust · A D turn · glides over land and water'; },
  hints() { return [['W S', 'thrust'], ['A D', 'turn'], ['', 'skims land and water alike']]; },
};

// ---------------------------------------------------------------- dune buggy: a tube frame on huge tyres, open seats, engine out back
VModels.buggy = () => {
  const vb = new VB(), P = { kind: VK.paint, py: -1 }, T = { kind: VK.steel, color: [0.12, 0.12, 0.12], rough: 0.45 };
  const H = 0.62;
  // floor pan and the low nose panel (painted fibreglass)
  vb.box([0, H, 0.05], [0.62, 0.05, 1.25], { kind: VK.steel, color: [0.22, 0.22, 0.21] });
  vb.rings([sect(-1.95, 0.2, 0.08, 0.06, H + 0.18, 10, 2.2), sect(-1.6, 0.55, 0.18, 0.1, H + 0.2, 12, 2.6), sect(-0.85, 0.66, 0.3, 0.12, H + 0.24, 12, 2.8), sect(-0.55, 0.66, 0.32, 0.12, H + 0.26, 12, 2.8)], { kind: VK.paint, py: 0.6 });
  // the tube frame: side rails, a roll cage over the seats, a rear frame round the engine
  const tube = (pts) => vb.tube(pts, 0.045, 6, T);
  for (const s of [-1, 1]) {
    tube([[s * 0.62, H + 0.05, -1.4], [s * 0.66, H + 0.12, -0.5], [s * 0.66, H + 0.12, 1.0], [s * 0.6, H + 0.2, 1.75]]);
    tube([[s * 0.5, H + 0.45, -0.7], [s * 0.56, H + 1.45, 0.05], [s * 0.56, H + 1.45, 0.55], [s * 0.6, H + 0.2, 1.3]]);   // the cage
    tube([[s * 0.66, H + 0.12, 0.6], [s * 0.56, H + 1.45, 0.55]]);
    tube([[s * 0.6, H + 0.2, 1.75], [s * 0.55, H + 0.85, 1.5], [s * 0.56, H + 1.45, 0.55]]);
    tube([[s * 0.62, H + 0.05, -1.4], [s * 0.85, H + 0.0, -1.25]]);                                  // front suspension arms
    tube([[s * 0.6, H + 0.15, 1.2], [s * 0.88, H + 0.05, 1.05]]);
    vWheelFlare(vb, s * 0.68, 0.50, -1.3, 0.62, 0.46, P);
    vWheelFlare(vb, s * 0.68, 0.60, 1.1, 0.72, 0.53, P);
    vb.bbox([s * 0.62, H + 0.17, 0.03], [0.085, 0.08, 0.70], 0.048, P);
    vb.box([s * 0.68, H + 0.19, 0.04], [0.033, 0.024, 0.53], { ...T, detail: true });
  }
  tube([[-0.56, H + 1.45, 0.05], [0.56, H + 1.45, 0.05]]); tube([[-0.56, H + 1.45, 0.55], [0.56, H + 1.45, 0.55]]);
  tube([[-0.62, H + 0.05, -1.45], [0.62, H + 0.05, -1.45]]); tube([[-0.5, H + 0.45, -0.7], [0.5, H + 0.45, -0.7]]);
  tube([[-0.55, H + 0.85, 1.5], [0.55, H + 0.85, 1.5]]);
  // a light bar on the cage, a bumper bar at the nose
  vb.box([0, H + 1.5, 0.05], [0.5, 0.06, 0.06], { color: [0.08, 0.08, 0.08] });
  for (let i = -2; i <= 2; i++) vb.box([i * 0.2, H + 1.5, -0.02], [0.07, 0.045, 0.02], { kind: VK.lamp, color: [1, 0.95, 0.85], emissive: 1.5 });
  tube([[-0.5, H + 0.15, -2.0], [-0.55, H + 0.32, -1.85], [0.55, H + 0.32, -1.85], [0.5, H + 0.15, -2.0]]);
  // two bucket seats with harnesses, a small wheel and dials
  for (const s of [-1, 1]) {
    vb.bbox([s * 0.33, H + 0.2, 0.25], [0.22, 0.08, 0.24], 0.04, { layer: LAYER.leather, color: [0.12, 0.12, 0.12], kind: VK.plain });
    vb.bbox([s * 0.33, H + 0.55, 0.5], [0.22, 0.32, 0.06], 0.04, { layer: LAYER.leather, color: [0.12, 0.12, 0.12], kind: VK.plain });
    for (const k of [-1, 1]) vb.box([s * 0.33 + k * 0.08, H + 0.55, 0.44], [0.025, 0.3, 0.01], { color: [0.75, 0.15, 0.08], detail: true });
  }
  vb.lathe([[0.15, 0], [0.165, 0.025]], 14, { color: [0.08, 0.08, 0.08], rough: 0.6 }, [-0.33, H + 0.62, -0.32], [0.9, 0, 0]);
  vb.box([0, H + 0.5, -0.5], [0.5, 0.05, 0.12], { kind: VK.interior });
  vb.gauge([-0.2, H + 0.53, -0.4], [0, 0.6, 1], [0, 1, 0], 0.04, 0, 'speed', 160); vb.gauge([0.0, H + 0.53, -0.4], [0, 0.6, 1], [0, 1, 0], 0.035, 3, 'rpm', 1);
  // the engine out back: a block, finned heads and two upswept pipes
  vb.bbox([0, H + 0.4, 1.35], [0.38, 0.28, 0.32], 0.06, { kind: VK.steel, color: [0.32, 0.32, 0.3] });
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) vb.box([s * 0.42, H + 0.35 + i * 0.08, 1.35], [0.06, 0.012, 0.26], { kind: VK.steel, color: [0.45, 0.45, 0.43], detail: true }); vb.tube([[s * 0.2, H + 0.3, 1.6], [s * 0.25, H + 0.45, 1.85], [s * 0.28, H + 1.0, 1.95]], 0.05, 8, { kind: VK.exhaust }); }
  vb.box([0, H + 0.78, 1.3], [0.22, 0.1, 0.18], { color: [0.08, 0.08, 0.08] });                       // air filter
  // a spare tyre strapped behind the seats
  vb.lathe([[0.3, -0.12], [0.36, -0.1], [0.36, 0.1], [0.3, 0.12]], 14, { kind: VK.tyre, py: 1 }, [0, H + 0.95, 0.95], [-0.5, 0, 0]);
  for (const s of [-1, 1]) vb.decal([s * 0.67, H + 0.28, -1.0], [s, 0, 0], [0, 1, 0], [0.45, 0.45], 100 + 7);
  const wheels = [];
  // huge tyres: wide paddles at the back, slimmer steering tyres at the front
  for (const [x, z, steer, r, w] of [[-0.98, -1.3, 1, 0.5, 0.32], [0.98, -1.3, 1, 0.5, 0.32], [-1.02, 1.1, 0, 0.6, 0.46], [1.02, 1.1, 0, 0.6, 0.46]]) wheels.push({ x, y: r, z, r, w, steer, drive: z > 0 ? 1 : 0 });
  return { vb, wheels, wheelR: 0.6, wheelW: 0.46 };
};

// ---------------------------------------------------------------- definitions
VEH.define('sportscar', { name: 'Vela sports coupe', blurb: 'very fast, grippy', model: VModels.sportscar, phys: 'wheeled', mass: 1350, health: 300, susp: 0.16, power: 15000, vmax: 52, steer: 0.55, drag: 0.55, antiRoll: 3.2, grip: 1.6, ram: 1, ramSpeed: 4, sound: 'piston', idleHz: 38, topHz: 170, exhaust: [0.35, 0.48, 2.42], engine: [0, 0.8, 1.6], lampPos: [0, 0.8, -2.3], paint: [[0.75, 0.08, 0.06], [0.75, 0.08, 0.06], [0.75, 0.08, 0.06]], wear: 0.05, dirt: 0.08, clearance: 0.3, gears: 6, closed: true,
  seats: [{ role: 'driver', eye: [-0.36, 1.06, 0.48] }, { role: 'passenger', eye: [0.36, 1.06, 0.48] }], cam: { dist: 6.5, height: 1.8 } });
VEH.define('pickup', { name: 'Rook pickup', blurb: 'tough, rides two in the bed', model: VModels.pickup, phys: 'wheeled', mass: 2100, health: 480, susp: 0.27, power: 11000, vmax: 34, steer: 0.58, drag: 0.85, antiRoll: 2.4, grip: 1.3, ram: 2, ramSpeed: 3, sound: 'piston', idleHz: 24, topHz: 100, exhaust: [0.6, 0.45, 2.55], engine: [0, 1.1, -1.8], lampPos: [0, 1.0, -2.55], paint: [[0.2, 0.32, 0.45], [0.2, 0.32, 0.45], [0.2, 0.32, 0.45]], wear: 0.2, dirt: 0.3, clearance: 0.55, gears: 5, closed: true,
  seats: [{ role: 'driver', eye: [-0.38, 1.66, -0.25] }, { role: 'passenger', eye: [0.38, 1.66, -0.25] }, { role: 'bed', eye: [-0.5, 2.2, 1.3], figure: [-0.5, 1.15, 1.3], figureYaw: -Math.PI / 2 }, { role: 'bed', eye: [0.5, 2.2, 1.3], figure: [0.5, 1.15, 1.3], figureYaw: Math.PI / 2 }],
  cam: { dist: 7, height: 2.2 } });
VEH.define('interceptor', { name: 'Sentinel patrol interceptor', blurb: 'fast, light bar on L', model: VModels.interceptor, phys: 'wheeled', mass: 1700, health: 420, armor: 0.9, susp: 0.2, power: 13500, vmax: 46, steer: 0.56, drag: 0.65, antiRoll: 2.8, grip: 1.45, ram: 2, ramSpeed: 3, sound: 'piston', idleHz: 30, topHz: 140, exhaust: [0.4, 0.5, 2.46], engine: [0, 0.9, -1.8], lampPos: [0, 0.9, -2.45], paint: [[0.08, 0.1, 0.16], [0.08, 0.1, 0.16], [0.08, 0.1, 0.16]], wear: 0.1, dirt: 0.15, clearance: 0.4, gears: 6, closed: true, anim: vLightbar,
  seats: [{ role: 'driver', eye: [-0.38, 1.3, -0.2] }, { role: 'passenger', eye: [0.38, 1.3, -0.2] }, { role: 'passenger', eye: [0, 1.3, 0.9] }], cam: { dist: 7, height: 1.9 } });
VEH.define('firetruck', { name: 'Ember fire engine', blurb: 'big, heavy, a turntable ladder', model: VModels.firetruck, phys: 'wheeled', mass: 11000, health: 1200, susp: 0.32, power: 52000, vmax: 26, steer: 0.5, drag: 1.8, antiRoll: 2.6, grip: 1.3, ram: 3, ramSpeed: 2.5, sound: 'piston', idleHz: 16, topHz: 66, loud: 1.4, exhaust: [1.1, 0.6, -1.8], engine: [0, 1.5, -2.6], lampPos: [0, 1.4, -3.6], paint: [[0.72, 0.06, 0.04], [0.72, 0.06, 0.04], [0.72, 0.06, 0.04]], wear: 0.15, dirt: 0.2, clearance: 0.8, gears: 5, closed: true,
  seats: [{ role: 'driver', eye: [-0.5, 2.55, -3.0] }, { role: 'officer', eye: [0.5, 2.55, -3.0] }, { role: 'crew', eye: [-0.5, 2.55, -2.2] }, { role: 'crew', eye: [0.5, 2.55, -2.2] }], cam: { dist: 11, height: 3.2 } });
VEH.define('gunship', { name: 'Pelican gunship', blurb: 'circles and fires broadside', model: VModels.gunship, phys: 'plane', mass: 9500, health: 1800, armor: 0.75, com: [0, 2.3, -1.1], inertia: [1.6e5, 2.2e5, 1.5e5], wingArea: 125, span: 24, cl0: 0.4, cla: 5.0, stall: 0.26, cd0: 0.024, k: 0.045, thrust: 78000, vmax: 105, rates: [1.6, 0.6, 1.8], stab: [6, 3], side: 0.5, counterProps: true, sound: 'bomber', idleHz: 17, topHz: 54, hearDist: 600, loud: 1.5, engine: [4.0, 3.1, -3.0], paint: [[0.22, 0.24, 0.26], [0.2, 0.22, 0.24], [0.18, 0.2, 0.22]], wear: 0.35, dirt: 0.25, crashDamage: 6, wreckPower: 3, closed: true, bellyFriction: 0.4, gearSusp: 0.45,
  seats: [{ role: 'pilot', eye: [-0.45, 2.85, -6.6], figure: [-0.45, 2.2, -6.55], camDist: 28, weapons: [{ name: 'side', label: 'broadside cannon', kind: 'shell', rate: 4, speed: 600, dmg: 60, power: 0.8, spread: 0.01, muzzles: [[-2.75, 1.85, -2.0], [-2.75, 1.85, 0.5]], caliber: 2, dir: [-0.97, -0.24, 0], aimCone: 0.5 }] },
    { role: 'gunner', eye: [-1.55, 2.5, -0.4], camDist: 28, aimCam: true, weapons: [{ name: 'howitzer', label: 'side howitzer', kind: 'shell', rate: 0.5, speed: 400, dmg: 300, power: 2.4, muzzles: [[-2.9, 1.9, -1.0]], caliber: 4, dir: [-0.97, -0.24, 0], aimCone: 0.6 }] }],
  cam: { dist: 28, height: 6, pivotY: 2.4 } });
VEH.define('stealth', { name: 'Wraith stealth fighter', blurb: 'very fast, two missiles', model: VModels.stealth, phys: 'plane', mass: 11000, health: 800, com: [0, 1.7, -0.4], inertia: [1.1e5, 1.4e5, 4e4], wingArea: 78, span: 12.4, cl0: 0.1, cla: 3.4, stall: 0.42, cd0: 0.012, k: 0.12, thrust: 125000, afterburner: 0.5, vmax: 460, rates: [3.2, 1.1, 6.0], stab: [7, 3], sound: 'jet', idleHz: 36, topHz: 115, hearDist: 900, loud: 1.7, nozzle: [0, 1.9, 3.6], engine: [0, 2.0, 2.5], paint: [[0.16, 0.17, 0.19], [0.14, 0.15, 0.17], [0.12, 0.13, 0.15]], wear: 0.1, dirt: 0.05, crashDamage: 10, wreckPower: 3, closed: true, bellyFriction: 0.35, gearSusp: 0.4,
  seats: [{ role: 'pilot', eye: [0, 2.48, -3.7], figure: [0, 1.6, -3.4], weapons: [{ name: 'gun', label: '25 mm', kind: 'bullet', rate: 28, speed: 1050, dmg: 14, spread: 0.005, muzzles: [[0.7, 1.75, -4.5]] }, { name: 'missile', label: 'Missiles', kind: 'missile', button: 2, rate: 1.2, speed: 45, thrust: 170, dmg: 320, power: 1.9, ammo: 2, muzzles: [[-0.8, 1.35, -1.0], [0.8, 1.35, -1.0]] }] }],
  cam: { dist: 17, height: 3.6, pivotY: 1.9 } });
VEH.define('hovercraft', { name: 'Skate hovercraft', blurb: 'over land and water alike', cat: 'special', model: VModels.hovercraft, phys: 'hover', hoverH: 0.75, hoverPts: [[-1.4, -2.6], [1.4, -2.6], [-1.4, 2.4], [1.4, 2.4]], mass: 3200, health: 600, power: 14000, vmax: 30, turnRate: 1.6, sideGrip: 0.5, com: [0, 1.0, 0], sound: 'prop', idleHz: 30, topHz: 80, loud: 1.3, paint: [[0.85, 0.82, 0.3], [0.85, 0.82, 0.3], [0.85, 0.82, 0.3]], wear: 0.2, dirt: 0.2, crashDamage: 3, wreckPower: 2.5, closed: true,
  seats: [{ role: 'pilot', eye: [-0.4, 2.2, -1.95] }, { role: 'passenger', eye: [0.4, 2.2, -1.95] }, { role: 'passenger', eye: [0, 2.2, -0.4] }], cam: { dist: 10, height: 3 } });
VEH.define('hovertank', { name: 'Lumen hover tank', blurb: 'skims the regolith, twin rail guns', cat: 'space', model: VModels.hovertank, phys: 'hover', hoverH: 0.9, hoverPts: [[-1.5, -2.0], [1.5, -2.0], [-1.5, 2.0], [1.5, 2.0]], mass: 18000, health: 2000, armor: 0.45, power: 95000, vmax: 22, turnRate: 1.4, sideGrip: 0.9, com: [0, 1.0, 0], sound: 'electric', idleHz: 140, topHz: 360, paint: [[0.82, 0.83, 0.85], [0.7, 0.72, 0.75], [0.5, 0.52, 0.55]], camo: 0.3, wear: 0.2, dirt: 0.3, crashDamage: 1, wreckPower: 4.5, closed: true,
  seats: [{ role: 'commander', eye: [0.5, 2.9, 0.4], aimCam: true, turret: { yaw: 'turret', pitch: 'gun', rate: 1.2, minPitch: -0.15, maxPitch: 0.4, camOnGun: [-0.5, 0.5, 1.4] }, weapons: [{ name: 'rail', label: 'twin rail guns', kind: 'shell', rate: 0.6, speed: 1200, dmg: 380, power: 1.8, part: 'gun', muzzles: [[-0.12, 0, -2.95], [0.12, 0, -2.95]], recoil: 1200, caliber: 3 }] }],
  cam: { dist: 12, height: 3 } });
VEH.define('buggy', { name: 'Sandhopper dune buggy', blurb: 'huge tyres, jumps everything', model: VModels.buggy, phys: 'wheeled', mass: 760, health: 260, susp: 0.42, bouncy: 1.25, power: 7600, vmax: 30, steer: 0.62, drag: 0.6, antiRoll: 2.6, grip: 1.7, com: [0, 0.75, 0.25], ram: 1, ramSpeed: 3, sound: 'piston', idleHz: 30, topHz: 120, exhaust: [0.28, 1.62, 1.95], engine: [0, 1.0, 1.35], lampPos: [0, 2.1, -0.1], paint: [[0.95, 0.55, 0.1], [0.95, 0.55, 0.1], [0.95, 0.55, 0.1]], wear: 0.25, dirt: 0.45, dusty: 1.6, clearance: 0.55,
  seats: [{ role: 'driver', eye: [-0.33, 1.68, 0.18], figure: [-0.33, 0.98, 0.18] }, { role: 'passenger', eye: [0.33, 1.68, 0.18], figure: [0.33, 0.98, 0.18] }], cam: { dist: 6.5, height: 2.1 } });
// the city and Moon sets grow with the new machines
V_ERAS.harbor = { all: ['suv', 'buggy', 'sportscar', 'pickup', 'interceptor', 'firetruck', 'mbt', 'attackheli', 'jet', 'stealth', 'speedboat', 'hovercraft'], battle: ['suv', 'mbt', 'attackheli'] };
V_ERAS.moon = { all: ['rover', 'crawler', 'hovertank', 'lander', 'jetpack'], battle: ['rover', 'crawler', 'hovertank'] };
