import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('../scripts/creator-discovery.py',import.meta.url));
test('creator public feeds verify identity and date type, never convert entries into published records',()=>{
 const code=`import importlib.util,sys
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('creator',sys.argv[1]);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
a='UCojneWQvPkZuAHxB99oubzQ';y={'platform':'youtube','supplemental':True,'identity':'verified','accountId':a,'feed':'https://www.youtube.com/feeds/videos.xml?channel_id='+a}
g={'platform':'github','supplemental':True,'identity':'verified','accountId':'Owner/Repo','feed':'https://github.com/Owner/Repo/commits/main.atom'}
root='<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">'
xml=(root+'<yt:channelId>'+a[2:]+'</yt:channelId><author><uri>https://www.youtube.com/channel/'+a+'</uri></author><entry><yt:videoId>sKsJglCqcog</yt:videoId><yt:channelId>'+a+'</yt:channelId><title>test</title><published>2026-12-29T03:54:38+00:00</published></entry></feed>').encode()
x=m.parse_feed(xml,y);assert x[0]['dateKind']=='published' and x[0]['review']=='needs-content-review' and x[0]['observedAt']=='2026-12-29T03:54:38Z'
sha='f'*40;xx=(root+'<entry><title>revision</title><updated>2026-12-28T16:13:47Z</updated><link rel="alternate" href="https://github.com/Owner/Repo/commit/'+sha+'"/></entry></feed>').encode();r=m.parse_feed(xx,g);assert r[0]['dateKind']=='revision' and r[0]['review']=='needs-content-review'
def reject(fn):
 try:fn()
 except Exception:return
 raise AssertionError('expected rejection')
reject(lambda:m.endpoint(dict(y,feed='https://www.youtube.com/feeds/videos.xml?channel_id=UC-xBrVdLgHK3F5ughoEPULQ')))
reject(lambda:m.endpoint(dict(g,feed='https://github.com/Owner/Other/commits/main.atom')))
reject(lambda:m.endpoint(dict(y,supplemental=False)))
reject(lambda:m.parse_feed(xml.replace(a[2:].encode(),b'wrong'),y))
reject(lambda:m.parse_feed(xx.replace(b'Owner/Repo',b'Other/Repo'),g))
reject(lambda:m.parse_feed(b'<!DOCTYPE feed>'+xml,y))
reject(lambda:m.parse_feed(b'<html>sign in</html>',y))
print('verified source, timestamps, bounded parsing, candidate-only negatives')`;
 const r=spawnSync('python3',['-c',code,script],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/verified source/);
});
