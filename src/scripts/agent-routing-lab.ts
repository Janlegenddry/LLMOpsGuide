import {visibleLabClock} from './visible-lab-clock';
import {defaultRouting,compareRouting,routingFrame,routingBreakdown,routingStage,type RoutingConfig,type PolicyRun} from '../lib/agent-routing-lab';
const phaseLabels:Record<string,string>={'not-arrived':'未到达','gateway':'网关等待','p-queue':'P 等待','prefill':'P 计算','transfer':'KV 传输','d-queue':'D 等待','decode':'D 首次计算','first-token':'已出首 token / 槽仍占用','released':'完成 / 归还槽'};
const slotLabels:Record<string,string>={free:'可用',background:'背景运行',reserved:'在途预留',decoding:'首次计算',output:'已出首 token'};
export function mountAgentRouting(root:HTMLElement){
  const lookup=<T extends HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  const configFields=[...root.querySelectorAll<HTMLSelectElement>('[data-config]')];
  const follow=lookup<HTMLSelectElement>('[data-follow]'),timeline=lookup<HTMLInputElement>('[data-time]'),toggle=lookup<HTMLButtonElement>('[data-player="toggle"]');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let config={...defaultRouting},sim=compareRouting(config),tick=0,selected='A',hold=0;
  const text=(scope:Element,selector:string,value:string|number)=>{const n=scope.querySelector<HTMLElement>(selector);if(n&&n.textContent!==String(value))n.textContent=String(value);};
  const chips=(node:HTMLElement,items:{id:string;label:string}[],empty:string)=>{
    const sig=JSON.stringify(items)+'|'+empty;
    if(node.dataset.chipsSig!==sig){
      node.dataset.chipsSig=sig;
      node.replaceChildren();
      if(!items.length){const small=document.createElement('small');small.textContent=empty;node.append(small);}
      for(const item of items){const el=document.createElement('b');el.className='routing-chip '+(item.id==='背景'?'bg':item.id);el.textContent=item.label;el.dataset.request=item.id;node.append(el);}
    }
    node.querySelectorAll<HTMLElement>('[data-request]').forEach(chip=>chip.toggleAttribute('data-selected',chip.dataset.request===selected));
  };
  function renderBoard(board:HTMLElement,run:PolicyRun){
    const f=routingFrame(run,config,tick),r=run.requests.find(r=>r.id===selected)||run.requests[0];
    text(board,'[data-route-result]',(r.first-r.arrive)+' tick');
    text(board,'[data-route-pick]',r.id+' · P'+r.p+' → D'+r.d+'/槽'+(r.slot+1));
    text(board,'[data-route-stage]','当前：'+phaseLabels[routingStage(r,tick)]);
    text(board,'[data-route-reason]',(run.policy==='prefix'?'声明命中 P0 '+config.p0Hit+' / P1 50':'入场时 P0 '+r.work[0]+'+'+r.miss[0]+' / P1 '+r.work[1]+'+'+r.miss[1]+' token')+'；实际复用 '+r.hit+'/100 · 网关等 '+(r.admit-r.arrive)+' tick');
    const box=(key:string)=>board.querySelector<HTMLElement>('[data-chip-box="'+key+'"]')!;
    chips(box('gateway'),f.gateway.map(id=>({id,label:id+' 等准入'})),'当前无等待');
    chips(box('transfer'),f.transfer.map(x=>({id:x.id,label:x.id+' KV '+x.step+'/2'})),'当前无传输');
    chips(box('dqueue'),f.dqueue.map(id=>({id,label:id+' 等槽'})),'无 D 等待');
    chips(box('done'),f.done.map(id=>({id,label:id+' 完成'})),'暂无完成');
    f.p.forEach((p,i)=>{
      const node=board.querySelector<HTMLElement>('[data-p-worker="'+i+'"]')!,advertised=i===0?config.p0Hit:50,valid=i!==0||config.valid;
      text(node,'[data-p-work]','剩 '+p.work+' tok');
      text(node,'[data-cache-label]',valid?advertised+' / 100 token 命中':'声明 '+advertised+'；可确认 0');
      const strip=node.querySelector<HTMLElement>('[data-cache-strip]')!;strip.dataset.invalid=String(!valid);
      strip.querySelectorAll<HTMLElement>('i').forEach((el,n)=>el.style.setProperty('--fill',Math.max(0,Math.min(100,(advertised-n*10)*10))+'%'));
      text(node,'[data-p-active]',p.active||'空闲');node.toggleAttribute('data-active',!!p.active);
      chips(node.querySelector<HTMLElement>('[data-p-queue]')!,p.waiting.map(id=>({id,label:id+' 等 P'})),'无等待请求');
    });
    f.d.forEach((slots,i)=>{
      const node=board.querySelector<HTMLElement>('[data-d-worker="'+i+'"]')!;text(node,'[data-d-cap]',config.dSlots+' 槽');
      node.querySelectorAll<HTMLElement>('[data-d-slot]').forEach((slot,j)=>{
        slot.hidden=j>=slots.length;if(slot.hidden)return;
        const s=slots[j];slot.dataset.slotState=s.state;text(slot,'strong',s.id||'空闲');text(slot,'span',slotLabels[s.state]);slot.toggleAttribute('data-selected',s.id===selected);
      });
    });
    const steps=routingBreakdown(r);text(board,'[data-breakdown-request]',r.id);steps.forEach((v,i)=>text(board,'[data-timing-index="'+i+'"]',v));text(board,'[data-timing-formula]',steps.join(' + ')+' = '+(r.first-r.arrive));
  }
  function render(){
    text(root,'[data-clock]',tick+' / '+sim.maxTick+' tick');
    timeline.max=String(sim.maxTick);timeline.value=String(tick);timeline.setAttribute('aria-valuetext',tick+' / '+sim.maxTick+' 教学 tick');
    const a=sim.prefix.requests.find(r=>r.id===selected)!,b=sim.aware.requests.find(r=>r.id===selected)!,at=a.first-a.arrive,bt=b.first-b.arrive;
    text(root,'[data-compare]',selected+' · A '+at+' / B '+bt+' tick · '+(at===bt?'持平':at>bt?'B 少 '+(at-bt):'B 多 '+(bt-at))+' tick');
    renderBoard(lookup('[data-policy="prefix"]'),sim.prefix);renderBoard(lookup('[data-policy="aware"]'),sim.aware);
    root.querySelectorAll<HTMLElement>('[data-arrivals] [data-request-id]').forEach(el=>el.toggleAttribute('data-selected',el.dataset.requestId===selected));
  }
  function pause(){clock.pause();toggle.textContent='播放';toggle.setAttribute('aria-pressed','false');}
  const clock=visibleLabClock(root.querySelectorAll('[data-policy]'),()=>{if(tick>=sim.maxTick){if(++hold<3)return;tick=0;hold=0;}else tick++;render();},480,()=>{pause();tick=sim.maxTick;render()},pause);
  function play(){if(clock.playing)return;hold=0;if(tick>=sim.maxTick){tick=0;render()}toggle.textContent='暂停';toggle.setAttribute('aria-pressed','true');clock.play();}
  function refreshArrivals(){
    follow.replaceChildren();
    const group=lookup('[data-arrivals]');group.replaceChildren();
    for(const r of sim.prefix.requests){
      const option=document.createElement('option');option.value=r.id;option.textContent=r.id;follow.append(option);
      const row=document.createElement('span');row.dataset.requestId=r.id;
      const id=document.createElement('b');id.textContent=r.id;const arrive=document.createElement('small');arrive.textContent='@'+r.arrive;const tok=document.createElement('i');tok.textContent='100 tok';row.append(id,arrive,tok);group.append(row);
    }
    if(!sim.prefix.requests.some(r=>r.id===selected))selected='A';follow.value=selected;
  }
  function readConfig():RoutingConfig{
    const get=(key:string)=>lookup<HTMLSelectElement>('[data-config="'+key+'"]').value;
    return {workload:get('workload') as RoutingConfig['workload'],p0Hit:Number(get('p0Hit')),p0Work:Number(get('p0Work')),valid:get('valid')==='true',dSlots:Number(get('dSlots')) as 1|2};
  }
  function recalc(){pause();config=readConfig();sim=compareRouting(config);tick=0;refreshArrivals();render();}
  function setPreset(key:string){
    const presets:Record<string,RoutingConfig>={work:{...defaultRouting,workload:'single'},control:{...defaultRouting,workload:'single',p0Work:10},invalid:{...defaultRouting,workload:'single',valid:false},capacity:{...defaultRouting,workload:'single',dSlots:1},slower:{...defaultRouting,workload:'single',p0Hit:0,p0Work:0,dSlots:1}};
    const preset=presets[key];if(!preset)return;
    for(const field of configFields)field.value=String(preset[field.dataset.config as keyof RoutingConfig]);recalc();
  }
  for(const el of root.querySelectorAll<HTMLElement>('fieldset[data-routing-config], [data-player], [data-time], [data-follow], [data-preset]'))el.removeAttribute('disabled');
  for(const field of configFields)field.addEventListener('change',recalc);
  follow.addEventListener('change',()=>{selected=follow.value;render();});
  toggle.addEventListener('click',()=>!clock.playing?play():pause());
  for(const [name,step] of [['prev',-1],['next',1]] as const)lookup('[data-player="'+name+'"]').addEventListener('click',()=>{pause();tick=Math.max(0,Math.min(sim.maxTick,tick+step));render();});
  lookup('[data-player="reset"]').addEventListener('click',()=>{pause();tick=0;render();if(!motion.matches)play();});
  lookup('[data-player="first"]').addEventListener('click',()=>{pause();tick=Math.max(sim.prefix.requests.find(r=>r.id===selected)!.first,sim.aware.requests.find(r=>r.id===selected)!.first);render();});
  timeline.addEventListener('input',()=>{pause();tick=Number(timeline.value);render();});
  for(const button of root.querySelectorAll<HTMLButtonElement>('[data-preset]'))button.addEventListener('click',()=>setPreset(button.dataset.preset||''));
  refreshArrivals();if(motion.matches)tick=sim.maxTick;render();root.dataset.ready='true';if(!motion.matches)play();
}
