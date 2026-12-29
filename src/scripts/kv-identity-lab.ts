import {visibleLabClock} from './visible-lab-clock';
import {renderBoard,renderCanary,type TP,type Event,type CanaryMode} from '../lib/kv-identity-lab';
export function mountKVIdentity(root:HTMLElement){
 const writer=root.querySelector<HTMLSelectElement>('[data-config=writer]')!,reader=root.querySelector<HTMLSelectElement>('[data-config=reader]')!,rank=root.querySelector<HTMLSelectElement>('[data-config=rank]')!,slider=root.querySelector<HTMLInputElement>('[data-step]')!,toggle=root.querySelector<HTMLButtonElement>('[data-play=toggle]')!;
 const labels=['01 · Writer 写入','02 · Reader 查询 key','03 · 读取并比较字节','04 · miss 重算、首次写入'];
 const descriptions=['四个不同的逻辑 KV heads 被分配给实际 rank。','旧 key 只有 rank 后缀；新 key 还包括 attention TP 宽度。','一样长不等于同一个逻辑 head。分别核对期待与实际。','只填缺失 key：旧碰撞对象仍在；隔离模式重算后可正确回读。'];
 let step=2;
 const clock=visibleLabClock(root.querySelectorAll('[data-board=legacy],[data-board=isolated]'),()=>{step=(step+1)%4;render()},2600,()=>{stop();step=3;render()},stop);
 function stop(){clock.pause();root.removeAttribute('data-playing');toggle.textContent='播放';toggle.setAttribute('aria-pressed','false');}
 function render(){const w=Number(writer.value) as TP,r=Number(reader.value) as TP;
  if(rank.options.length!==r){const selected=Math.min(Number(rank.value),r-1);rank.replaceChildren(...Array.from({length:r},(_,i)=>new Option('r'+i,String(i),false,i===selected)));}
  root.querySelector<HTMLElement>('[data-step-title]')!.textContent=labels[step];root.querySelector<HTMLElement>('[data-step-description]')!.textContent=descriptions[step];slider.value=String(step);
  for(const p of ['legacy','isolated'] as const)root.querySelector<HTMLElement>('[data-board='+p+']')!.innerHTML=renderBoard(w,r,p,Number(rank.value),step);
 }
 function start(){stop();if(step===3)step=0;render();root.setAttribute('data-playing','');toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');clock.play();}
 root.querySelectorAll<HTMLFieldSetElement>('fieldset').forEach(f=>f.disabled=false);root.querySelectorAll<HTMLButtonElement>('button[disabled]').forEach(b=>b.disabled=false);slider.disabled=false;
 root.querySelectorAll<HTMLSelectElement>('[data-config]').forEach(el=>el.addEventListener('change',()=>{stop();step=2;render()}));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>{stop();const p=b.dataset.preset;writer.value=p==='reverse'?'8':'4';reader.value=p==='collision'?'8':'4';rank.value='1';step=2;render()}));
 toggle.addEventListener('click',()=>!clock.playing?start():stop());
 root.querySelector('[data-play=prev]')!.addEventListener('click',()=>{stop();step=Math.max(0,step-1);render()});
 root.querySelector('[data-play=next]')!.addEventListener('click',()=>{stop();step=Math.min(3,step+1);render()});
 root.querySelector('[data-play=restart]')!.addEventListener('click',()=>{stop();step=0;render();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)start()});
 slider.addEventListener('input',()=>{stop();step=Number(slider.value);render()});
 const get=(name:string)=>root.querySelector<HTMLInputElement>('[data-canary-config='+name+']')!;
 function renderCoverage(){root.querySelector<HTMLElement>('[data-canary-board]')!.innerHTML=renderCanary(get('event').value as Event,get('mode').value as CanaryMode,get('v').checked,get('sweep').checked,get('initial').value==='wrong')}
 root.querySelectorAll('[data-canary-config]').forEach(el=>el.addEventListener('change',renderCoverage));
 if(clock.reduced)step=3;render();renderCoverage();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){step=0;start()}

}
