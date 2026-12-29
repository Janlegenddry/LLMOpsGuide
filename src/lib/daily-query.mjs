// Local filtering only; the seven-day source ledger is never rewritten.
export function normalizeDailyQuery(value){
 return typeof value==='string'?value.slice(0,160).normalize('NFKC').toLocaleLowerCase().trim().replace(/\s+/g,' '):'';
}
export function matchesDailyTitle(title,query){
 const terms=normalizeDailyQuery(query).split(' ').filter(Boolean);
 const text=String(title??'').normalize('NFKC').toLocaleLowerCase();
 return terms.every(term=>text.includes(term));
}
export function dailyAnchorDay(hash,days){
 const matched=/^#daily-all-(\d{4}-\d{2}-\d{2})$/.exec(hash||'');
 return matched&&days.includes(matched[1])?matched[1]:null;
}
