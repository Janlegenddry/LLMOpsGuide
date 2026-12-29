import{nimbusScenes,planCases,cutoffCases,evidenceCases,renderNimbus}from'../lib/nimbus-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountNimbus(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-nb-board]'),scene=q<HTMLSelectElement>('[data-nb-scene]'),choice=q<HTMLSelectElement>('[data-nb-case]'),seek=q<HTMLInputElement>('[data-nb-seek]'),toggle=q<HTMLButtonElement>('[data-nb-toggle]');
 let phase=5;const selected=()=>nimbusScenes.find(s=>s.id===scene.value)??nimbusScenes[0];
 function setCases(){const options=selected().id==='cutoff'?cutoffCases:selected().id==='evidence'?evidenceCases:planCases;choice.replaceChildren(...options.map(c=>new Option(c.label,c.id)));}
 function render(){const s=selected();board.innerHTML=renderNimbus(s.id,choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',s.phases[phase]);q('[data-nb-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+s.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-nb-stage]').forEach(el=>{const i=Number(el.dataset.nbStage);el.textContent=String(i+1).padStart(2,'0')+' · '+s.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 scene.addEventListener('change',()=>{setCases();jump(5)});choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-nb-prev]').addEventListener('click',()=>jump(phase-1));q('[data-nb-next]').addEventListener('click',()=>jump(phase+1));q('[data-nb-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-nb-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.nbStage))));
 choice.value='cold';q('[data-nb-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
