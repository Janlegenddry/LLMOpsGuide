// Only explicit dated additions separated by whitespace, no date inference.
export function splitSotaTimeline(text) {
 const segments=text.split(/\s+(?=\d{1,2}月\s*\d{1,2}日(?:\s*北京时间|\s*北京|\s*\d{1,2}:\d{2}|\s+|补核|再核|复核))/u);
 return {original:segments[0],updates:segments.slice(1)};
}
