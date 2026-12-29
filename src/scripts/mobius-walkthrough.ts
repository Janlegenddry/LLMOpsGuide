import{mobiusScenes,headerCases,renderMobius}from'../lib/mobius-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountMobius(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-mobius-board]'),scene=q<HTMLSelectElement>('[data-mobius-scene]'),choice=q<HTMLSelectElement>('[data-mobius-case]'),seek=q<HTMLInputElement>('[data-mobius-seek]'),toggle=q<HTMLButtonElement>('[data-mobius-toggle]');
 let phase=5;const selected=()=>mobiusScenes.find(s=>s.id===scene.value)??mobiusScenes[0];
 function setCases(){const s=selected().id,options=s==='header'?headerCases.map(c=>({id:c.id,label:c.label})):s==='attention'?[{id:'fixture',label:'CPU fixture：两路 LSE 不相等'},{id:'equal',label:'额外教学：两路 LSE 相等'}]:[{id:'fixture',label:'CPU fixture p=[.9,.1]'},{id:'tie',label:'额外教学 p=[.5,.5]（并列）'},{id:'reverse',label:'额外教学 p=[.1,.9]（反向）'}];choice.replaceChildren(...options.map(c=>new Option(c.label,c.id)));}
 function render(){const s=selected();board.innerHTML=renderMobius(s.id,choice.value,phase);seek.value=String(phase);seek.setAttribute('aria-valuetext',s.phases[phase]);q('[data-mobius-frame]').textContent=String(phase+1).padStart(2,'0')+' · '+s.phases[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-mobius-stage]').forEach(el=>{const i=Number(el.dataset.mobiusStage);el.textContent=String(i+1).padStart(2,'0')+' · '+s.phases[i];el.setAttribute('aria-pressed',String(i===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(5,to));render()}
 function play(){if(phase===5)phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===5){clock.pause();render();return}phase++;render()},1650,()=>jump(5),()=>{clock.pause();render()});
 scene.addEventListener('change',()=>{setCases();jump(5)});choice.addEventListener('change',()=>jump(5));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-mobius-prev]').addEventListener('click',()=>jump(phase-1));q('[data-mobius-next]').addEventListener('click',()=>jump(phase+1));q('[data-mobius-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-mobius-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.mobiusStage))));
 q('[data-mobius-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
