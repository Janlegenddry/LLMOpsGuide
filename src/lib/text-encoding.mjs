// A UTF-8 file can be syntactically valid and still contain text decoded once
// as Latin-1/Windows-1252. Check the actual text, not merely its file encoding.
const decoder = new TextDecoder('utf-8',{fatal:true});
const windows = new TextDecoder('windows-1252');
const reverse = new Map();
for(let i=128;i<256;i++){
  reverse.set(String.fromCharCode(i),i);
  reverse.set(windows.decode(Uint8Array.of(i)),i);
}
const charClass=(start,end)=>'['+[...reverse].filter(([,b])=>b>=start&&b<=end).map(([c])=>c.replace(/[\\\]^-]/g,'\\$&')).join('')+']';
const tail=charClass(128,191);
const sequences=new RegExp(charClass(194,223)+tail+'|'+charClass(224,239)+tail+'{2}|'+charClass(240,244)+tail+'{3}','gu');
// A prior SVG import also collapsed decoded NBSP/NEL into spaces.
const brokenSpace=new RegExp(charClass(228,239)+'(?: '+tail+'|'+tail+' )','u');
export function findEncodingDefect(text){
  // The two tokenizer teaching examples intentionally show U+FFFD, not corruption.
  const s=text.replaceAll('替换字符 <code>�</code>','替换字符 <code>U+FFFD</code>')
    .replaceAll('本轮 new_text = AB�','本轮 new_text = AB[U+FFFD]')
    .replaceAll('AB� → AB中','AB[U+FFFD] → AB中');
  const control=s.match(/[\u0080-\u009f\ufffd]/u);
  if(control)return {index:control.index,kind:control[0]==='�'?'replacement-character':'C1-control',sample:control[0]};
  for(const match of s.matchAll(sequences)){
    try{
      const recovered=decoder.decode(Uint8Array.from([...match[0]].map(c=>reverse.get(c))));
      if(recovered!==match[0])return {index:match.index,kind:'misdecoded-utf8',sample:match[0],recovered};
    }catch{}
  }
  const partial=s.match(brokenSpace);
  if(partial)return {index:partial.index,kind:'damaged-whitespace',sample:partial[0]};
  return null;
}
