import {readFile,writeFile,rename,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {validateHarness} from '../src/lib/harness-store.mjs';
export async function importHarness(incoming,storePath,{dryRun=false}={}){
 const data=validateHarness(incoming);const existing=validateHarness(JSON.parse(await readFile(storePath,'utf8')));
 const records=[...existing.records];let added=0,updated=0,unchanged=0;
 for(const item of data.records){const i=records.findIndex(r=>r.id===item.id);
  if(i<0){if(records.some(r=>r.title.trim()===item.title.trim()))throw Error('Duplicate Harness title: '+item.title);records.push(item);added++;continue;}
  const prev=records[i];if(prev.date!==item.date||item.updatedAt<prev.updatedAt)throw Error('Harness update must preserve first date and not backdate '+item.id);
  if(JSON.stringify(prev)===JSON.stringify(item)){unchanged++;continue;}
  records[i]=item;updated++;
 }
 const result=validateHarness({schemaVersion:1,records});
 if(!dryRun&&(added||updated)){const tmp=storePath+'.'+process.pid+'.tmp';try{await writeFile(tmp,JSON.stringify(result,null,2)+'\n',{flag:'wx'});await rename(tmp,storePath);}finally{await rm(tmp,{force:true});}}
 return {added,updated,unchanged,total:records.length,dryRun};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);const event=args.includes('--event');const dryRun=args.includes('--dry-run');const file=args.find(a=>!a.startsWith('--'));
 let raw;
 if(event){const e=JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH,'utf8'));raw=e.inputs?.payload;}
 else if(file==='-'){raw='';for await(const chunk of process.stdin)raw+=chunk;}
 else if(file)raw=await readFile(resolve(file),'utf8');
 if(typeof raw!=='string'||Buffer.byteLength(raw)>500000)throw Error('Expected Harness JSON payload under 500KB');
 const store=fileURLToPath(new URL('../src/content/harness.json',import.meta.url));console.log(JSON.stringify(await importHarness(JSON.parse(raw),store,{dryRun})));
}
