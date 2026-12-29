import{simulatorScenes,intentCases,dpCases,calibrationCases,renderSimulator}from'../lib/sglang-simulator-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountSimulator(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-si-board]'),scene=q<HTMLSelectElement>('[data-si-scene]'),choice=q<HTMLSelectElement>('[data-si-case]'),seek=q<HTMLInputElement>('[data-si-seek]'),toggle=q<HTMLButtonElement>('[data-si-toggle]');
 let phase=5;const selected=()=>simulatorScenes.find(s=>s.id===scene.value)??simulatorScenes[0];
 function setCases(){const options=selected().id==='dp'?dpCases:selected().id==='calibration'?calibrationCases:intentCases;choice.replaceChildren(...options.map(c=>new Option(c.label,c.id)));}
 function render(){const s=selected();board.innerHTML=renderSimulator(s.id,choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',s.phases[phase]);q('[data-si-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+s.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-si-stage]').forEach(el=>{const i=Number(el.dataset.siStage);el.textContent=String(i+1).padStart(2,'0')+' · '+s.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 scene.addEventListener('change',()=>{setCases();jump(5)});choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-si-prev]').addEventListener('click',()=>jump(phase-1));q('[data-si-next]').addEventListener('click',()=>jump(phase+1));q('[data-si-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-si-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.siStage))));
 q('[data-si-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
