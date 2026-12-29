import{coverageStages,renderNixlCoverage}from'../lib/nixl-pp-coverage-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountNixlCoverage(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-np-board]'),choice=q<HTMLSelectElement>('[data-np-case]'),seek=q<HTMLInputElement>('[data-np-seek]'),toggle=q<HTMLButtonElement>('[data-np-toggle]');
 let phase=5;
 function render(){board.innerHTML=renderNixlCoverage(choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',coverageStages[phase]);q('[data-np-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+coverageStages[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-np-step]').forEach(el=>{const i=Number(el.dataset.npStep);el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-np-prev]').addEventListener('click',()=>jump(phase-1));q('[data-np-next]').addEventListener('click',()=>jump(phase+1));q('[data-np-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-np-step]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.npStep))));
 q('[data-np-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
