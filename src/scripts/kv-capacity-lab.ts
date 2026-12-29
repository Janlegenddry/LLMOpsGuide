import{defaults,phases,renderCapacity,type Inputs}from '../lib/kv-capacity-lab';
export function mountKvCapacity(root:HTMLElement){
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const controls=Object.fromEntries(Object.keys(defaults).map(k=>[k,q<HTMLInputElement|HTMLSelectElement>('[data-input="'+k+'"]')])) as Record<keyof Inputs,HTMLInputElement|HTMLSelectElement>;
 const seek=q<HTMLInputElement>('[data-seek]'),toggle=q<HTMLButtonElement>('[data-play=toggle]'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let phase=4,playing=!reduced.matches,visible=false,timer:ReturnType<typeof setInterval>|null=null;
 function read(){return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof v==='number'?(controls[k as keyof Inputs].value.trim()===''?NaN:Number(controls[k as keyof Inputs].value)):controls[k as keyof Inputs].value])) as Inputs}
 function render(){const x=read();const disable=new Set(x.arch==='gqa'?['latent','rope','latentBytes','ropeBytes']:['heads','dim','kBytes','vBytes']);if(x.swa===0)disable.add('window');
 for(const k of Object.keys(defaults) as (keyof Inputs)[]){controls[k].disabled=disable.has(k);controls[k].closest('label')?.classList.toggle('inactive',disable.has(k))}
 try{q('[data-board]').innerHTML=renderCapacity(x,phase);q('[data-invalid]').textContent='';}catch(e){q('[data-board]').innerHTML='';q('[data-invalid]').textContent=e instanceof Error?e.message:'输入无效';playing=false;sync()}
 seek.value=String(phase);seek.setAttribute('aria-valuetext',phases[phase]);q('[data-frame]').textContent=(phase+1)+'/'+phases.length+' · '+phases[phase];root.dataset.phase=String(phase);root.dataset.playing=String(playing);toggle.textContent=playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(playing));root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(e=>e.setAttribute('aria-pressed',String(Number(e.dataset.stage)===phase)));
 }
 function sync(){if(timer!==null)clearInterval(timer);timer=null;if(playing&&visible&&!document.hidden)timer=setInterval(()=>{phase=(phase+1)%phases.length;render()},1800)}
 function jump(n:number){playing=false;phase=Math.max(0,Math.min(4,n));render();sync()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(e=>e.disabled=false);
 Object.values(controls).forEach(e=>e.addEventListener(e.tagName==='INPUT'?'input':'change',()=>jump(4)));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.preset;const x={...defaults,...(id==='mla'?{arch:'mla',full:60,layout:'replicate'}:id==='swa'?{seq:8193,full:24,swa:24,window:2048,stateMiB:32}:id==='group'?{tp:16,layout:'group'}:id==='wrong'?{tp:16,layout:'shard'}:id==='over'?{concurrency:8,budgetGiB:8}:id==='fp8'?{kBytes:1,vBytes:1}:{} as Partial<Inputs>)};Object.entries(x).forEach(([k,v])=>controls[k as keyof Inputs].value=String(v));jump(4)}));
 root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.addEventListener('click',()=>jump(Number(b.dataset.stage))));seek.addEventListener('input',()=>jump(Number(seek.value)));q('[data-play=prev]').addEventListener('click',()=>jump(phase-1));q('[data-play=next]').addEventListener('click',()=>jump(phase+1));
 toggle.addEventListener('click',()=>{playing=!playing;if(playing&&phase===4)phase=0;render();sync()});q('[data-play=restart]').addEventListener('click',()=>{phase=0;playing=!reduced.matches;render();sync()});
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.05}).observe(q('[data-board]'));document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',()=>{playing=false;sync()});reduced.addEventListener('change',()=>{if(reduced.matches&&playing)jump(4)});
 if(playing)phase=0;render();
}
