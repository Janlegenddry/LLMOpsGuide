// Render original, silent infographic videos without any browser/source media download.
// Usage: node scripts/render-harnessworld-videos.mjs [slug ...]; ffmpeg and sharp required.
import sharp from 'sharp';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import {scenes} from '../src/lib/harnessworld-scenes.mjs';
import {renderScene} from '../src/lib/harnessworld-render.mjs';
const args=process.argv.slice(2), todo=scenes.filter(s=>s.slug!=='four-optimizations'&&(!args.length||args.includes(s.slug)));
if(!todo.length)throw new Error('No scenes selected');
const out=path.resolve('public/media/harnessworld'),preview=process.env.HW_PREVIEW_DIR??'/tmp/hw-rich-preview';
await fs.mkdir(out,{recursive:true});await fs.mkdir(preview,{recursive:true});sharp.concurrency(2);sharp.cache(false);const fps=12;
async function run(s){
 const total=s.duration*fps,target=path.join(out,s.slug+'-reconstructed.mp4'),tmp=target+'.tmp.mp4';
 const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','-','-c:v','libx264','-threads','2','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-an',tmp],{stdio:['pipe','ignore','pipe']});
 let err='';proc.stderr.on('data',b=>err+=b);const closed=once(proc,'close');
 let lastSvg='',frame;let unique=0;
 for(let i=0;i<total;i++){
  const seconds=i/fps,step=Math.min(s.steps.length-1,Math.floor(seconds/2.6)),fraction=Math.min(1,(seconds-step*2.6)/2.6),svg=renderScene(s.slug,step,0,fraction);
  if(svg!==lastSvg){frame=await sharp(Buffer.from(svg)).resize(1080,1202,{fit:'fill'}).png({compressionLevel:1}).toBuffer();lastSvg=svg;unique++;}
  if(!proc.stdin.write(frame))await once(proc.stdin,'drain');
 }
 proc.stdin.end();const [code]=await closed;if(code!==0)throw Error(s.slug+' ffmpeg failed '+err);
 const p=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_type,width,height,codec_name:format=duration,size','-of','json',tmp],{encoding:'utf8'}),meta=JSON.parse(p.stdout);
 if(meta.streams.length!==1||meta.streams[0].codec_type!=='video'||meta.streams[0].width!==1080||meta.streams[0].height!==1202||Math.abs(Number(meta.format.duration)-s.duration)>.1)throw Error('invalid output '+s.slug);
 await fs.rename(tmp,target);
 await sharp(Buffer.from(renderScene(s.slug,s.steps.length-1,0,.85))).resize(640,712,{fit:'fill'}).png().toFile(path.join(preview,s.slug+'.png'));
 console.log(JSON.stringify({slug:s.slug,seconds:s.duration,frames:total,unique,size:Number(meta.format.size),audio:0}));
}
let cursor=0;const worker=async()=>{while(cursor<todo.length){const s=todo[cursor++];await run(s);}};await Promise.all(Array.from({length:Math.min(3,todo.length)},worker));
