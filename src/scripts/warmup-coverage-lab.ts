import {visibleLabClock} from './visible-lab-clock';
import {renderWarmupBoard,type Strategy,strategies,stages,requests} from '../lib/warmup-coverage-lab';
export function mountWarmup(root:HTMLElement){
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const strategy=q<HTMLSelectElement>('[data-strategy]'),prefix=q<HTMLInputElement>('[data-prefix]'),seek=q<HTMLInputElement>('[data-seek]'),toggle=q<HTMLButtonElement>('[data-play=toggle]');
 let frame=23;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clock=visibleLabClock(root.querySelectorAll('[data-board=left],[data-board=right]'),()=>{frame=(frame+1)%24;render()},1350,()=>{stop();frame=23;render()},stop);
 function stop(){clock.pause();toggle.textContent='播放';toggle.setAttribute('aria-pressed','false');root.removeAttribute('data-playing')}
 function render(){const r=requests(prefix.checked)[Math.floor(frame/6)],s=stages[frame%6];seek.value=String(frame);seek.setAttribute('aria-valuetext',r.id+' '+s.label);q('[data-frame]').textContent=r.id+' · '+s.label+' · '+(frame+1)+'/24';q('[data-board=left]').innerHTML=renderWarmupBoard('health',prefix.checked,frame);q('[data-board=right]').innerHTML=renderWarmupBoard(strategy.value as Strategy,prefix.checked,frame);root.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.jump)===frame))); }
 function play(){stop();if(frame===23)frame=0;render();toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');root.setAttribute('data-playing','');clock.play()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(e=>e.disabled=false);
 [strategy,prefix].forEach(e=>e.addEventListener('change',()=>{stop();frame=23;render()}));
 seek.addEventListener('input',()=>{stop();frame=Number(seek.value);render()});
 toggle.addEventListener('click',()=>!clock.playing?play():stop());
 q('[data-play=prev]').addEventListener('click',()=>{stop();frame=Math.max(0,frame-1);render()});
 q('[data-play=next]').addEventListener('click',()=>{stop();frame=Math.min(23,frame+1);render()});
 q('[data-play=restart]').addEventListener('click',()=>{stop();frame=0;render();if(!reduced())play()});
 root.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(b=>b.addEventListener('click',()=>{stop();frame=Number(b.dataset.jump);render()}));
 render();if(!reduced()){frame=0;play()}
}
