import {cases,controls,findings,flows,nodes,seed,stages} from "./catalog.mjs";
import {snapshot,manifest} from "./fixtures.mjs";
export class Invalid extends Error {}
function requireThat(v,msg){if(!v)throw new Invalid(msg);}
const encoder=new TextEncoder();
export const canonical=x=>Array.isArray(x)?"["+x.map(canonical).join(",")+"]":x&&typeof x==="object"?"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}":JSON.stringify(x);
export async function sha(data){const bytes=typeof data==="string"?encoder.encode(data):data;return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");}
function str(v,max=120){return typeof v==="string"&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);}
function validTime(t){return typeof t==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(t)&&Number.isFinite(Date.parse(t));}
export function normalize(raw){
 requireThat(raw&&typeof raw==="object"&&str(raw.id)&&str(raw.host)&&validTime(raw.time),"Each event needs an id, host and ISO timestamp with timezone.");
 const e={id:raw.id,host:raw.host,time:new Date(raw.time).toISOString(),kind:raw.kind};
 function text(k){requireThat(str(raw[k]),"Invalid "+k);e[k]=raw[k];}function num(k){requireThat(Number.isFinite(raw[k])&&raw[k]>=0&&raw[k]<1e12,"Invalid "+k);e[k]=raw[k];}
 if(raw.actor!==undefined)text("actor");
 switch(e.kind){case "file_sample":num("renames");num("writeMiB");break;case "process_start":text("process");if(raw.args!==undefined)text("args");break;case "smb_sample":num("connections");break;case "auth_sample":requireThat(Array.isArray(raw.targets)&&raw.targets.length<=100&&raw.targets.every(x=>str(x)),"Invalid target list.");e.targets=raw.targets;break;
 case "replica_writer":text("source");break;case "privilege_change":requireThat(["success","attempt"].includes(raw.result),"Specify success or attempt.");text("result");break;case "shadow_delete":case "shell_alert":break;default:throw new Invalid("Unsupported event kind.");}return e;
}
async function append(s,type,title,detail,payload,time=new Date().toISOString()){
 const a={seq:s.audit.length+1,caseId:s.id,time,type,title,detail,payload:structuredClone(payload),prev:s.audit.at(-1)?.hash??"0".repeat(64)};a.hash=await sha(canonical(a));s.audit.push(a);
}
export async function verify(entries){
 if(!Array.isArray(entries)||!entries.length)return false;let prev="0".repeat(64);
 for(const [index,entry] of entries.entries()){if(!entry||typeof entry!=="object")return false;const {hash,...rest}=entry;if(rest.seq!==index+1||rest.caseId!==entries[0].caseId||rest.prev!==prev||await sha(canonical(rest))!==hash)return false;prev=hash;}return true;
}
export async function initial(id){
 requireThat(Object.hasOwn(cases,id),"Unknown case.");const events=seed(id).map(normalize);
 const s={id,revision:0,events,reviewed:[],applied:[],gates:[],audit:[],artifacts:[],deadline:null};
 await append(s,"intake","Case opened","Scenario telemetry captured.",{events},events.at(-1).time);return s;
}
export function view(s){const info=cases[s.id];return {...s,info,nodes:nodes(info),findings:findings(s.events),controls,stages,manifest,flows:flows(info,s.applied),phase:s.gates.length===5?"Canary released":s.gates.length?"Recovery":s.applied.length===4?"Contained":s.applied.length?"Containing":"Investigating"};}
async function trustProbe(){
 const alg={name:"ECDSA",namedCurve:"P-256"},sig={name:"ECDSA",hash:"SHA-256"};
 const clean=await crypto.subtle.generateKey(alg,true,["sign","verify"]),retired=await crypto.subtle.generateKey(alg,false,["sign","verify"]);
 const challenge=crypto.getRandomValues(new Uint8Array(32));
 const accepted=await crypto.subtle.verify(sig,clean.publicKey,await crypto.subtle.sign(sig,clean.privateKey,challenge),challenge);
 const rejected=!await crypto.subtle.verify(sig,clean.publicKey,await crypto.subtle.sign(sig,retired.privateKey,challenge),challenge);
 requireThat(accepted&&rejected,"Trust-anchor test failed.");return {replacementAccepted:accepted,retiredRejected:rejected,publicKeyHash:await sha(await crypto.subtle.exportKey("spki",clean.publicKey))};
}
export async function mutate(state,a){
 requireThat(a&&typeof a==="object","Choose an action.");const s=structuredClone(state);const info=cases[s.id];let title,detail,payload={},type=a.type;
 requireThat(s.audit.length<650,"Journal is full. Export the case.");
 switch(type){
 case "review":{const f=findings(s.events).find(f=>f.id===a.id);requireThat(f&&!s.reviewed.includes(a.id),"Signal is unavailable or already reviewed.");s.reviewed.push(a.id);title="Signal reviewed";detail=f.title;payload={finding:a.id};break;}
 case "control":{const p=controls.find(p=>p.id===a.id);requireThat(p&&!s.applied.includes(a.id)&&str(a.note,300),"Choose an available control and enter a reason (1–300 characters).");s.applied.push(p.id);title=p.name;detail=a.note.trim();payload={rule:p.id,flows:flows(info,s.applied)};break;}
 case "import":{requireThat(Array.isArray(a.events)&&a.events.length>=1&&a.events.length<=100,"Import 1–100 events at a time.");const seen=new Map(s.events.map(e=>[e.id,e])),added=[];for(const raw of a.events){const e=normalize(raw),old=seen.get(e.id);if(old){requireThat(canonical(e)===canonical(old),"Conflicting event id: "+e.id);continue;}seen.set(e.id,e);added.push(e);}requireThat(added.length,"All event IDs are already registered.");requireThat(seen.size<=1000,"Case limit is 1,000 events.");const oldCount=findings(s.events).length;s.events.push(...added);const hits=findings(s.events).length-oldCount;const invalidate=hits>0&&s.gates.length>0;if(invalidate)s.gates=[];title="Telemetry imported";detail=added.length+" new records · "+hits+" new findings"+(invalidate?" · recovery checks reopened":"");payload={events:added};break;}
 case "artifact":{requireThat(str(a.name,160)&&typeof a.sha256==="string"&&/^[a-f0-9]{64}$/.test(a.sha256)&&Number.isSafeInteger(a.bytes)&&a.bytes>=0,"Invalid file fingerprint.");requireThat(!s.artifacts.some(x=>x.sha256===a.sha256),"Digest is already registered.");payload={name:a.name,bytes:a.bytes,sha256:a.sha256};s.artifacts.push(payload);title="Evidence fingerprint registered";detail=a.name;break;}
 case "note":{requireThat(["Investigation","Handover","Escalation","Command update"].includes(a.category)&&str(a.note,500),"Enter a category and a note (1–500 characters).");title=a.category;detail=a.note;break;}
 case "deadline":{requireThat(validTime(a.at)&&str(a.basis,180),"Enter a UTC deadline and its authority.");s.deadline={at:new Date(a.at).toISOString(),basis:a.basis};title="Reporting checkpoint set";detail=a.basis;payload=s.deadline;break;}
 case "rollback":{requireThat(s.gates.length===5&&str(a.note,300),"Rollback requires a released canary and an operator reason.");s.gates.pop();title="Canary rolled back";detail=a.note;break;}
 case "gate":{
 const stage=stages[s.gates.length];requireThat(stage&&stage.id===a.id,"Run the next gate in order.");title=stage.name;payload={gate:a.id};
 if(a.id==="integrity"){requireThat(["trusted","altered"].includes(a.candidate),"Select a snapshot.");const actual=await sha(a.candidate==="trusted"?snapshot:snapshot.replace('"version":7','"version":1'));payload={...payload,actual,expected:manifest.sha256};if(actual!==manifest.sha256){type="failure";title="Recovery point rejected";detail="The candidate differs from the pinned SHA-256 digest.";break;}detail="Candidate matches the pinned digest.";}
 if(a.id==="restore"){const restored=new TextDecoder().decode(encoder.encode(snapshot).slice());const d=JSON.parse(restored);requireThat(await sha(restored)===s.gates[0].actual&&d.format==="stillwatch.records.v1"&&d.records.length===manifest.count&&d.records.every(r=>str(r.id)&&Number.isInteger(r.version)&&r.state==="available")&&new Set(d.records.map(r=>r.id)).size===manifest.count,"Restored records failed validation.");payload.records=d.records.length;detail=payload.records+" synthetic records reconstructed and validated.";}
 if(a.id==="identity"){requireThat(s.applied.includes("identity"),"Apply the suspect-session control first.");requireThat(str(a.note,300),"Record the clean administrator handoff.");Object.assign(payload,await trustProbe());detail=a.note;}
 if(a.id==="failover"){requireThat(controls.every(p=>s.applied.includes(p.id)),"Apply all four scoped controls before validating failover.");payload.digest=await sha(encoder.encode(snapshot).slice());const tests=flows(info,s.applied);requireThat(payload.digest===s.gates[0].actual&&tests.every(t=>t.critical===t.allowed),"Failover checks failed.");payload.probes=tests;detail="Replica digest matched. Four suspect operations denied and two critical paths allowed.";}
 if(a.id==="release"){requireThat(str(a.note,300),"Record the canary scope and rollback checkpoint.");detail=a.note;}
 s.gates.push(payload);break;}
 default:throw new Invalid("Unsupported action.");}
 await append(s,type,title,detail,payload);s.revision++;requireThat(encoder.encode(JSON.stringify(s)).length<1500000,"Case size limit reached. Export the journal.");return s;
}
