// Compare submitted geometry at fixed distances. This is not an FPS test.
import assert from 'node:assert/strict';
export default async ({page,run,url}) => {
  await page.goto(url('test=1&play=creative&seed=4242&preset=low'));
  await page.waitForFunction(()=>window.__ashlar?.Game?.world,null,{timeout:120000});
  await run('G.render=()=>{}');
  await page.waitForFunction(()=>window.__ready && window.__ashlar.Game.state==='playing',null,{timeout:120000});
  const result=await run(`
    const cam=A.Pipeline.camera,T=A.THREE;
    cam.position.set(0,120,0);cam.lookAt(0,120,-10);cam.updateMatrixWorld();
    for(let i=0;i<32;i++){
      const pos=new T.Vector3((i%8-3.5)*2,119,-14-4*Math.floor(i/8));
      const s=A.Soldiers.spawn(1+i%2,['assault','medic','engineer','support','recon'][i%5],pos,{era:'modern',yaw:0});
      s.brain={think(){},onHurt(){}};
    }
    A.Soldiers.update(.016);
    const stats={draws:0,visible:0,shadows:0};
    for(const key of ['gbuf','shadow','shadowNear']){
      for(const m of A.Pipeline.scenes[key].children){
        if(!m.visible||!['soldiers','soldierShadow'].includes(m.material?.name)) continue;
        const {instanceCount,index}=m.geometry;
        stats[key==='gbuf'?'visible':'shadows']+=instanceCount*index.count/3;
        stats.draws++;
      }
    }
    return stats;
  `);
  console.log('32 characters',result);
  assert(result.visible>0 && result.shadows>0 && result.draws>0);
}
