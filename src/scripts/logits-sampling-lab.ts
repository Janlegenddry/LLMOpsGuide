import{defaults,phases,renderSampling,type Inputs}from '../lib/logits-sampling-lab';
export function mountLogitsSampling(root:HTMLElement){
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const inputs=['row','temperature','k','p','u'] as const,controls=Object.fromEntries(inputs.map(k=>[k,q<HTMLInputElement|HTMLSelectElement>('[data-'+k+']')])) as Record<keyof Inputs,HTMLInputElement|HTMLSelectElement>;
 const seek=q<HTMLInputElement>('[data-seek]'),toggle=q<HTMLButtonElement>('[data-play=toggle]'),media=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=10,timer:ReturnType<typeof setInterval>|null=null,visible=false,playing=!media.matches;
 function render(){const x=Object.fromEntries(inputs.map(k=>[k,Number(controls[k].value)])) as Inputs;seek.value=String(frame);seek.setAttribute('aria-valuetext',phases[frame]);q('[data-frame]').textContent=(frame+1)+'/'+phases.length+' · '+phases[frame];q('[data-board]').innerHTML=renderSampling(x,frame);root.dataset.frame=String(frame);root.dataset.playing=String(playing);toggle.textContent=playing?'暂停':'播放';toggle.setAttribute('aria-pressed',String(playing));q('[data-u-value]').textContent=x.u.toFixed(3);root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===frame)));}
 function sync(){if(timer!==null)clearInterval(timer);timer=null;if(playing&&visible&&!document.hidden)timer=setInterval(()=>{frame=(frame+1)%phases.length;render()},1500)}
 function pause(){playing=false;sync()}
 function jump(n:number){pause();frame=Math.max(0,Math.min(phases.length-1,n));render()}
 root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]').forEach(e=>e.disabled=false);
 inputs.forEach(k=>controls[k].addEventListener(k==='u'?'input':'change',()=>jump(10)));
 root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const x={...defaults,...(b.dataset.preset==='greedy'?{temperature:0}:b.dataset.preset==='cold'?{temperature:.5}:b.dataset.preset==='wide'?{k:6,p:1,u:.95}:{})};inputs.forEach(k=>controls[k].value=String(x[k]));jump(10)}));
 root.querySelectorAll<HTMLButtonElement>('[data-stage]').forEach(b=>b.addEventListener('click',()=>jump(Number(b.dataset.stage))));
 seek.addEventListener('input',()=>jump(Number(seek.value)));q('[data-play=prev]').addEventListener('click',()=>jump(frame-1));q('[data-play=next]').addEventListener('click',()=>jump(frame+1));
 toggle.addEventListener('click',()=>{playing=!playing;if(playing&&frame===10)frame=0;render();sync()});q('[data-play=restart]').addEventListener('click',()=>{frame=0;playing=!media.matches;render();sync()});
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.05}).observe(q('[data-board]'));
 document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',pause);media.addEventListener('change',()=>{if(media.matches&&playing){pause();frame=10;render()}});
 if(playing)frame=0;render();
}
