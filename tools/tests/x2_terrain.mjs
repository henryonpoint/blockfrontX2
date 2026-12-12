// Run after node build.mjs. Exercise the real worker code in the generated page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(process.argv[2] || 'index.html', 'utf8');
const src = html.match(/<script[^>]+id="shared-src"[^>]*>([\s\S]*?)<\/script>/)[1];
const { WorldGen, meshLOD, LAYER_COUNT } = new Function(src + '\nreturn { WorldGen, meshLOD, LAYER_COUNT };')();
const colors = Array.from({length:LAYER_COUNT}, (_,i) => [60 + i % 110,110,90]);
const earth = new WorldGen(4242, {});
const moon = new WorldGen(4242, {world:'moon'});
for (const [gen,x,z,size,cell] of [[earth,-2,-1,32,2],[earth,-1,-1,128,2],[earth,0,-1,512,6.4],[moon,1,0,128,2]]) {
  const m = meshLOD(gen,x,z,size,cell,colors);
  console.log({size, vertices:m.n, colors:m.col.length/4, uvs:m.uv.length/2});
  assert(m.n > 0 && m.n % 4 === 0);
  assert.equal(m.pos.length, m.n*3);
  assert.equal(m.nrm.length, m.n*4);
  assert.equal(m.col.length, m.n*4, 'Missing distant terrain colors');
  assert.equal(m.uv.length, m.n*2, 'Missing distant terrain UVs');
  assert(m.col.some(c => c > 3));
  assert(m.uv.includes(255) && m.uv.includes(0));
  assert(m.pos.every(Number.isFinite));
}

// Follow the entire climb, including the street and the open veranda.
const {areaToWorld,FX,bidx,B} = new Function(src + '\nreturn {areaToWorld,FX,bidx,B};')();
for (const seed of [4242,42,1023,19,1111]) {
  const g=new WorldGen(seed,{}), a=g.areaDefs().find(a=>a.id==='fareast');
  const P=FX.PEAK, dest=g.fxLookout(), cells=new Map();
  let prev=FX.CITY_H;
  function at(u,v,y) {
    const [x,z]=areaToWorld(a,u,v), key=[x>>4,z>>4].join();
    if (!cells.has(key)) cells.set(key,g.generate(x>>4,z>>4).blocks);
    return cells.get(key)[bidx(x&15,y,z&15)]&255;
  }
  for (let v=P.start-4;v<=P.v-14;v++){
    const h=Math.floor(g.col(...areaToWorld(a,P.u,v)).h);
    assert(Math.abs(prev-h)<=1,'broken stair at '+v);
    if (seed===4242) {
      assert(at(P.u,v,h));
      assert.equal(at(P.u,v,h+1)|at(P.u,v,h+2),0,'obstructed at '+v);
    }
    prev=h;
  }
  assert.equal(prev,P.h);
  assert.deepEqual([dest.x,dest.z],areaToWorld(a,P.u,P.v-14));
  assert.equal(at(P.u,P.v-14,P.h),B.oak_planks);
  assert.equal(at(P.u+5,P.v+3,P.h+13),B.lacquer_wood);
}
console.log('Lantern Peak access and structure passed');
