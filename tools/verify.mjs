import {readFile} from 'node:fs/promises';
import {verify} from '../core/engine.mjs';
const [, , file, anchor]=process.argv;
const j=JSON.parse(await readFile(file,'utf8'));
const ok=await verify(j.entries)&&j.entries[0].caseId===j.caseId&&j.head===j.entries.at(-1).hash&&(!anchor||anchor===j.head);
console.log(ok?'Verified journal':'Invalid journal');process.exitCode=ok?0:1;
