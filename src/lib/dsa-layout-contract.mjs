export const layouts=['token_major','preshuffle16'];
export const protocols=['tv2','legacy-new','tv1','legacy-old'];
export function slot(layout,t,c){
 if(!layouts.includes(layout)||!Number.isInteger(t)||t<0||t>=32||![0,1].includes(c))throw new RangeError('bad position');
 return layout==='token_major'?t*2+c:Math.floor(t/16)*32+c*16+t%16;
}
export function layoutFrame(p='token_major',d='preshuffle16',wire='tv2',token=1,tileRelay=false){
 if(!protocols.includes(wire))throw new RangeError('bad wire');
 const ps=[slot(p,token,0),slot(p,token,1)],ds=[slot(d,token,0),slot(d,token,1)],known=wire==='tv2'||wire==='legacy-new',status=!known?'unknown':p===d?'match':'reject';
 const wantTile=p==='preshuffle16'||d==='preshuffle16';
 return {p,d,wire,token,ps,ds,known,status,tileRelay,wantTile,layoutEqual:p===d,needsRelayout:wantTile&&!tileRelay,physicalMatch:ps.every((x,i)=>x===ds[i])};
}
export function grid(layout){
 const result=Array(64);for(let token=0;token<32;token++)for(let chunk=0;chunk<2;chunk++)result[slot(layout,token,chunk)]={token,chunk};return result;
}
