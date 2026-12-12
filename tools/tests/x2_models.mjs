// Run with tools/play.mjs. Sample the central windshield of each driver's
// seat against the actual detailed exterior and check every held model.
import assert from 'node:assert/strict';
export default async ({page, url, run}) => {
  await page.goto(url('test=1&preset=low&play=creative&seed=4242'));
  await page.waitForFunction(() => window.__ashlar?.Game?.world, null, {timeout:120000});
  await run('G.render=()=>{}');
  await page.waitForFunction(() => window.__ready, null, {timeout:120000});
  const result = await run(`
    const T=A.THREE, ray=new T.Raycaster(), dir=new T.Vector3(), eye=new T.Vector3();
    const vehicles={}, gear={}, errors=[];
    const checkMesh = m => { if (m.isMesh && !m.geometry.attributes.position.array.every(Number.isFinite)) throw Error('invalid vertex'); };
    for (const type of VEH.typeList) {
      const v=VEH.spawn(type,[0,0,0],0), seat=v.seats[0];
      try {
        v.root.updateMatrixWorld(true);
        const meshes=[]; v.root.traverseVisible(m=>{checkMesh(m); if(m.isMesh) meshes.push(m)});
        if(!seat?.eye) {vehicles[type]='no eye';continue;}
        const offset=VEH.viewOffset?.(v,seat) || [0,v.def.cockpitLift ?? .1,0];
        eye.fromArray(seat.eye).add(new T.Vector3(...offset));
        VEH.seated={v,seat};VEH.camMode='cockpit';VEH._viewVisibility();
        if(!v.root.visible) {
          meshes.length=0;
          for(const obj of A.Pipeline.scenes.gbuf.children) if(obj.userData.cabin) obj.traverseVisible(m=>{checkMesh(m); if(m.isMesh)meshes.push(m)});
          if (!meshes.length) throw Error('missing interior');
        }
        ray.near=.09; ray.far=150;
        let mask='';
        for (const y of [.13,0,-.13]) {
          for (const x of [-.35,-.16,0,.16,.35]) {
            ray.set(eye,dir.set(x,y,-1).normalize());
            const h=ray.intersectObjects(meshes,false)[0];mask+=!h?'.':h.distance<.35?'!':h.distance<2?'#':'+';
          }
          mask+=' ';
        }
        vehicles[type]=mask;
      } catch(e) {errors.push(type+': '+e.message)} finally {VEH.seated=null;VEH.camMode='chase';VEH._viewVisibility();VEH.remove(v)}
    }
    const p=G.player;p.selected=0;p.lookDX=p.lookDY=p.bobAmt=0;
    A.Pipeline.camera.position.set(0,120,0);A.Pipeline.camera.quaternion.identity();
    Weapons.aimT=0; Weapons.equipT=1;

    for (const key of Object.keys(A.WEAPONS)) {
      try {
        p.inventory.slots[0]={k:key,n:1};
        if (!Weapons.viewmodel(p,1/60)) throw Error('missing first-person model');
        const vm=Weapons._vm(key), meshes=[];
        vm.group.updateWorldMatrix(true,true);
        vm.group.traverseVisible(m=>{checkMesh(m); if(m.isMesh)meshes.push(m)});
        let mask='';ray.near=.01; ray.far=5;
        for (let y of [.05,0,-.05]) for(let x of [-.06,0,.06]){
          ray.set(A.Pipeline.camera.position,dir.set(x,y,-1).normalize());
          mask+=ray.intersectObjects(meshes,false).length?'#':'.';
        }
        gear[key]=mask;
      } catch(e) {errors.push(key+': '+e.message)}
    }

    return {vehicles,gear,errors,loop:window.__lastError};
  `);
  console.log(result.vehicles, Object.keys(result.vehicles).length, 'vehicle types');
  console.log(Object.keys(result.gear).length,'held items. Center overlaps',Object.entries(result.gear).filter(([,v])=>v.includes('#')));
  console.log('Errors',result.errors, result.loop);
  for(const [type,mask] of Object.entries(result.vehicles)) assert.equal(mask[8],'.',type);
  for(const [type,mask] of Object.entries(result.gear)) assert(!mask.includes('#'),type);
  assert.deepEqual(result.errors,[]); assert(!result.loop);
};
