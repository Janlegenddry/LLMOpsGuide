/** arXiv:2612.47240v1, Table 5, extracted from published data (not measured here). */
export const cachePolicyRows = [
 ['τ³-Bench Banking',10.7,19.7,21.0],['Terminal-Bench 2.1',14.5,30.1,30.3],
 ['HLE',8.5,15.8,13.9],['GPQA Diamond',65.7,75.6,75.3],['AIME 2026',72.8,93.4,91.2],
 ['SciCode',20.3,35.2,33.2],['LiveCodeBench v6',57.8,77.4,74.3],['SWE-bench Verified',47.1,65.5,65.2],
 ['IFBench',67.0,76.0,76.5],['AA-LCR',57.0,73.0,67.3],
] as const;
export const cachePolicyAverage=[42.1,56.2,54.8] as const;
export const specMeasurements = [{batch:1,prompt:1024,speedup:1.73},{batch:1,prompt:8192,speedup:1.78},{batch:64,prompt:1024,speedup:1.29},{batch:64,prompt:8192,speedup:1.45}] as const;
export function paperCostExample({inputShare,inputFactor,outputLength,outputFactor,solved,onTime}:{inputShare:number;inputFactor:number;outputLength:number;outputFactor:number;solved:number;onTime:number}){
 if(![inputShare,inputFactor,outputLength,outputFactor,solved,onTime].every(Number.isFinite)||inputShare<0||inputShare>1||inputFactor<=0||outputLength<=0||outputFactor<=0||!Number.isInteger(solved)||solved<1||solved>100||onTime<=0||onTime>1)throw Error('invalid teaching input');
 const input=100*inputShare*inputFactor,output=100*(1-inputShare)*outputLength*outputFactor,total=input+output;
 const qualified=Math.floor(solved*onTime+1e-9);
 return {input,output,total,solved,qualified,solvedRatio:(total/solved)/(100/60),qualifiedRatio:qualified?(total/qualified)/(100/54):null};
}
