import {installPlaybackControls} from './handbook-playback';
import { pdMission } from '../lib/pd-mission';
import type { LabCinema } from './lab-cinema-scene';
export function initLabMission() {
  const playbackRoot=document.querySelector<HTMLElement>(".mission");if(playbackRoot)installPlaybackControls(playbackRoot);
  const root = document.querySelector<HTMLElement>('.mission');
  if (!root || root.dataset.initialized) return;
  root.dataset.initialized = 'true';
  const el = <T extends Element=HTMLElement>(name:string)=>root.querySelector<T>(`[data-mission="${name}"]`)!;
  const put=(name:string,value:string|number)=>{el(name).textContent=String(value);};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let k=20,c=120,t=reduced.matches?80:0,playing=!reduced.matches,visible=false,raf=0,last=0,hold=0;
  const range=(name:string)=>el<HTMLInputElement>(name);
  let cinema:LabCinema|undefined,loading=false,view=reduced.matches?'diagram':'film',unavailable=false,lastPaint=0;
  const poster=el('cinema-poster');const stage=el('cinema-stage'),svg=root.querySelector<SVGSVGElement>('.mission-svg')!,host=el('cinema-host');
  function selectView(next:string){
    view=next;root.querySelectorAll<HTMLButtonElement>('[data-cinema-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.cinemaView===view)));
    if(next==='diagram'||!cinema){stage.hidden=true;poster.hidden=true;svg.style.display='block';}
    else{stage.hidden=false;poster.hidden=true;svg.style.display='none';cinema.setFree(next==='free');cinema.draw(k,c,t);}
    el('cinema-note').textContent=next==='free'?'拖拽旋转 · 滚轮缩放 · 时间仍与当前场景同步':'实景化建模 · 蓝色 KV / 青色控制 · 非真实机房';
  }
  async function startCinema(){
    if(cinema||loading||unavailable||reduced.matches)return;
    loading=true;put('poster-note','正在载入实时 3D 场景…');
    try{const {LabCinema}=await import('./lab-cinema-scene');cinema=new LabCinema(host,()=>{unavailable=true;cinema?.dispose();cinema=undefined;selectView('diagram');el('cinema-note').textContent='WebGL 已中断，保留拓扑与全部控制。';root.querySelectorAll<HTMLButtonElement>('[data-cinema-view]:not([data-cinema-view=diagram])').forEach(b=>b.disabled=true);});selectView(view);el('cinema-controls').hidden=false;render();}
    catch(err){unavailable=true;selectView('diagram');el('cinema-controls').hidden=false;el('cinema-note').textContent='实时 3D 未能载入，已切换完整二维拓扑；时间轴、证据与控制保持可用。';root.querySelectorAll<HTMLButtonElement>('[data-cinema-view]:not([data-cinema-view=diagram])').forEach(b=>b.disabled=true);console.warn('Cinema unavailable',err);}
    finally{loading=false;sync();}
  }
  root.querySelectorAll<HTMLButtonElement>('[data-cinema-view]').forEach(b=>b.onclick=()=>selectView(b.dataset.cinemaView!));

  const ms=(n:number)=>Math.floor(n)+' ms';
  function render(){
    const m=pdMission(k,c,t), now=Math.floor(t);
    put('time',now);put('cursor',ms(t));range('seek').value=String(now);
    put('groups',m.groups);put('wait',Math.floor(m.wait));put('end',ms(m.end));put('ctrl-end',ms(c));put('ready-at',ms(m.ready));
    const label=m.ok?'可接管':m.groups===4?'等控制消息':m.control?'等剩余 KV':'数据与控制未齐';
    put('state',label);el('state').dataset.tone=m.ok?'ready':'wait';
    put('d-label',m.ok?'两项齐备':m.groups===4?'等控制':m.control?'等 KV':'接收中');
    put('gate-label',label);el('gate').setAttribute('data-ready',String(m.ok));
    el('core').setAttribute('fill',m.ok?'#abddbd':'#f1dcc0');el('core').setAttribute('stroke',m.ok?'#38815a':'#b78949');
    put('evidence',m.ok?`${ms(t)}：KV 4/4、控制已匹配，可接管；不等于响应完成。`:m.groups===4?`${ms(t)}：KV 已到齐，控制尚未到达。`:m.control?`${ms(t)}：控制已到达，仍缺 ${4-m.groups} 组 KV。`:`${ms(t)}：已收到 ${m.groups}/4 组 KV，控制未到。`);
    root.querySelectorAll<SVGGElement>('[data-slot]').forEach(g=>g.setAttribute('data-arrived',String(Number(g.dataset.slot)<=m.groups)));
    root.querySelectorAll<SVGGElement>('[data-packet]').forEach(g=>{
      const n=Number(g.dataset.packet),p=(t-(n-1)*k)/k;
      g.setAttribute('visibility',p>=0&&p<1?'visible':'hidden');
      g.setAttribute('transform',`translate(${190+340*Math.max(0,Math.min(1,p))} ${91+(n-1)*23})`);
    });
    const control=el('control-packet');control.setAttribute('visibility',m.control?'hidden':'visible');control.setAttribute('transform',`translate(${190+340*(c?Math.min(1,t/c):1)} 220)`);
    const bar=(n:string,s:number,e:number)=>{const b=el<HTMLElement>(n);b.style.left=s/5+'%';b.style.width=Math.max(0,e-s)/5+'%';};
    bar('kv-bar',0,Math.min(t,m.end));bar('ctrl-bar',0,Math.min(t,c));bar('wait-bar',m.start,Math.min(t,m.ready));
    for(let i=1;i<=3;i++)el('cursor'+i).style.left=t/5+'%';
    el('detail').setAttribute('href',el<HTMLAnchorElement>('detail').href.split('?')[0]+`?kv=${k}&control=${c}&t=${now}#timeline`);
    if(cinema&&view!=='diagram'&&visible){
      const now=performance.now();if(!playing||now-lastPaint>=33){lastPaint=now;cinema.draw(k,c,t);put('cinema-shot',host.dataset.shot||'实时 3D');put('cinema-state',label+' · '+m.groups+'/4 KV · '+ms(m.wait)+' 额外等待');}
    }
    put('film-play',playing?'暂停':'继续');put('play',playing?'暂停':'继续播放');el('play').setAttribute('aria-pressed',String(playing));
  }
  function sync(){cancelAnimationFrame(raf);raf=0;last=0;if(playing&&visible&&!document.hidden&&(view!=='film'||cinema||unavailable))raf=requestAnimationFrame(tick);}
  function tick(n:number){raf=0;if(!playing||!visible||document.hidden)return;if(last){const dt=Math.min(100,n-last);const end=view==='diagram'?500:Math.min(500,Math.max(4*k,c)+45);if(t>=end){hold+=dt;if(hold>=1600){if(reduced.matches)playing=false;else t=0;hold=0;}}else t=Math.min(end,t+dt*end/18000);}last=n;render();if(playing)raf=requestAnimationFrame(tick);}
  function seek(v:number){t=Math.max(0,Math.min(500,v));hold=0;playing=false;render();sync();}
  function set(a:number,b:number){k=a;c=b;range('kv').value=String(k);range('ctrl').value=String(c);put('kv-value',ms(k));put('ctrl-value',ms(c));root.querySelectorAll('[data-case]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.getAttribute('data-case')===(k===20&&c===120?'late-control':k===20&&c===80?'equal':k===40&&c===120?'late-kv':''))));seek(t);}
  root.querySelectorAll<HTMLButtonElement>('[data-case]').forEach(b=>b.onclick=()=>{const v=b.dataset.case;set(v==='late-kv'?40:20,v==='equal'?80:120);});
  for(const n of ['kv','ctrl'])range(n).oninput=()=>set(Number(range('kv').value),Number(range('ctrl').value));
  range('seek').oninput=()=>seek(Number(range('seek').value));
  for(const name of ['play','film-play']) el(name).addEventListener('click',()=>{playing=!playing;render();sync();});
  for(const name of ['replay','film-replay']) el(name).addEventListener('click',()=>{t=0;hold=0;playing=true;render();sync();});
  el('reset').addEventListener('click',()=>{set(20,120);seek(80);});
  el('expand').addEventListener('click',async()=>{try{if(document.fullscreenElement===stage)await document.exitFullscreen();else await stage.requestFullscreen();}catch{el('cinema-note').textContent='浏览器不允许全屏，仍可在页面中观看。';}});
  document.addEventListener('fullscreenchange',()=>{const fullscreen=document.fullscreenElement===stage;put('expand',fullscreen?'退出全屏':'⛶ 全屏');if(fullscreen)visible=true;else{const rect=el('cinema-stage').getBoundingClientRect();visible=rect.bottom>0&&rect.top<innerHeight;}cinema?.draw(k,c,t);sync();});

  el('detail').addEventListener('click',()=>seek(t));
  const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting||document.fullscreenElement===stage;if(visible)void startCinema();sync();},{threshold:.05});io.observe(root.querySelector('.mission-scene')!);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;selectView('diagram');render();}else if(visible){void startCinema();}sync();});window.addEventListener('pagehide',e=>{playing=false;sync();if(!e.persisted){io.disconnect();cinema?.dispose();}});
  if(reduced.matches){poster.hidden=true;}else{svg.style.display='none';}el('controls').hidden=false;el('top-controls').hidden=false;render();
}
