// The closed hulls are solid exterior models. Use a separate, seat-relative
// interior for their occupants. It shares the hull's lighting and attitude.
const Cabins = {
  styles: { transport:'air', gunship:'air', blimp:'brass', crawler:'lunar', rocket:'orbital', lander:'orbital' },
  offsets: {
    jeep:[0,-.15,-.035],
    truck:[0,-.15,0], fighter:[0,.075,-.08], jet:[0,.18,0], biplane:[0,.19,0],
    earlyjet:[0,.18,0], twinboom:[0,.18,0], divebomber:[0,.18,0],
    heli:[0,.13,-.11], balloon:[-.17,.1,0], barge:[-.6,.68,-7.25],
  },
  cache: new Map(),
  fit(v, seat) {
    const style = !seat.turret && this.styles[v.type];
    if (!style) return false;
    let cab = this.cache.get(style);
    if (!cab) {
      cab = this.build(style);
      this.cache.set(style, cab);
    }
    if (this.active !== cab) { this.hide(); this.active = cab; Pipeline.scenes.gbuf.add(cab.root); }
    cab.root.position.fromArray(seat.eye).add(this.offset.fromArray(VEH.viewOffset(v,seat))).applyQuaternion(v.quat).add(v.pos);
    cab.root.quaternion.copy(v.quat);
    for (const m of cab.root.children) m.userData.look = v.look;
    const f = clamp(v.speed * 3.6 / cab.max, 0, 1);
    cab.speed.rotation.z = 2.356 - f * 4.712;
    cab.alt.rotation.z = 2.356 - clamp((v.pos.y - SEA) / cab.ceiling, 0, 1) * 4.712;
    cab.root.updateMatrixWorld(true);
    return true;
  },
  offset: V3(),
  hide() {
    if (this.active) this.active.root.removeFromParent();
    this.active = null;
  },
  build(style) {
    const vb = new VB(), root = new THREE.Group();
    root.userData.cabin = true;
    const space = style === 'orbital' || style === 'lunar', brass = style === 'brass';
    const edge = {kind:VK.plain, color:brass ? [.7,.46,.21] : space ? [.58,.63,.68] : [.32,.38,.4], rough:.32, metal:.56};
    const dash = {kind:VK.plain, color:brass ? [.25,.14,.08] : [.095,.125,.15], rough:.7};
    const glow = {kind:VK.plain, color:space ? [.22,.84,.94] : [1,.63,.22], emissive:1.25};
    const half = space ? .78 : .94;
    // The tapered frames sit outside the central sightline. The deck and
    // instrument shelf stay in the lower third at the default field of view.
    for (const s of [-1,1]) {
      const rail = [[s*half,-.58,-.83],[s*half,.27,-.83],[s*half*.74,.64,-.61],[s*half*.74,.64,.36]];
      vb.tube(rail,.034,8,dash);
      vb.tube(rail.map(([x,y,z])=>[x-s*.018,y,z+.023]),.012,6,edge);
      vb.bbox([s*half,-.61,-.15],[.075,.17,.72],.035,dash);
      vb.bbox([s*.49,-.49,-.79],[.15,.108,.085],.024,edge);
      vb.box([s*.49,-.49,-.69],[.14,.098,.018],dash);
      for(let i=0;i<4;i++) {
        const x=s*(.392+i*.065);
        vb.box([x,-.444,-.668],[.016,.005,.006],i===1||i===2?glow:edge);
        vb.cyl([x,-.51,-.66],.02,.033,8,edge);
        vb.box([x,-.51,-.64],[.002,.011,.002],dash);
      }
    }
    vb.bbox([0,-.61,-.84],[half,.18,.115],.035,dash);
    vb.bbox([0,-.46,-.79],[.324,.138,.117],.042,dash);
    vb.bbox([0,-.33,-.78],[.333,.014,.133],.01,edge);
    vb.box([0,-.354,-.659],[.215,.003,.003],glow);
    for(const i of [-1,0,1]) {
      const x=i*.18;
      vb.cyl([x,-.46,-.666],.087,.018,24,edge);
      vb.gauge([x,-.46,-.651],[0,0,1],[0,1,0],.081,i===0?2:0);
    }
    const add = (geo,x=0) => {
      const m = new THREE.Mesh(geo,VMat.mat);
      VMat.bindMesh(m,null); root.add(m);
      if(x) m.position.set(x,-.46,-.641);
      return m;
    };
    add(vb.build().full);
    return {root,speed:add(VEH._needleFor(.081),-.18),alt:add(VEH._needleFor(.081),.18),
      max:brass?120:style==='lunar'?90:space?1500:600,ceiling:brass?500:space?2400:1200};
  },
};
