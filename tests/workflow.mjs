import assert from 'node:assert/strict';
import {initial,mutate,verify,view} from '../core/engine.mjs';
import {handle} from '../core/api.mjs';
for(const id of ['IR-0246','IR-0247']){
 let s=await initial(id);
 const apply=async a=>{s=await mutate(s,a)};
 await apply({type:'gate',id:'integrity',candidate:'altered'});assert.equal(s.gates.length,0);
 for(const p of view(s).controls)await apply({type:'control',id:p.id,note:'Protect application reads.'});
 for(const g of view(s).stages)await apply({type:'gate',id:g.id,candidate:'trusted',note:'Clean owner, limited cohort, verified fallback.'});
 assert.equal(s.gates.length,5);await apply({type:'rollback',note:'Return to verified checkpoint.'});assert.equal(s.gates.length,4);
 await apply({type:'import',events:[{...s.events[0],id:'new-sample'}]});assert.equal(s.gates.length,0);assert.ok(await verify(s.audit));const altered=structuredClone(s.audit);altered[0].detail='changed';assert.equal(await verify(altered),false);
 const db={get:()=>s};const r=await handle(new Request('http://localhost/api/case?id='+id,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({revision:0})}),db);assert.equal(r.status,409);console.log(id,'passed');
}
