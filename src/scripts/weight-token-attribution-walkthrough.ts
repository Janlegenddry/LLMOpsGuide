import{attributionScenes,singleCases,multipleCases,evidenceCases,renderWeightAttribution}from'../lib/weight-token-attribution-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountWeightAttribution(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-wt-board]'),scene=q<HTMLSelectElement>('[data-wt-scene]'),choice=q<HTMLSelectElement>('[data-wt-case]'),seek=q<HTMLInputElement>('[data-wt-seek]'),toggle=q<HTMLButtonElement>('[data-wt-toggle]');
 let phase=5;const selected=()=>attributionScenes.find(s=>s.id===scene.value)??attributionScenes[0];
 function setCases(){const options=selected().id==='multiple'?multipleCases:selected().id==='evidence'?evidenceCases:singleCases;choice.replaceChildren(...options.map(c=>new Option(c.label,c.id)));}
 function render(){const s=selected();board.innerHTML=renderWeightAttribution(s.id,choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',s.phases[phase]);q('[data-wt-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+s.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-wt-stage]').forEach(el=>{const i=Number(el.dataset.wtStage);el.textContent=String(i+1).padStart(2,'0')+' · '+s.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 scene.addEventListener('change',()=>{setCases();jump(5)});choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-wt-prev]').addEventListener('click',()=>jump(phase-1));q('[data-wt-next]').addEventListener('click',()=>jump(phase+1));q('[data-wt-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-wt-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.wtStage))));
 q('[data-wt-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
