import {cases} from "./catalog.mjs";
import {initial,Invalid,mutate,verify,view} from "./engine.mjs";
const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
async function read(req){const r=req.body?.getReader();if(!r)throw new Invalid("Missing request body.");const parts=[];let size=0;
 while(true){const {done,value}=await r.read();if(done)break;size+=value.byteLength;if(size>262144){await r.cancel();throw new Invalid("Maximum request size is 256 KiB.");}parts.push(value);}try{return JSON.parse(await new Blob(parts).text());}catch{throw new Invalid("Invalid JSON.");}}
export async function handle(req,db){
 const url=new URL(req.url),id=url.searchParams.get("id")??"IR-0246";if(!Object.hasOwn(cases,id))return json({error:"Unknown case."},404);
 try{if(!["GET","POST"].includes(req.method))return json({error:"Unsupported method."},405);
 if(req.method==="POST"&&((req.headers.get("origin")&&new URL(req.headers.get("origin")).origin!==url.origin)||!req.headers.get("content-type")?.startsWith("application/json")))return json({error:"Same-origin JSON required."},403);
 let s=await db.get(id);if(!s){await db.create(await initial(id));s=await db.get(id);}
 if(req.method==="POST"){const b=await read(req);if(b?.revision!==s.revision)return json({error:"A newer revision exists. Review the updated case and retry."},409);const next=await mutate(s,b.action);if(!await db.save(next,s.revision))return json({error:"Another edit was saved first. Review and retry."},409);s=next;}
 if(url.searchParams.get("verify")==="1")return json({valid:await verify(s.audit),count:s.audit.length,head:s.audit.at(-1).hash});return json(view(s));
 }catch(e){if(e instanceof Invalid)return json({error:e.message},422);console.error("Case store error",e.name);return json({error:"Case storage is unavailable."},503);}}
