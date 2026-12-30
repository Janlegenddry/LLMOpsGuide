// Compact only the unfiltered reading entry; explicit searches and a direct dated anchor remain complete.
export const dailyPreviewSize=12;
export function dailyWindow({count,expanded=false,category='all',topic='all',hasQuery=false,read='all',deltaOnly=false}){
 if(!Number.isInteger(count)||count<0)throw Error('invalid daily count');
 const eligible=category==='all'&&topic==='all'&&!hasQuery&&read==='all'&&!deltaOnly&&count>dailyPreviewSize;
 return {eligible,visible:eligible&&!expanded?dailyPreviewSize:count,total:count,expanded:eligible&&expanded};
}
