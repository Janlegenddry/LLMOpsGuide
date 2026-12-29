import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleLabClock} from '../src/scripts/visible-lab-clock.ts';

test('lab clock pauses offscreen and in hidden page, preserves explicit intent, and honors motion changes', () => {
  const saved = new Map(), install = (key,value) => { saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value}); };
  const document = new EventTarget(), window = new EventTarget(), motion = new EventTarget();
  document.hidden=false;motion.matches=false;
  let observe, observed=[], timers=new Map(), next=0, ticks=0, reduced=0, pagehide=0;
  const first={}, second={};
  install('document',document);install('window',window);install('matchMedia',()=>motion);
  install('IntersectionObserver',class { constructor(cb){observe=cb;}observe(e){observed.push(e);} });
  install('setInterval',fn=>{timers.set(++next,fn);return next;});install('clearInterval',id=>timers.delete(id));
  try{
    const clock=visibleLabClock([first,second],()=>ticks++,100,()=>{reduced++;clock.pause();},()=>{pagehide++;clock.pause();});
    const enter=(target,isIntersecting=true)=>observe([{target,isIntersecting}]);
    const step=()=>[...timers.values()].forEach(fn=>fn());
    assert.deepEqual(observed,[first,second]);clock.play();assert.equal(timers.size,0);
    enter(first);assert.equal(timers.size,1);step();assert.equal(ticks,1);
    enter(second);enter(first,false);assert.equal(timers.size,1);step();assert.equal(ticks,2);
    enter(second,false);assert.equal(timers.size,0);assert.equal(clock.playing,true);
    enter(second);assert.equal(timers.size,1);
    document.hidden=true;step();assert.equal(ticks,2);document.dispatchEvent(new Event('visibilitychange'));assert.equal(timers.size,0);
    document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(timers.size,1);step();assert.equal(ticks,3);
    motion.matches=true;motion.dispatchEvent(new Event('change'));assert.equal(reduced,1);assert.equal(clock.playing,false);assert.equal(timers.size,0);
    clock.play();assert.equal(timers.size,1,'explicit Play remains available under reduced motion');step();assert.equal(ticks,4);
    clock.pause();enter(second,false);enter(first);assert.equal(timers.size,0,'manual pause is not overridden by changing visibility');
    motion.matches=false;motion.dispatchEvent(new Event('change'));assert.equal(timers.size,0,'changing preference back does not silently restart');
    motion.matches=true;motion.dispatchEvent(new Event('change'));assert.equal(reduced,1,'manual pause must not trigger a jump to terminal');
    clock.play();window.dispatchEvent(new Event('pagehide'));assert.equal(pagehide,1);assert.equal(timers.size,0);
  } finally {for(const [key,descriptor] of saved)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
});
