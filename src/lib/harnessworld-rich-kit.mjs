// Shared visual grammar, all semantics authored per scene.
export const P={paper:'#fbfaf7',ink:'#24272d',muted:'#6a7076',blue:'#315fa8',blueTint:'#eef4ff',purple:'#8256a1',purpleTint:'#f8f1fb',green:'#247a51',greenTint:'#eef8f1',orange:'#c36a22',orangeTint:'#fff4e9',gold:'#bd9527',goldTint:'#fff7dc',gray:'#647184',grayTint:'#edf2f5',red:'#bd4148',redTint:'#ffecef',white:'#ffffff'};
const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
export const text=(x,y,t,c=P.ink,size=26,anchor='middle',weight=650,serif=false)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" style="fill:${c};stroke:none!important;stroke-width:0!important;paint-order:normal;font-family:${serif?'Georgia, Songti SC, serif':'system-ui, sans-serif'}">${esc(t)}</text>`;
export const left=(x,y,t,c=P.ink,size=24,weight=600)=>text(x,y,t,c,size,'start',weight);
export const rect=(x,y,w,h,fill=P.paper,stroke='#c2c5c6',rx=8,sw=2)=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const line=(x,y,x2,y2,c=P.gray,width=3,dash='')=>`<path d="M${x} ${y} L${x2} ${y2}" stroke="${c}" stroke-width="${width}" fill="none" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
export const arrow=(x,y,x2,y2,c=P.gray,dash='')=>line(x,y,x2,y2,c,3,dash)+`<path d="M ${x2} ${y2} l ${-12*Math.cos(Math.atan2(y2-y,x2-x)-.42)} ${-12*Math.sin(Math.atan2(y2-y,x2-x)-.42)} L ${x2-12*Math.cos(Math.atan2(y2-y,x2-x)+.42)} ${y2-12*Math.sin(Math.atan2(y2-y,x2-x)+.42)} Z" fill="${c}"/>`;
export const path=(d,c=P.gray,width=3,dash='')=>`<path d="${d}" stroke="${c}" stroke-width="${width}" fill="none" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
export const chip=(x,y,w,h,label,fill=P.white,stroke=P.gray,color=P.ink,sz=23)=>rect(x,y,w,h,fill,stroke,7,2)+(label!==''?text(x+w/2,y+h/2+sz*.34,label,color,sz):'');
export const dot=(x,y,c=P.green)=>`<circle cx="${x}" cy="${y}" r="12" fill="${c}" opacity=".18"/><circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`;
export const move=(x,y,x2,y2,f,c=P.green)=>dot(x+(x2-x)*f,y+(y2-y)*f,c);
export const panel=(x,y,w,h,c,tint,active,title,sub='')=>rect(x,y,w,h,tint,c,17,active?4:2)+text(x+w/2,y+48,title,P.ink,32,'middle',730,true)+(sub?text(x+w/2,y+81,sub,P.ink,20):'');
export const cellGrid=(x,y,cols,rows,cellW,cellH,labels,style)=>Array.from({length:cols*rows},(_,i)=>{const l=labels[i]??'',st=style(i,l);return chip(x+(i%cols)*cellW,y+Math.floor(i/cols)*cellH,cellW-5,cellH-5,l,st.fill,st.stroke,st.color??P.ink,st.size??18);}).join('');
export const header=(title,subtitle='原理教学示意 · 数值非实测')=>text(640,57,title,P.ink,44,'middle',750,true)+text(640,89,subtitle,P.muted,21);
export const footer=(label,detail)=>rect(24,1337,1232,69,'#f1ece5','#ded8d0',12,1.5)+left(45,1364,label,P.muted,18)+text(640,1382,detail,P.ink,25);
export const wrap=(title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 1424" role="img" aria-label="${esc(title)}"><rect width="1280" height="1424" fill="${P.paper}"/>${body}</svg>`;
