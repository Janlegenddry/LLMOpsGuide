// A relationship reader, not an inferred execution trace. Each edge is independent.
export function mountMechanismReplay(root: HTMLElement) {
  if (root.dataset.ready) return;
  const entries = Array.from(root.querySelectorAll<HTMLElement>('[data-relation]')).map(el => el.dataset);
  if (!entries.length) return;
  const select = root.querySelector<HTMLSelectElement>('[data-replay-select]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-replay-toggle]')!;
  const reset = root.querySelector<HTMLButtonElement>('[data-replay-reset]')!;
  const target = root.querySelector<HTMLElement>('[data-replay-target]')!;
  const packet = root.querySelector<HTMLElement>('[data-replay-packet]')!;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index=0, phase=0, playing=!reduced.matches, visible=false, last=0, frame=0, displayed=-1;
  const cycle = root.querySelector<HTMLInputElement>('[data-replay-cycle]')!;
  const put=(name: string, value: string | undefined)=>{root.querySelector<HTMLElement>(`[data-replay-${name}]`)!.textContent=value||'';};
  function render() {
    const e=entries[index];
    if(displayed!==index){
      put('from',e.from); put('from-detail',e.fromDetail); put('to',e.to); put('to-detail',e.toDetail); put('label',e.label);
      put('count',`${index+1} / ${entries.length} 条关系`);displayed=index;
    }
    put('phase',phase>=.8?'关系已呈现':'沿图示关系阅读');
    target.dataset.arrived=String(phase>=.8); packet.style.left=`${Math.min(phase/.8,1)*100}%`;
    select.value=String(index); toggle.textContent=playing?'暂停':'继续播放'; toggle.setAttribute('aria-pressed',String(!playing));
  }
  function stopFrame(){if(frame) cancelAnimationFrame(frame);frame=0;last=0;}
  function tick(now:number){frame=0;if(!playing||!visible||document.hidden){last=0;return;} if(last)phase+=(now-last)/2600;last=now;if(phase>=1){if(cycle.checked)index=(index+1)%entries.length;phase=0;}render();frame=requestAnimationFrame(tick);}
  function sync(){stopFrame();if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  toggle.addEventListener('click',()=>{playing=!playing;render();sync();});
  reset.addEventListener('click',()=>{phase=0;playing=true;render();sync();});
  select.addEventListener('change',()=>{index=Number(select.value);phase=1;playing=false;render();sync();});
  const observer = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:.12});
  observer.observe(root.querySelector('[data-replay-live]')!);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{playing=!reduced.matches;if(!playing)phase=1;render();sync();});
  if(reduced.matches)phase=1;
  root.dataset.ready='true';root.querySelector<HTMLElement>('[data-replay-live]')!.hidden=false;
  root.querySelector<HTMLDetailsElement>('[data-replay-static]')!.open=false;render();
}
