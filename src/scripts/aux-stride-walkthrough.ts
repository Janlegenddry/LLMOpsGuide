import {auxCases,auxStages,renderAux} from '../lib/aux-stride-walkthrough';
import {visibleLabClock} from './visible-lab-clock';
export function mountAuxStride(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-aux-board]'),select=q<HTMLSelectElement>('[data-aux-case]'),seek=q<HTMLInputElement>('[data-aux-seek]'),toggle=q<HTMLButtonElement>('[data-aux-toggle]');
 let phase=4;const selected=()=>auxCases.find(c=>c.id===select.value)??auxCases[0];
 function render(){board.innerHTML=renderAux(selected(),phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',auxStages[phase]);q('[data-aux-frame]').textContent=auxStages[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-aux-stage]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.auxStage)===phase)))}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(4,to));render()}
 function play(){if(phase===4)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===4){clock.pause();render();return}phase++;render()},1650,()=>jump(4),()=>{clock.pause();render()});
 select.addEventListener('change',()=>jump(4));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());
 q('[data-aux-prev]').addEventListener('click',()=>jump(phase-1));q('[data-aux-next]').addEventListener('click',()=>jump(phase+1));q('[data-aux-replay]').addEventListener('click',()=>{phase=0;play()});
 root.querySelectorAll<HTMLButtonElement>('[data-aux-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.auxStage))));
 q('[data-aux-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
