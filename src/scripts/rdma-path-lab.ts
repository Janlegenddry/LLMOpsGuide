import{defaults,phases,renderPath,simulatePath,type Inputs}from '../lib/rdma-path-lab';
export function mountRdmaPath(root:HTMLElement){
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const controls=Object.fromEntries(Object.keys(defaults).map(k=>[k,q<HTMLInputElement|HTMLSelectElement>('[data-input="'+k+'"]')])) as Record<keyof Inputs,HTMLInputElement|HTMLSelectElement>;
 const seek=q<HTMLInputElement>('[data-seek]'),toggle=q<HTMLButtonElement>('[data-play=toggle]'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let phase=4,playing=!reduced.matches,visible=false,timer:ReturnType<typeof setInterval>|null=null;
 const read=()=>Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof v==='boolean'?(controls[k as keyof Inputs] as HTMLInputElement).checked:controls[k as keyof Inputs].value])) as Inputs;
 function render(){const x=read(),m=simulatePath(x);seek.value=String(phase);seek.setAttribute('aria-valuetext',phases[phase]);q('[data-frame]').textContent=(phase+1)+'/'+phases.length+' · '+phases[phase];q('[data-board]').innerHTML=renderPath(x,phase);root.dataset.phase=String(phase);root.dataset.playing=String(playing);toggle.textContent=playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(playing));root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(e=>e.setAttribute('aria-pressed',String(Number(e.dataset.stage)===phase)));
 for(const k of Object.keys(defaults) as (keyof Inputs)[]){const disabled=m.same?['network','transport','memory','control','data','device','registered','gdr'].includes(k):k==='peer'||(!m.rdma&&['memory','device','registered','gdr'].includes(k))||(k==='gdr'&&!m.gpu); controls[k].disabled=disabled;controls[k].closest('label')?.classList.toggle('inactive',disabled);}
 }
 function sync(){if(timer!==null)clearInterval(timer);timer=null;if(playing&&visible&&!document.hidden)timer=setInterval(()=>{phase=(phase+1)%phases.length;render()},1800)}
 function jump(n:number){playing=false;phase=Math.max(0,Math.min(4,n));render();sync()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(e=>e.disabled=false);
 Object.values(controls).forEach(e=>e.addEventListener('change',()=>jump(4)));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const mode=b.dataset.preset,x={...defaults,...(mode==='host'?{network:'host' as const}:mode==='tcp'?{transport:'tcp' as const}:mode==='staged'?{memory:'host' as const,gdr:false}:mode==='no-gdr'?{gdr:false}:mode==='no-device'?{network:'host' as const,device:false}:mode==='local'?{scope:'same' as const}:mode==='pd'?{workload:'pd' as const}:{})};for(const [k,v] of Object.entries(x)){const e=controls[k as keyof Inputs];if(typeof v==='boolean')(e as HTMLInputElement).checked=v;else e.value=v}jump(4)}));
 root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.addEventListener('click',()=>jump(Number(b.dataset.stage))));seek.addEventListener('input',()=>jump(Number(seek.value)));
 q('[data-play=prev]').addEventListener('click',()=>jump(phase-1));q('[data-play=next]').addEventListener('click',()=>jump(phase+1));toggle.addEventListener('click',()=>{playing=!playing;if(playing&&phase===4)phase=0;render();sync()});q('[data-play=restart]').addEventListener('click',()=>{phase=0;playing=!reduced.matches;render();sync()});
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.05}).observe(q('[data-board]'));document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{playing=false;sync()});reduced.addEventListener('change',()=>{if(reduced.matches&&playing)jump(4)});
 if(playing)phase=0;render();
}
