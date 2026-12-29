import{defaults,phases,renderParked,type Inputs}from '../lib/parked-prefill-lab';
export function mountParkedPrefill(root:HTMLElement){
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const available=q<HTMLSelectElement>('[data-available]'),prompt=q<HTMLSelectElement>('[data-prompt]'),chunk=q<HTMLSelectElement>('[data-chunk]'),seek=q<HTMLInputElement>('[data-seek]'),toggle=q<HTMLButtonElement>('[data-play=toggle]'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let phase=5,playing=!reduce.matches,visible=false,timer:ReturnType<typeof setInterval>|null=null;
 function render(){const x:Inputs={available:Number(available.value),prompt:Number(prompt.value),chunk:Number(chunk.value)};q('[data-board]').innerHTML=renderParked(x,phase);q('[data-frame]').textContent=(phase+1)+'/6 · '+phases[phase];seek.value=String(phase);seek.setAttribute('aria-valuetext',phases[phase]);toggle.textContent=playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(playing));root.dataset.phase=String(phase);root.dataset.playing=String(playing);root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===phase)))}
 function sync(){if(timer!==null)clearInterval(timer);timer=null;if(playing&&visible&&!document.hidden)timer=setInterval(()=>{phase=(phase+1)%6;render()},1800)}
 function jump(n:number){playing=false;phase=Math.max(0,Math.min(5,n));render();sync()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(b=>b.disabled=false);
 for(const e of [available,prompt,chunk])e.addEventListener('change',()=>jump(5));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.preset,x={...defaults,...(id==='small-chunk'?{chunk:512}:id==='fit'?{prompt:1000,chunk:512}:id==='equal'?{available:3999,prompt:1000,chunk:512}:id==='below'?{available:3998,prompt:1000,chunk:512}:id==='unchunked'?{chunk:2048}:{})};available.value=String(x.available);prompt.value=String(x.prompt);chunk.value=String(x.chunk);jump(5)}));
 root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.addEventListener('click',()=>jump(Number(b.dataset.stage))));seek.addEventListener('input',()=>jump(Number(seek.value)));q('[data-play=prev]').addEventListener('click',()=>jump(phase-1));q('[data-play=next]').addEventListener('click',()=>jump(phase+1));
 toggle.addEventListener('click',()=>{playing=!playing;if(playing&&phase===5)phase=0;render();sync()});q('[data-play=restart]').addEventListener('click',()=>{phase=0;playing=!reduce.matches;render();sync()});
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.05}).observe(q('[data-board]'));document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{playing=false;sync()});reduce.addEventListener('change',()=>{if(reduce.matches&&playing)jump(5)});
 if(playing)phase=0;render();
}
