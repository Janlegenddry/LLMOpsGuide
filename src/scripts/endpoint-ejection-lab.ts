import {visibleLabClock} from './visible-lab-clock';
import {scenarios,frames,renderEjectionBoard,type Policy} from '../lib/endpoint-ejection-lab';
export function mountEjectionLab(root:HTMLElement){
 const by=<T extends HTMLElement>(sel:string)=>root.querySelector<T>(sel)!;
 const scenario=by<HTMLSelectElement>('[data-scenario]'),baseline=by<HTMLSelectElement>('[data-baseline]'),range=by<HTMLInputElement>('[data-seek]'),toggle=by<HTMLButtonElement>('[data-play=toggle]');
 let step=frames.indexOf(6);
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clock=visibleLabClock(root.querySelectorAll('[data-board=left],[data-board=right]'),()=>{step=(step+1)%frames.length;render()},1600,()=>{stop();step=frames.length-1;render()},stop);
 function stop(){clock.pause();toggle.textContent='播放';toggle.setAttribute('aria-pressed','false');root.removeAttribute('data-playing')}
 function render(){
  const t=frames[step],s=scenarios[scenario.value];
  by('[data-case]').textContent=s.detail;
  by('[data-clock]').textContent='t='+t+'s · '+(step+1)+'/'+frames.length;range.value=String(step);range.setAttribute('aria-valuetext','模拟时间 '+t+' 秒');
  by('[data-board=left]').innerHTML=renderEjectionBoard(scenario.value,baseline.value as Policy,t);
  by('[data-board=right]').innerHTML=renderEjectionBoard(scenario.value,'attribution',t);
  root.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(b=>{b.setAttribute('aria-pressed',String(Number(b.dataset.jump)===t))});
 }
 function play(){stop();if(step===frames.length-1)step=0;render();toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');root.setAttribute('data-playing','');clock.play()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(e=>e.disabled=false);
 for(const el of [scenario,baseline])el.addEventListener('change',()=>{stop();step=frames.indexOf(6);render()});
 range.addEventListener('input',()=>{stop();step=Number(range.value);render()});
 by('[data-play=toggle]').addEventListener('click',()=>!clock.playing?play():stop());
 by('[data-play=prev]').addEventListener('click',()=>{stop();step=Math.max(0,step-1);render()});
 by('[data-play=next]').addEventListener('click',()=>{stop();step=Math.min(frames.length-1,step+1);render()});
 by('[data-play=restart]').addEventListener('click',()=>{stop();step=0;render();if(!reduced())play()});
 root.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(b=>b.addEventListener('click',()=>{stop();step=frames.indexOf(Number(b.dataset.jump));render()}));
 root.querySelectorAll<HTMLInputElement>('[name=ej-answer]').forEach(el=>el.addEventListener('change',()=>{by('[data-quiz-receipt]').textContent=el.value==='split'?'正确：请求拒绝仍记录失败，但不等价于实例不可达。可信上游头不是生成成功证明，需有无头 / 502 / gRPC / 进度负控。':'再看 t=5：同样503，一个来自准入，一个来自代理。若全部计数或全部忽略，都可能破坏隔离。'}));
 if(clock.reduced)step=frames.length-1;render();if(!reduced()){step=0;play()}
}
