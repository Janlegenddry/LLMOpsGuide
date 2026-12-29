import{backupFixtures,backupStages,backupMaxPhase,renderBackup}from'../lib/backup-lock-walkthrough';
import{visibleLabClock}from'./visible-lab-clock';
export function mountBackupLock(root:HTMLElement){
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const board=q('[data-backup-board]'),select=q<HTMLSelectElement>('[data-backup-case]'),seek=q<HTMLInputElement>('[data-backup-seek]'),toggle=q<HTMLButtonElement>('[data-backup-toggle]');
 let phase=7;const selected=()=>backupFixtures.find(c=>c.id===select.value)??backupFixtures[0],max=()=>backupMaxPhase(selected());
 function render(){board.innerHTML=renderBackup(selected(),phase);seek.max=String(max());seek.value=String(phase);seek.setAttribute('aria-valuetext',backupStages[phase]);q('[data-backup-frame]').textContent=backupStages[phase];toggle.textContent=clock.playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(clock.playing));root.dataset.phase=String(phase);root.dataset.playing=String(clock.playing);root.querySelectorAll<HTMLButtonElement>('[data-backup-stage]').forEach(el=>{el.disabled=Number(el.dataset.backupStage)>max();el.setAttribute('aria-pressed',String(Number(el.dataset.backupStage)===phase))})}
 function jump(to:number){clock.pause();phase=Math.max(0,Math.min(max(),to));render()}
 function play(){if(phase===max())phase=0;clock.play();render()}
 const clock=visibleLabClock([board],()=>{if(phase===max()){clock.pause();render();return}phase++;render()},1650,()=>jump(max()),()=>{clock.pause();render()});
 select.addEventListener('change',()=>jump(max()));seek.addEventListener('input',()=>jump(Number(seek.value)));toggle.addEventListener('click',()=>clock.playing?jump(phase):play());q('[data-backup-prev]').addEventListener('click',()=>jump(phase-1));q('[data-backup-next]').addEventListener('click',()=>jump(phase+1));q('[data-backup-replay]').addEventListener('click',()=>{phase=0;play()});root.querySelectorAll<HTMLButtonElement>('[data-backup-stage]').forEach(el=>el.addEventListener('click',()=>jump(Number(el.dataset.backupStage))));
 q('[data-backup-controls]').hidden=false;root.dataset.ready='true';if(!clock.reduced){phase=0;clock.play()}render();
}
