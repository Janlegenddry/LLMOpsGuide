// Teaching model of a pinned SGLang Responses control path, not HTTP execution.
// Synthetic max_input 4, context 7, one reserved token.
export const truncationModes=['auto','disabled','omitted','null'];
export function truncationFrame(mode,field,global,long,output){
 if(!['base','candidate'].includes(mode)||!truncationModes.includes(field)||typeof global!=='boolean'||typeof long!=='boolean'||![1,10].includes(output))throw new TypeError('invalid teaching case');
 const input=long?['H1','H2','H3','H4','U1','U2']:['H1','H2','U1','U2'];
 let effective=[...input],status='allowed',out=output;
 if(mode==='candidate'&&field==='auto')return {input,effective:[],status:'unsupported-auto',out:null,latestLost:false};
 if(long){
  if(mode==='candidate'||!global)return {input,effective:[],status:'input-reject',out:null,latestLost:false};
  effective=effective.slice(0,4);status='tail-cut';
 }
 const remaining=7-effective.length-1;
 if(output>remaining){if(!global)return {input,effective,status:'output-reject',out:null,latestLost:status==='tail-cut'};out=Math.max(0,remaining);if(status==='allowed')status='output-cap'}
 return {input,effective,status,out,latestLost:effective.length>0&&!effective.includes('U2')};
}
