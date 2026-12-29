import{defaults,phases,renderStateLab,type Inputs}from '../lib/mamba-state-lab';
export function mountMambaState(root:HTMLElement){
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const scope=q<HTMLSelectElement>('[data-scope]'),candidate=q<HTMLSelectElement>('[data-candidate]'),checkpoint=q<HTMLInputElement>('[data-checkpoint]'),identity=q<HTMLInputElement>('[data-identity]'),isolated=q<HTMLInputElement>('[data-isolated]'),seek=q<HTMLInputElement>('[data-seek]'),toggle=q<HTMLButtonElement>('[data-play=toggle]'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=7,playing=!reduce.matches,visible=false,timer:ReturnType<typeof setInterval>|null=null;
 function render(){const x:Inputs={scope:scope.value as Inputs['scope'],candidate:candidate.value as Inputs['candidate'],checkpoint:checkpoint.checked,identity:identity.checked,isolated:isolated.checked};q('[data-board]').innerHTML=renderStateLab(x,frame);q('[data-frame]').textContent=(frame+1)+'/8 · '+phases[frame];seek.value=String(frame);seek.setAttribute('aria-valuetext',phases[frame]);toggle.textContent=playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(playing));root.dataset.frame=String(frame);root.dataset.playing=String(playing);root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===frame)))}
 function sync(){if(timer!==null)clearInterval(timer);timer=null;if(playing&&visible&&!document.hidden)timer=setInterval(()=>{frame=(frame+1)%8;render()},1800)}
 function jump(n:number){playing=false;frame=Math.max(0,Math.min(7,n));render();sync()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(b=>b.disabled=false);
 for(const e of [scope,candidate,checkpoint,identity,isolated])e.addEventListener('change',()=>jump(7));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.preset,x={...defaults,...(id==='aligned'?{candidate:'aligned'}:id==='no-buffer'?{candidate:'aligned',checkpoint:false}:id==='shared'?{candidate:'aligned',scope:'shared',identity:false}:{})};scope.value=x.scope;candidate.value=x.candidate;checkpoint.checked=x.checkpoint;identity.checked=x.identity;isolated.checked=x.isolated;jump(7)}));
 root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.addEventListener('click',()=>jump(Number(b.dataset.stage))));seek.addEventListener('input',()=>jump(Number(seek.value)));q('[data-play=prev]').addEventListener('click',()=>jump(frame-1));q('[data-play=next]').addEventListener('click',()=>jump(frame+1));
 toggle.addEventListener('click',()=>{playing=!playing;if(playing&&frame===7)frame=0;render();sync()});q('[data-play=restart]').addEventListener('click',()=>{frame=0;playing=!reduce.matches;render();sync()});
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.05}).observe(q('[data-board]'));document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{playing=false;sync()});reduce.addEventListener('change',()=>{if(reduce.matches&&playing)jump(7)});
 if(playing)frame=0;render();
}
