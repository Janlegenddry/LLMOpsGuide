import{tieredScenes,readCases,publishCases,queueCases,renderTiered}from'../lib/tpu-tiered-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountTiered(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-tk-board]'),scene=q<HTMLSelectElement>('[data-tk-scene]'),choice=q<HTMLSelectElement>('[data-tk-case]'),seek=q<HTMLInputElement>('[data-tk-seek]'),toggle=q<HTMLButtonElement>('[data-tk-toggle]');
 let phase=5;const selected=()=>tieredScenes.find(s=>s.id===scene.value)??tieredScenes[0];
 function setCases(){const options=selected().id==='publish'?publishCases:selected().id==='queue'?queueCases:readCases;choice.replaceChildren(...options.map(c=>new Option(c.label,c.id)));}
 function render(){const s=selected();board.innerHTML=renderTiered(s.id,choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',s.phases[phase]);q('[data-tk-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+s.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-tk-stage]').forEach(el=>{const i=Number(el.dataset.tkStage);el.textContent=String(i+1).padStart(2,'0')+' · '+s.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 scene.addEventListener('change',()=>{setCases();jump(5)});choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-tk-prev]').addEventListener('click',()=>jump(phase-1));q('[data-tk-next]').addEventListener('click',()=>jump(phase+1));q('[data-tk-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-tk-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.tkStage))));
 choice.value='stale';q('[data-tk-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
