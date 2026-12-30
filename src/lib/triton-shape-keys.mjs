export const seq=[1024,1025,1040,1151,1168,1024,2049];
export const fullShapes=[...new Set([...Array.from({length:25},(_,i)=>1024+128*i),1025,1040,1151,1168,2049,4080,4095])].sort((a,b)=>a-b);
export const keyFor=(m,mode)=>mode==='static'?'128×256×256 / row='+Math.ceil(m/128):'128×256×256 / row=runtime';
export function shapeFrame(step=2,cache='cold'){
 if(!Number.isInteger(step)||step<0||step>=seq.length||!['cold','disk','warm'].includes(cache))throw new RangeError('invalid fixture');
 const lane=mode=>{const disk=new Set(cache!=='cold'?fullShapes.map(m=>keyFor(m,mode)):[]),mem=new Set(cache==='warm'?disk:[]);let compiled=0,hits=0,memhits=0;const rows=[];for(const m of seq.slice(0,step+1)){const key=keyFor(m,mode);let event;if(mem.has(key)){event='mem';memhits++}else if(disk.has(key)){event='disk';hits++;mem.add(key)}else{event='compile';compiled++;disk.add(key);mem.add(key)}rows.push({m,key,event,blocks:Math.ceil(m/128)})}return{rows,compiled,hits,memhits,keys:[...mem]}};
 const m=seq[step];return{step,cache,m,blocks:Math.ceil(m/128),old:lane('static'),next:lane('runtime')};
}
