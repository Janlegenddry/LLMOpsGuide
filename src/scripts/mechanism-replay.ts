import { installPlaybackControls } from './handbook-playback';
import { semanticKind } from '../lib/mechanism-animation';
export function mountMechanismReplay(root:HTMLElement){
 if(root.dataset.ready)return;
 const q=<T extends Element=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const entries=Array.from(root.querySelectorAll<HTMLElement>('[data-relation]')).map(e=>e.dataset);
 const scenes=Array.from(root.querySelectorAll<HTMLElement>('[data-flow-scene]')).map(e=>({edges:JSON.parse(e.dataset.sceneEdges!) as number[],description:e.dataset.sceneDescription!}));
 if(!entries.length||!scenes.length)return;
 const nodes=Array.from(root.querySelectorAll<SVGGElement>('[data-flow-node]')), edges=Array.from(root.querySelectorAll<SVGGElement>('[data-flow-edge]'));
 const paths=edges.map(g=>g.querySelector<SVGPathElement>('[data-flow-progress]')!);
 const lengths=paths.map(p=>p.getTotalLength());
 const packet=q<SVGGElement>('[data-flow-packet]'),select=q<HTMLSelectElement>('[data-replay-select]'),seek=q<HTMLInputElement>('[data-replay-seek]'),toggle=q<HTMLButtonElement>('[data-replay-toggle]');
 const viewport=q('.animation-viewport'),follow=q<HTMLButtonElement>('[data-replay-follow]');
 let following=true,tracked:SVGGElement|undefined,lastTracked:SVGGElement|undefined;
 function revealActive(force=false){
  if(!following||!tracked||(!force&&lastTracked===tracked))return;
  lastTracked=tracked;
  if(viewport.scrollWidth<=viewport.clientWidth)return;
  const box=tracked.getBoundingClientRect(),area=viewport.getBoundingClientRect();
  const left=area.left+viewport.clientLeft,right=left+viewport.clientWidth;
  // Only the inner scroller moves; never use scrollIntoView on a whole report.
  const next=box.left<left+12?viewport.scrollLeft+box.left-left-12:box.right>right-12?viewport.scrollLeft+box.right-right+12:viewport.scrollLeft;
  viewport.scrollLeft=Math.max(0,Math.min(viewport.scrollWidth-viewport.clientWidth,next));
 }
 function setFollowing(value:boolean){
  following=value;follow.setAttribute('aria-pressed',String(value));
  follow.textContent=value?'跟随当前节点：开':'跟随当前节点：关';
  if(value)revealActive(true);
 }
 follow.addEventListener('click',()=>setFollowing(!following));
 viewport.addEventListener('pointerdown',()=>setFollowing(false));
 viewport.addEventListener('wheel',e=>{if(e.deltaX||e.shiftKey)setFollowing(false)},{passive:true});
 viewport.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
  setFollowing(false);e.preventDefault();viewport.scrollLeft=e.key==='Home'?0:e.key==='End'?viewport.scrollWidth:viewport.scrollLeft+(e.key==='ArrowLeft'?-80:80);
 }});
 new ResizeObserver(()=>revealActive(true)).observe(viewport);
 follow.hidden=false;setFollowing(true);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene=0,position=0,hold=0,playing=!reduced.matches,visible=false,last=0,frame=0,current=-1,activeScene=-1;
 const put=(name:string,value:string)=>{const el=q(`[data-replay-${name}]`);if(el.textContent!==value)el.textContent=value;};
 function render(){const selected=scenes[scene],duration=selected.edges.length,step=Math.min(duration-1,Math.floor(position)),phase=position>=duration?1:position-step,edgeIndex=selected.edges[step],e=entries[edgeIndex],complete=position>=duration;const visited=new Set<string>();for(const i of selected.edges.slice(0,step)){visited.add(entries[i].sourceKey!);visited.add(entries[i].targetKey!);}if(phase>=.7)visited.add(e.targetKey!);
  tracked=nodes.find(n=>n.dataset.flowNode===(phase<.72?e.sourceKey:e.targetKey));
  const inScene=new Set<string>(selected.edges.flatMap(i=>[entries[i].sourceKey!,entries[i].targetKey!]));
  for(const n of nodes){const id=n.dataset.flowNode!;const state=(id===e.sourceKey&&phase<.72)||(id===e.targetKey&&phase>=.72)?'active':visited.has(id)?'seen':inScene.has(id)?'queued':'outside';if(n.dataset.state!==state){n.dataset.state=state;const t=n.querySelector('[data-flow-node-state]')!;t.textContent=state==='active'?'当前':state==='seen'?'已讲解':state==='outside'?'未选路径':'';}}
  for(let i=0;i<edges.length;i++){const stepIndex=selected.edges.indexOf(i),status=stepIndex<0?'outside':stepIndex<step?'seen':stepIndex===step?'active':'queued';if(edges[i].dataset.state!==status)edges[i].dataset.state=status;const p=paths[i];const len=lengths[i];p.setAttribute('stroke-dasharray',`${len} ${len}`);p.setAttribute('stroke-dashoffset',String(status==='seen'?0:status==='active'?len*(1-Math.min(1,phase/.72)):len));}
  const path=paths[edgeIndex],l=lengths[edgeIndex],p=path.getPointAtLength(l*Math.min(1,phase/.72));packet.setAttribute('transform',`translate(${p.x} ${p.y})`);packet.setAttribute('visibility',phase<.72?'visible':'hidden');const kind=semanticKind(e.label||'');packet.dataset.kind=kind==='kv'?'kv':kind==='control'?'control':kind==='token'?'token':'other';
  if(current!==edgeIndex||activeScene!==scene){put('transfer',`${e.from} → ${e.to} · ${e.label}`);put('scenario',selected.description);select.value=String(scene);current=edgeIndex;activeScene=scene;}
  put('from',e.from||'');put('from-note',e.fromDetail||'');put('relation',e.label||'');put('to',e.to||'');put('to-note',phase<.72?'尚未讲解目标关系':e.toDetail||'');put('step-status',complete?'本场景已讲完':phase<.72?'沿选定关系推进':'已到达目标');root.dataset.arrived=String(phase>=.72);put('detail',phase<.72?e.fromDetail||'':e.toDetail||'');put('step',complete?'本场景讲解结束':phase<.72?'数据 / 关系推进':'目标状态说明');put('count',`${step+1} / ${duration} 段`);put('mode',playing?'自动循环讲解':'已暂停');put('progress',`${Math.round(position/duration*100)}%`);seek.value=String(Math.round(position/duration*1000));toggle.textContent=playing?'暂停':'继续播放';toggle.setAttribute('aria-pressed',String(playing));toggle.setAttribute('aria-label',playing?'暂停讲解':'继续讲解');toggle.title=playing?'暂停讲解':'继续讲解';root.dataset.scene=String(scene);root.dataset.step=String(step);root.dataset.phase=phase<.72?'transit':'arrived';root.dataset.playing=String(playing);revealActive();
 }
 function stopFrame(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
 function tick(now:number){frame=0;if(!playing||!visible||document.hidden){last=0;return;}if(last){const dt=Math.min(150,now-last),duration=scenes[scene].edges.length;if(position>=duration){hold+=dt;if(hold>=1500){if(reduced.matches){playing=false;}else position=0;hold=0;}}else position=Math.min(duration,position+dt/1550);}last=now;render();if(playing)frame=requestAnimationFrame(tick);}
 function sync(){stopFrame();if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
 function jump(p:number){playing=false;hold=0;position=Math.max(0,Math.min(scenes[scene].edges.length,p));render();sync();}
 select.addEventListener('change',()=>{scene=Number(select.value);hold=0;position=0;playing=false;render();sync();});
 toggle.addEventListener('click',()=>{if(!playing&&position>=scenes[scene].edges.length){position=0;hold=0;}playing=!playing;render();sync();});
 q('[data-replay-reset]').addEventListener('click',()=>{position=0;hold=0;playing=true;render();sync();});
 q('[data-replay-prev]').addEventListener('click',()=>jump(Math.max(0,Math.ceil(position)-1)));
 q('[data-replay-next]').addEventListener('click',()=>jump(Math.min(scenes[scene].edges.length,Math.floor(position)+1)));
 seek.addEventListener('input',()=>jump(Number(seek.value)/1000*scenes[scene].edges.length));
 root.dataset.ready='true';installPlaybackControls(root);q('[data-replay-live]').removeAttribute('hidden');q('[data-replay-scenes]').removeAttribute('hidden');q('[data-replay-narration]').removeAttribute('hidden');q<HTMLDetailsElement>('[data-replay-static]').open=false;
 if(reduced.matches)position=scenes[scene].edges.length;render();
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();},{threshold:.18});io.observe(q('.animation-viewport'));document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',()=>{if(reduced.matches&&playing){playing=false;position=scenes[scene].edges.length;}render();sync();});
}
