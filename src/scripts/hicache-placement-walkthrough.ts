import{placementScenes,prefixCases,localCases,serviceCases,renderHiCachePlacement}from'../lib/hicache-placement-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountHiCachePlacement(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-hp-board]'),scene=q<HTMLSelectElement>('[data-hp-scene]'),choice=q<HTMLSelectElement>('[data-hp-case]'),seek=q<HTMLInputElement>('[data-hp-seek]'),toggle=q<HTMLButtonElement>('[data-hp-toggle]');
 let phase=5;const selected=()=>placementScenes.find(s=>s.id===scene.value)??placementScenes[0];
 function setCases(){const options=selected().id==='local'?localCases:selected().id==='service'?serviceCases:prefixCases;choice.replaceChildren(...options.map(c=>new Option(c.label,c.id)));}
 function render(){const s=selected();board.innerHTML=renderHiCachePlacement(s.id,choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',s.phases[phase]);q('[data-hp-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+s.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-hp-stage]').forEach(el=>{const i=Number(el.dataset.hpStage);el.textContent=String(i+1).padStart(2,'0')+' · '+s.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 scene.addEventListener('change',()=>{setCases();jump(5)});choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-hp-prev]').addEventListener('click',()=>jump(phase-1));q('[data-hp-next]').addEventListener('click',()=>jump(phase+1));q('[data-hp-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-hp-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.hpStage))));
 q('[data-hp-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
