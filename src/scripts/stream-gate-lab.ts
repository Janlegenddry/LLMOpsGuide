import {visibleLabClock} from './visible-lab-clock';
import {streamScenarios,inspectStream,renderStreamBoard} from '../lib/stream-gate-lab';
export function mountStreamGate(root:HTMLElement){
 const scenario=root.querySelector<HTMLSelectElement>('[data-scenario]')!,board=root.querySelector<HTMLElement>('[data-board]')!,slider=root.querySelector<HTMLInputElement>('[data-step]')!,toggle=root.querySelector<HTMLButtonElement>('[data-play=toggle]')!,feedback=root.querySelector<HTMLElement>('[data-quiz-feedback]')!;
 let key=scenario.value,count=streamScenarios[key].packets.length;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clock=visibleLabClock(root.querySelectorAll('[data-board]'),()=>{count++;render();if(count===streamScenarios[key].packets.length)stop()},1600,()=>{stop();count=streamScenarios[key].packets.length;render()},stop);
 function stop(){clock.pause();toggle.textContent='播放';toggle.setAttribute('aria-pressed','false');root.removeAttribute('data-playing')}
 function render(){const total=streamScenarios[key].packets.length;slider.max=String(total);slider.value=String(count);board.innerHTML=renderStreamBoard(key,count);board.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(b=>b.disabled=false)}
 function start(){stop();if(count===streamScenarios[key].packets.length)count=0;render();toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');root.setAttribute('data-playing','');clock.play()}
 function choose(next:string){stop();key=next;scenario.value=key;count=streamScenarios[key].packets.length;root.querySelectorAll<HTMLInputElement>('[name=sg-answer]').forEach(r=>r.checked=false);feedback.textContent='请选择结论。';render();}
 root.querySelectorAll<HTMLButtonElement|HTMLSelectElement|HTMLInputElement|HTMLFieldSetElement>('button[disabled],select[disabled],input[disabled],fieldset[disabled]').forEach(e=>e.disabled=false);
 scenario.addEventListener('change',()=>choose(scenario.value));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.preset!)));
 toggle.addEventListener('click',()=>!clock.playing?start():stop());
 root.querySelector('[data-play=prev]')!.addEventListener('click',()=>{stop();count=Math.max(0,count-1);render()});
 root.querySelector('[data-play=next]')!.addEventListener('click',()=>{stop();count=Math.min(streamScenarios[key].packets.length,count+1);render()});
 root.querySelector('[data-play=restart]')!.addEventListener('click',()=>{stop();count=0;render();if(!reduced())start()});
 root.querySelector('[data-play=end]')!.addEventListener('click',()=>{stop();count=streamScenarios[key].packets.length;render()});
 slider.addEventListener('input',()=>{stop();count=Number(slider.value);render()});
 board.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-jump]');if(b){stop();count=Number(b.dataset.jump);render();board.querySelector<HTMLButtonElement>('[data-jump="'+count+'"]')?.focus()}});
 root.querySelector('[data-quiz-submit]')!.addEventListener('click',()=>{const selected=root.querySelector<HTMLInputElement>('[name=sg-answer]:checked');if(!selected){feedback.textContent='请先选择一个结论。';return;}if(count<streamScenarios[key].packets.length){feedback.textContent='先看完终态再判断，当前轨迹仍未结束。';return;}const x=inspectStream(key,count),ok=x.protocol==='协议终态齐全'&&(/可验收|符合本例目标/.test(x.business));feedback.textContent=(selected.value===(ok?'accept':'failure')?'判断正确。':'再看一次终态。')+' '+x.protocol+'；'+x.business+'。'});
 render();if(!reduced()){count=0;start()}
}
