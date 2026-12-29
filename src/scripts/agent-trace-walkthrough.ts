import{traceScenes,renderTrace,type TraceScene}from'../lib/agent-trace-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountAgentTrace(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-trace-board]'),select=q<HTMLSelectElement>('[data-trace-scene]'),seek=q<HTMLInputElement>('[data-trace-seek]'),toggle=q<HTMLButtonElement>('[data-trace-toggle]');
 let phase=5;const selected=()=>traceScenes.find(s=>s.id===select.value)??traceScenes[0];
 function render(){const scene=selected();board.innerHTML=renderTrace(scene.id,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',scene.phases[phase]);q('[data-trace-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+scene.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-trace-stage]').forEach(el=>{const i=Number(el.dataset.traceStage);el.textContent=String(i+1).padStart(2,'0')+' · '+scene.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 select.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-trace-prev]').addEventListener('click',()=>jump(phase-1));q('[data-trace-next]').addEventListener('click',()=>jump(phase+1));q('[data-trace-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-trace-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.traceStage))));
 q('[data-trace-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
