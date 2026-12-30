export const previewFirst=5,previewRecent=3;
export function listVisibility(ids,matched,{query='',category='all',expanded=false,activeId=''}={}){
 const matches=new Set(matched),all=ids.filter(id=>matches.has(id));
 const unfiltered=!query.trim()&&category==='all';
 if(!unfiltered||expanded||all.length<=previewFirst+previewRecent)return {visible:all,matched:all.length,preview:false,canToggle:unfiltered&&all.length>previewFirst+previewRecent};
 const included=new Set([...all.slice(0,previewFirst),...all.slice(-previewRecent)]);
 if(matches.has(activeId))included.add(activeId);
 return {visible:all.filter(id=>included.has(id)),matched:all.length,preview:true,canToggle:true}
}
