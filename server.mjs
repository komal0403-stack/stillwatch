import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {mkdir,readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {handle} from "./core/api.mjs";
const root=fileURLToPath(new URL(".",import.meta.url)),port=Number(process.env.PORT||4173);
const data=process.env.STILLWATCH_DATA||path.join(root,"data");await mkdir(data,{recursive:true,mode:0o700});const db=new DatabaseSync(path.join(data,"stillwatch.sqlite"));
db.exec("PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,revision INTEGER NOT NULL,body TEXT NOT NULL)");
const read=db.prepare("SELECT body FROM cases WHERE id=?"),insert=db.prepare("INSERT OR IGNORE INTO cases VALUES(?,?,?)"),update=db.prepare("UPDATE cases SET revision=?,body=? WHERE id=? AND revision=?");
const store={get(id){const row=read.get(id);return row?JSON.parse(row.body):null;},create(s){insert.run(s.id,s.revision,JSON.stringify(s));},save(s,rev){return update.run(s.revision,JSON.stringify(s),s.id,rev).changes===1;}};
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".mjs":"text/javascript",".svg":"image/svg+xml",".json":"application/json",".woff2":"font/woff2",".zip":"application/zip",".md":"text/plain; charset=utf-8"};
createServer(async(req,res)=>{try{if(!["127.0.0.1:"+port,"localhost:"+port].includes(req.headers.host)){res.writeHead(403).end();return;}const url=new URL(req.url,"http://"+req.headers.host);
 if(url.pathname==="/api/case"){const r=new Request(url,{method:req.method,headers:req.headers,...(["GET","HEAD"].includes(req.method)?{}:{body:req,duplex:"half"})});const out=await handle(r,store);res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));return;}
 if(!["GET","HEAD"].includes(req.method)){res.writeHead(405).end();return;}const folder=path.join(root,"public"),file=path.resolve(folder,"."+(url.pathname==="/"?"/desk/index.html":decodeURIComponent(url.pathname)));
 if(!file.startsWith(folder+path.sep)){res.writeHead(404).end();return;}const bytes=await readFile(file);res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream","X-Content-Type-Options":"nosniff"});res.end(req.method==="HEAD"?undefined:bytes);
 }catch{res.writeHead(404).end("Unavailable");}}).listen(port,"127.0.0.1",()=>console.log("Stillwatch: http://127.0.0.1:"+port));
