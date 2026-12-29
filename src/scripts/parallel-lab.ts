import {visibleLabClock} from './visible-lab-clock';
import {plans,renderPlan,renderPipeline} from '../lib/parallel-lab';
export function mountParallelLab(root:HTMLElement){
 const get=(k:string)=>root.querySelector<HTMLSelectElement>('[data-param='+k+']')!,slider=root.querySelector<HTMLInputElement>('[data-step]')!,toggle=root.querySelector<HTMLButtonElement>('[data-play=toggle]')!;
 const labels=['01 · 局部线性投影','02 · Attention 输出 AllReduce','03 · MLP 输出 AllReduce','04 · 层结束 / PP 边界判定'];
 const hints=['每张 GPU 持有本 stage 的局部权重和逻辑 KV head。','同 TP group 合并部分结果；理想 ring 每 rank 逻辑发送量见下。','同 TP group 的第二次归约。每层简化为两次，不等于所有模型。','只有 stage 边界交接；TP-only 保持同一组，L80 是最终输出。'];
 let step=3;
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clock=visibleLabClock(root.querySelectorAll('[data-plan]'),()=>{step=(step+1)%4;render()},2300,()=>{stop();step=3;render()},stop);
 function stop(){clock.pause();toggle.textContent='播放';toggle.setAttribute('aria-pressed','false');root.removeAttribute('data-playing')}
 function render(){const ctx=Number(get('context').value),chunk=Number(get('chunk').value),layer=Number(get('layer').value),micro=Number(get('micro').value),uneven=get('balance').value==='uneven';
  for(const p of plans)root.querySelector<HTMLElement>('[data-plan="'+p.id+'"]')!.innerHTML=renderPlan(p,ctx,chunk,layer,step);
  root.querySelector<HTMLElement>('[data-timeline=single]')!.innerHTML=renderPipeline(micro,uneven,1);root.querySelector<HTMLElement>('[data-timeline=pp]')!.innerHTML=renderPipeline(micro,uneven,2);
  root.querySelector<HTMLElement>('[data-step-title]')!.textContent=labels[step];root.querySelector<HTMLElement>('[data-step-desc]')!.textContent=hints[step];slider.value=String(step);
 }
 function start(){stop();if(step===3)step=0;render();toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');root.setAttribute('data-playing','');clock.play()}
 root.querySelectorAll<HTMLButtonElement|HTMLSelectElement|HTMLInputElement|HTMLFieldSetElement>('button[disabled],fieldset[disabled],input[disabled]').forEach(e=>e.disabled=false);root.querySelectorAll<HTMLSelectElement>('[data-param]').forEach(el=>el.addEventListener('change',()=>{stop();step=3;render()}));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>{stop();const p=b.dataset.preset;get('layer').value=p==='middle'?'39':'40';get('micro').value=p==='bubble'?'1':'4';get('balance').value=p==='uneven'?'uneven':'equal';step=3;render()}));
 slider.addEventListener('input',()=>{stop();step=Number(slider.value);render()});toggle.addEventListener('click',()=>!clock.playing?start():stop());
 root.querySelector('[data-play=prev]')!.addEventListener('click',()=>{stop();step=Math.max(0,step-1);render()});root.querySelector('[data-play=next]')!.addEventListener('click',()=>{stop();step=Math.min(3,step+1);render()});
 root.querySelector('[data-play=restart]')!.addEventListener('click',()=>{stop();step=0;render();if(!reduce())start()});
 render();if(!reduce()){step=0;start()}
}
