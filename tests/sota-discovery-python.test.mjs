import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('../scripts/sota-discovery.py',import.meta.url));
test('public SOTA source discovery preserves partial coverage, source failure and candidate-only status',()=>{
 const code=`import importlib.util,sys
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location("discover",sys.argv[1]);d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
nexturl=d.url_for("Owner","createdAt",2)+"&cursor=next"
a={"id":"Owner/A","createdAt":"2026-12-12T00:00:00Z"}
b={"id":"Owner/B","createdAt":"2026-12-12T00:00:00Z"}
c={"id":"Owner/C","createdAt":"2026-12-13T00:00:00Z"}
calls=[]
def get(url):
 calls.append(url)
 return (200,[a,b],"<"+nexturl+">; rel=\\\"next\\\"") if len(calls)==1 else (200,[c],None)
r=d.collect("Owner","createdAt",2,1,get)
assert r["status"]=="partial-directory" and len(r["observations"])==2 and r["pages"]==1
calls.clear()
r=d.collect("Owner","createdAt",2,2,get)
assert r["status"]=="complete-directory" and len(r["observations"])==3
calls.clear()
def bad(url):
 if not calls: calls.append(url); return (200,[a],"<"+nexturl+">; rel=next")
 raise TimeoutError("test timeout")
p=d.collect("Owner","createdAt",2,2,bad)
assert p["status"]=="partial-error" and len(p["observations"])==1
f=d.collect("Owner","lastModified",2,1,lambda _: (200,{"bad":True},None))
assert f["status"]=="unavailable" and not f["observations"]
x=d.collect("Owner","lastModified",2,1,lambda _: (200,[{"id":"Owner/A","lastModified":"2026-12-28T12:00:00Z"}],None))
m=d.merge([r,x])
assert len(m)==3 and m[0]["createdAt"]==a["createdAt"] and m[0]["lastModified"]=="2026-12-28T12:00:00Z" and set(m[0]["seenSorts"])==set(d.SORTS)
assert all(i["releaseStatus"]=="unverified-candidate" for i in m)
for link in ["<https://other.example/api/models?author=Owner&sort=createdAt&direction=-1>; rel=next","<https://huggingface.co/api/models?author=Other&sort=createdAt&direction=-1>; rel=next"]:
 try: d.next_page(link,"Owner","createdAt")
 except ValueError: pass
 else: raise AssertionError("unexpected continuation allowed")
assert d.collect("Owner","createdAt",2,1,lambda _: (200,[],None))["status"]=="complete-directory"
print("discovery checks passed")`;
 const result=spawnSync('python3',['-c',code,script],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||result.error?.message);
 assert.match(result.stdout,/checks passed/);
});
