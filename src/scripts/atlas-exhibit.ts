import type {AtlasScene,AtlasView} from './atlas-scene';
import {canAutoLoadScene} from '../lib/automatic-motion';
export function initAtlasExhibit(root:HTMLElement){
 if(root.dataset.atlasReady)return;root.dataset.atlasReady='initial';root.dataset.atlasView='compute';
 const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
 const host=q('[data-atlas-canvas]'),poster=q<HTMLImageElement>('[data-atlas-poster]'),controls=q('[data-atlas-controls]'),stage=q('[data-atlas-stage]');
 const tabs=[...root.querySelectorAll<HTMLAnchorElement>('[data-atlas-tab]')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene:AtlasScene|undefined,visible=false,loading=false,failed=false,playing=!reduced.matches,wantsPlay=true,pageActive=true,orbit=false,view:AtlasView='compute',raf=0,last=0,time=0;
 const play=q<HTMLButtonElement>('[data-atlas-play]'),orbitButton=q<HTMLButtonElement>('[data-atlas-orbit]');
 function update(){root.dataset.atlasPlaying=String(playing);play.setAttribute('aria-pressed',String(playing));play.title=playing?'暂停展台':'继续展台';play.setAttribute('aria-label',play.title);play.innerHTML=playing?'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>':'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m5 3 8 5-8 5z" fill="currentColor"/></svg>';orbitButton.setAttribute('aria-pressed',String(orbit));}
 function setCaption(v:AtlasView){const i=tabs.findIndex(t=>t.dataset.atlasTab===v),tab=tabs[i];view=v;root.dataset.atlasView=v;tabs.forEach(t=>t===tab?t.setAttribute('aria-current','true'):t.removeAttribute('aria-current'));q('[data-atlas-serial]').textContent=String(i+1).padStart(2,'0')+' / 03';q('[data-atlas-title]').textContent=tab.dataset.atlasTitle!;q('[data-atlas-detail]').textContent=tab.dataset.atlasDetail!;q<HTMLAnchorElement>('[data-atlas-link]').href=tab.dataset.atlasHref!;}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=last=0;}
 function schedule(){stop();if(reduced.matches){enterReduced();return;}if(scene&&playing&&visible&&pageActive&&!document.hidden)raf=requestAnimationFrame(tick);}
 function tick(n:number){raf=0;if(reduced.matches){enterReduced();return;}if(!scene||!playing||!visible||!pageActive||document.hidden)return;if(last)time+=Math.min(100,n-last)/1000;last=n;scene.draw(time,orbit);root.dataset.atlasTime=String(Math.round(time*1000));raf=requestAnimationFrame(tick);}
 // A live media-query change can be observed by a RAF before its change
 // callback is delivered (and some engines coalesce that callback). Reconcile
 // the actual state, not just the scheduling condition, in either path.
 function enterReduced(){if(root.dataset.atlasReady==='reduce')return;setCaption('compute');playing=false;orbit=false;time=0;root.dataset.atlasTime='0';root.dataset.atlasReady='reduce';root.dataset.atlasPlaying='false';stop();const previous=scene;scene=undefined;previous?.dispose();host.hidden=true;poster.hidden=false;controls.hidden=true;q('[data-atlas-mode]').textContent='静态场景 · 可进入对应实验';}
 function fallback(){if(reduced.matches){enterReduced();return;}setCaption('compute');failed=true;scene?.dispose();scene=undefined;host.hidden=true;poster.hidden=false;controls.hidden=true;root.dataset.atlasReady='fallback';q('[data-atlas-mode]').textContent='静态场景 · 可进入对应实验';stop();}
 const admissible=()=>canAutoLoadScene({reduced:reduced.matches,visible,pageActive,documentHidden:document.hidden});
 async function start(){if(scene||loading||failed||!admissible())return;loading=true;
 try{const {AtlasScene}=await import('./atlas-scene');if(reduced.matches){enterReduced();return;}if(!admissible())return;scene=new AtlasScene(host,fallback);host.hidden=false;scene.resize();scene.setView(view);scene.draw(0,false);poster.hidden=true;controls.hidden=false;root.dataset.atlasReady='true';q('[data-atlas-mode]').textContent='实时 3D · 教学概念模型';update();schedule();}
 catch{if(pageActive&&!reduced.matches)fallback();}finally{loading=false;}}
 tabs.forEach(tab=>tab.addEventListener('click',e=>{if(!scene)return;e.preventDefault();setCaption(tab.dataset.atlasTab as AtlasView);orbit=false;scene.setOrbit(false);scene.setView(view);time=0;scene.draw(0,false);update();schedule();}));
 play.addEventListener('click',()=>{if(reduced.matches)return;wantsPlay=!playing;playing=wantsPlay;update();schedule();});
 orbitButton.addEventListener('click',()=>{if(!scene)return;orbit=!orbit;scene.setOrbit(orbit);scene.draw(time,orbit);update();schedule();});
 const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)void start();schedule();},{threshold:.08});observer.observe(stage);
 document.addEventListener('visibilitychange',()=>{if(admissible())void start();schedule();});
 reduced.addEventListener('change',event=>{if(event.matches)enterReduced();else{playing=wantsPlay;failed=false;update();if(admissible())void start();schedule();}});
 if(reduced.matches)enterReduced();
 window.addEventListener('pagehide',e=>{pageActive=false;stop();if(!e.persisted){observer.disconnect();scene?.dispose();}});
 window.addEventListener('pageshow',e=>{if(e.persisted){pageActive=true;scene?.resize();if(admissible())void start();schedule();}});
}
