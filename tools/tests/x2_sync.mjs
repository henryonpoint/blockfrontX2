// Round-trip the game codecs without connecting to public matchmaking.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export default async ({page,run,url}) => {
  const source = readFileSync('src/main/75_net_transport.js','utf8');
  await page.addInitScript('window.Reader='+source.slice(source.indexOf('class NetR {'),source.indexOf('\n}',source.indexOf('class NetR {'))+2));
  await page.goto(url('test=1&play=creative&seed=4242&preset=low'));
  await page.waitForFunction(()=>window.__ashlar?.Game?.world,null,{timeout:120000});
  await run('G.render=()=>{}');
  await page.waitForFunction(()=>window.__ready,null,{timeout:120000});
  const res=await run(`
    const N=A.NetSync,R=A.Remotes,net=A.NET,p=G.player;
    const check=(cond,msg)=>{if(!cond)throw Error(msg)};
    for (const id of [1,2,3]) net.peers.set(id,{id,netId:id,name:'Test'+id,team:id%2+1});
    N.nid=1;N.inMatch=true;N.cheatsAllowed=true;
    const cs={last:new Map(),vlast:new Map(),phase:7};N.live.add(3);N.cl.set(3,cs);
    let packet;
    net.send=(kind,bytes)=>{if(kind===20||kind===21)packet=bytes.slice()};
    p.selected=0;p.vel.set(0,0,0);
    const list=Object.keys(A.WEAPONS);check(list.length<256,'item id overflow');
    const step=(key,index)=>{
      p.inventory.slots[0]=key?{k:key,n:1}:null;
      N.clientTick();N.isHost=true;N.onPST(2,new Reader(packet));
      const player=R.get(2);check(player,'client state missing');
      const kit=player.st.kit;
      N.tick=(index+1)*2;N.sendSnapshots();
      check(packet[2]===2,'stationary model swap missing '+key);
      R.clear();N.isHost=false;N.nid=3;
      N.onSNAP(1,new Reader(packet));
      R.update(.016,performance.now()/1000+.15);
      for(const id of [1,2]){
        const r=R.get(id);
        check(r?.kit===kit,'relay '+id);
        check(r.avatar?.figure?.gunKey===key,'wrong model for '+id+' '+key);
        r.avatar.figure.animate(.016);
        check(r.avatar.figure.mat.uniforms.uBones.value.every(m=>m.elements.every(Number.isFinite)),'bad pose '+key);
      }
      A.Soldiers.update(.016);
      N.nid=1; R.clear();
    };
    [...list,''].forEach(step);
    N.isHost=true;N.tick=24;N.sendSnapshots();
    check(packet[2]===1,'stationary refresh failed for odd peer phase');
    return [list.length,window.__lastError||null];`);
  console.log('Round trips through host and observer',res);assert(res[0]>0 && !res[1]);
}
