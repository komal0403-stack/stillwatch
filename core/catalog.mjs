export const cases={
 "IR-0246":{title:"Hybrid file server encryption",org:"Hybrid infrastructure",records:"Business records",app:"records-api",replica:"replica-02",start:"2026-12-02T09:42:00Z"},
 "IR-0247":{title:"Cross-region credential misuse",org:"Healthcare infrastructure",records:"Clinical records",app:"ehr-api",replica:"ehr-replica-b",start:"2026-12-02T11:20:00Z"}
};
export function nodes(c){return [
 {id:"fs-prod-01",name:"File server",zone:"Primary site",role:"Critical shared storage. Restrict the suspect writer and maintain a clean application read path."},
 {id:"iam-core",name:"Identity federation",zone:"Identity zone",role:"Maintain token validation for trusted workloads while revoking the suspect account."},
 {id:c.app,name:c.records,zone:"Application zone",role:"A critical application depends on both record reads and identity validation."},
 {id:c.replica,name:"Regional replica",zone:"Secondary site",role:"Fence the suspect writer and verify the replica before promoting it."},
 {id:"vault-01",name:"Backup vault",zone:"Recovery zone",role:"Verify candidate bytes against an independently protected manifest and validate an isolated restore."}];}
export const controls=[
 {id:"writes",name:"Restrict suspect writes",family:"Storage",text:"Deny the flagged writer access to the affected share. Preserve reads from the records service.",cost:"Queued writer jobs require reconciliation."},
 {id:"identity",name:"Revoke suspect sessions",family:"Identity",text:"Deny privileged sessions for svc-backup-admin while keeping identity federation available.",cost:"Jobs using this identity need a scoped replacement credential."},
 {id:"segment",name:"Fence lateral access",family:"Network",text:"Deny the undeclared east-west SMB path from the primary file server to its replica.",cost:"Unmapped legacy workflows on this route may need a temporary alternative."},
 {id:"replica",name:"Pause affected replication",family:"Replication",text:"Fence writes at the regional boundary while preserving the last accepted checkpoint.",cost:"Replica freshness decreases until the replication backlog is reconciled."}
];
export function flows(c,applied){return [
 ["Suspect process","File server","File write","writes"],["Suspect identity","Admin service","Privileged session","identity"],["File server","Regional replica","Lateral SMB","segment"],["File server","Regional replica","Replicate changes","replica"],[c.records,"File server","Read record",""],[c.records,"Identity federation","Validate token",""]
 ].map(([from,to,op,rule])=>({from,to,op,rule,allowed:!applied.includes(rule),critical:rule==="" }));}
export const stages=[
 {id:"integrity",name:"Verify recovery point",text:"Hash the selected snapshot and compare the result with the pinned exercise manifest."},
 {id:"restore",name:"Restore in the clean room",text:"Reconstruct the verified records in memory and validate schema, count, state and unique IDs."},
 {id:"identity",name:"Re-bootstrap identity trust",text:"Test a fresh signing key and verify the retired key fails against the replacement trust anchor."},
 {id:"failover",name:"Validate regional failover",text:"Check writer fencing, replica digest and both essential service paths."},
 {id:"release",name:"Release the canary",text:"Record the operator decision, release scope and rollback checkpoint."}];
export const rules={
 renames:["Rapid file renames","Critical","Storage","At least 120 renamed files in a one-minute sample."],writes:["Abnormal disk writes","High","Storage","At least 180 MiB written in one minute."],process:["Flagged process observed","Critical","Endpoint","The process name matches the supplied encryptsvc.exe indicator. Verify its provenance."],privilege:["Privileged account change","High","Identity","A privilege grant or escalation attempt requires a corresponding approval."],shadow:["Shadow copy deletion","High","Recovery","A recovery-copy deletion event was observed."],smb:["SMB traffic surge","High","Network","At least 300 SMB connections in one minute."],auth:["Lateral authentication burst","High","Network","Four or more distinct authentication targets occurred within one minute."],shell:["PowerShell execution alert","Medium","Endpoint","An upstream endpoint alert flagged PowerShell execution."],replica:["Unexpected replication writer","Critical","Replication","The observed source differs from the approved replication identity."],sequence:["Privilege change followed by lateral access","Critical","Identity","The same identity reached four destinations within ten minutes after a privilege change. Compare the activity with its authorized job."]};
export function seed(id){const c=cases[id],actor="svc-backup-admin",host="fs-prod-01";const rows=[
 {kind:"smb_sample",host,connections:336},{kind:"shell_alert",host,actor},{kind:"privilege_change",host:"iam-core",actor,result:id==="IR-0246"?"success":"attempt"},{kind:"auth_sample",host:c.replica,actor,targets:["files-a","records-a","files-b","archive-b"]},{kind:"shadow_delete",host,actor},{kind:"process_start",host,actor,process:"encryptsvc.exe",args:"--threads=32"},{kind:"file_sample",host,renames:286,writeMiB:214}];
 if(id==="IR-0247")rows.push({kind:"replica_writer",host:c.replica,source:actor});
 return rows.map((r,i)=>({...r,id:id+"-E"+(i+1),time:new Date(Date.parse(c.start)-(rows.length-1-i)*60000).toISOString()}));}
export function findings(events){
 const grants=events.filter(e=>e.kind==="privilege_change"&&e.actor);
 return events.flatMap(e=>{let keys=[];let related;
 switch(e.kind){case "file_sample":if(e.renames>=120)keys.push("renames");if(e.writeMiB>=180)keys.push("writes");break;
 case "process_start":if(e.process.toLowerCase()==="encryptsvc.exe")keys.push("process");break;
 case "smb_sample":if(e.connections>=300)keys.push("smb");break;
 case "auth_sample":if(new Set(e.targets).size>=4){keys.push("auth");related=grants.find(g=>g.actor===e.actor&&Date.parse(e.time)>=Date.parse(g.time)&&Date.parse(e.time)-Date.parse(g.time)<=600000);if(related)keys.push("sequence");}break;
 case "shadow_delete":keys.push("shadow");break;case "privilege_change":keys.push("privilege");break;case "shell_alert":keys.push("shell");break;case "replica_writer":if(e.source!=="replica-agent")keys.push("replica");break;}
 return keys.map(key=>{const [title,severity,family,detail]=rules[key];return {id:e.id+"~"+key,title,severity,family,detail,event:e,related:key==="sequence"?related.id:null};});
 }).sort((a,b)=>b.event.time.localeCompare(a.event.time));}
