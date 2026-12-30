import{hostScenes,routeCases,drainCases,evidenceCases,renderMooncakeHost}from'../lib/mooncake-host-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountMooncakeHost(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-mh-board]'),scene=q<HTMLSelectElement>('[data-mh-scene]'),choice=q<HTMLSelectElement>('[data-mh-case]'),seek=q<HTMLInputElement>('[data-mh-seek]'),toggle=q<HTMLButtonElement>('[data-mh-toggle]');
 let phase=5;const selected=()=>hostScenes.find(s=>s.id===scene.value)??hostScenes[0];
 function setCases(){const options=selected().id==='drain'?drainCases:selected().id==='evidence'?evidenceCases:routeCases;choice.replaceChildren(...options.map(c=>new Option(c.label,c.id)));}
 function render(){const s=selected();board.innerHTML=renderMooncakeHost(s.id,choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',s.phases[phase]);q('[data-mh-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+s.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-mh-stage]').forEach(el=>{const i=Number(el.dataset.mhStage);el.textContent=String(i+1).padStart(2,'0')+' · '+s.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 scene.addEventListener('change',()=>{setCases();jump(5)});choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-mh-prev]').addEventListener('click',()=>jump(phase-1));q('[data-mh-next]').addEventListener('click',()=>jump(phase+1));q('[data-mh-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-mh-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.mhStage))));
 choice.value='host';q('[data-mh-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
