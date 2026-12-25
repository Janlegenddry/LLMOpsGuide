import { pdMission } from '../lib/pd-mission';
export function initLabMission() {
  const root = document.querySelector<HTMLElement>('.mission');
  if (!root || root.dataset.initialized) return;
  root.dataset.initialized = 'true';
  const el = <T extends Element=HTMLElement>(name:string)=>root.querySelector<T>(`[data-mission="${name}"]`)!;
  const put=(name:string,value:string|number)=>{el(name).textContent=String(value);};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let k=20,c=120,t=reduced.matches?80:0,playing=!reduced.matches,visible=false,raf=0,last=0,hold=0;
  const range=(name:string)=>el<HTMLInputElement>(name);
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
    put('play',playing?'暂停':'继续播放');el('play').setAttribute('aria-pressed',String(playing));
  }
  function sync(){cancelAnimationFrame(raf);raf=0;last=0;if(playing&&visible&&!document.hidden)raf=requestAnimationFrame(tick);}
  function tick(n:number){raf=0;if(!playing||!visible||document.hidden)return;if(last){const dt=Math.min(100,n-last);if(t>=500){hold+=dt;if(hold>=1500){t=0;hold=0;}}else t=Math.min(500,t+dt*500/9500);}last=n;render();raf=requestAnimationFrame(tick);}
  function seek(v:number){t=Math.max(0,Math.min(500,v));hold=0;playing=false;render();sync();}
  function set(a:number,b:number){k=a;c=b;range('kv').value=String(k);range('ctrl').value=String(c);put('kv-value',ms(k));put('ctrl-value',ms(c));root.querySelectorAll('[data-case]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.getAttribute('data-case')===(k===20&&c===120?'late-control':k===20&&c===80?'equal':k===40&&c===120?'late-kv':''))));seek(t);}
  root.querySelectorAll<HTMLButtonElement>('[data-case]').forEach(b=>b.onclick=()=>{const v=b.dataset.case;set(v==='late-kv'?40:20,v==='equal'?80:120);});
  for(const n of ['kv','ctrl'])range(n).oninput=()=>set(Number(range('kv').value),Number(range('ctrl').value));
  range('seek').oninput=()=>seek(Number(range('seek').value));
  el('play').addEventListener('click',()=>{playing=!playing;render();sync();});
  el('replay').addEventListener('click',()=>{t=0;hold=0;playing=true;render();sync();});
  el('reset').addEventListener('click',()=>{set(20,120);seek(80);});
  el('detail').addEventListener('click',()=>seek(t));
  const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();},{threshold:.05});io.observe(root.querySelector('.mission-scene')!);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;render();}sync();});window.addEventListener('pagehide',()=>{playing=false;sync();});
  el('controls').hidden=false;el('top-controls').hidden=false;render();
}
