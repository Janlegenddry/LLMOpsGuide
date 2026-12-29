import {visibleLabClock} from './visible-lab-clock';
import{strategies,phases,renderSpecBoard,simulateSpecBudget}from '../lib/spec-verify-budget-lab';
export function mountSpecBudget(root:HTMLElement){
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!,a=q<HTMLSelectElement>('[data-a]'),b=q<HTMLSelectElement>('[data-b]'),seek=q<HTMLInputElement>('[data-seek]'),toggle=q<HTMLButtonElement>('[data-play=toggle]');
 let frame=5;const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clock=visibleLabClock(root.querySelectorAll('[data-board]'),()=>{frame=(frame+1)%6;render()},1800,()=>{stop();frame=5;render()},stop);
 function stop(){clock.pause();toggle.textContent='播放';toggle.setAttribute('aria-pressed','false');root.removeAttribute('data-playing')}
 function render(){const aa=Number(a.value),bb=Number(b.value);seek.value=String(frame);seek.setAttribute('aria-valuetext',phases[frame]);q('[data-frame]').textContent=(frame+1)+'/6 · '+phases[frame];for(const s of strategies)q('[data-board="'+s.id+'"]').innerHTML=renderSpecBoard(s.id,aa,bb,frame);
 const f=simulateSpecBudget('full',aa,bb),one=simulateSpecBudget('trim-b',aa,bb),both=simulateSpecBudget('trim-both',aa,bb);q('[data-summary]').textContent='只剪 B：tier '+f.globalTier+'→'+one.globalTier+'，合成 verify '+f.verify+'→'+one.verify+'ms，提交 '+f.outputs+'→'+one.outputs+'；双剪：tier '+both.globalTier+'，完整轮次 '+both.total+'ms，提交 '+both.outputs+'，合成速度 '+Number(both.throughput.toFixed(1))+' vs '+Number(f.throughput.toFixed(1))+' tok/s。';root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.stage)===frame))); }
 function play(){stop();if(frame===5)frame=0;render();toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');root.setAttribute('data-playing','');clock.play()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(el=>el.disabled=false);
 for(const el of [a,b])el.addEventListener('change',()=>{stop();frame=5;render()});
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(el=>el.addEventListener('click',()=>{stop();a.value=el.dataset.preset==='high'?'4':'3';b.value=el.dataset.preset==='high'?'4':'1';frame=5;render()}));
 for(const el of root.querySelectorAll<HTMLButtonElement>('[data-stage]'))el.addEventListener('click',()=>{stop();frame=Number(el.dataset.stage);render()});
 seek.addEventListener('input',()=>{stop();frame=Number(seek.value);render()});toggle.addEventListener('click',()=>!clock.playing?play():stop());
 q('[data-play=prev]').addEventListener('click',()=>{stop();frame=Math.max(0,frame-1);render()});q('[data-play=next]').addEventListener('click',()=>{stop();frame=Math.min(5,frame+1);render()});q('[data-play=restart]').addEventListener('click',()=>{stop();frame=0;render();if(!reduced())play()});
 render();if(!reduced()){frame=0;play()}
}
