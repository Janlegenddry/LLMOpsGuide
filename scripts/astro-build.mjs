// Freeze the public feed's clock once per Astro build (including one that crosses
// midnight in Beijing). Every prerender worker inherits this exact timestamp.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const entry=fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs',import.meta.url));
const stamp=new Date().toISOString();
console.log('[public-feed] build snapshot '+stamp);
const result=spawnSync(process.execPath,[entry,'build',...process.argv.slice(2)],{
 stdio:'inherit',env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1',LLMOPS_BUILD_SNAPSHOT_AT:stamp},
});
if(result.error)throw result.error;
if(result.signal){console.error('Astro build interrupted: '+result.signal);process.exitCode=1;}
else process.exitCode=result.status??1;
