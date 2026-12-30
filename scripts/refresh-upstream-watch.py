#!/usr/bin/env python3
"""Read selected public GitHub metadata; task/editor chooses whether to commit output."""
import argparse, concurrent.futures, datetime, json, pathlib, re, sys, urllib.request
def fetch(x):
    repo=x['repository']; kind=x['kind']; number=x['number']
    if not re.fullmatch(r'[\w.-]+/[\w.-]+',repo) or kind not in ('pulls','issues') or type(number) is not int or number<1:raise ValueError('invalid source')
    url=f'https://api.github.com/repos/{repo}/{kind}/{number}'
    req=urllib.request.Request(url,headers={'User-Agent':'Guanzhi-Library public verification','Accept':'application/vnd.github+json'})
    with urllib.request.urlopen(req,timeout=20) as res:a=json.load(res)
    if a.get('number')!=number or a.get('html_url')!=x['url']:raise ValueError('returned object does not match source')
    if kind=='pulls' and a.get('merged') is True:status='merged'
    elif a.get('state')=='closed':status='closed'
    elif a.get('state')=='open':status='draft'if kind=='pulls'and a.get('draft') is True else 'open-pr'if kind=='pulls'else 'open-issue'
    else:raise ValueError('unknown provider state')
    head=a.get('head',{}).get('sha') if kind=='pulls' else None
    if status=='merged' and (not a.get('merged_at') or not re.fullmatch('[a-f0-9]{40}',a.get('merge_commit_sha')or'')):raise ValueError('merged without proof')
    return dict(x,status=status,title=a['title'],head=head,mergedAt=a.get('merged_at')if status=='merged'else None,mergeCommit=a.get('merge_commit_sha')if status=='merged'else None,upstreamUpdatedAt=a['updated_at'],checkedAt=now,coverage='verified')
def check(x):
    try:return fetch(x)
    except Exception as e:
        print(f'gap {x["repository"]} #{x["number"]}: {e}',file=sys.stderr)
        return dict(x,coverage='unavailable') # last verified state and date preserved
ap=argparse.ArgumentParser();ap.add_argument('--input',default='src/content/upstream-watch.json');ap.add_argument('--output',required=True);args=ap.parse_args();data=json.loads(pathlib.Path(args.input).read_text());now=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')
items=[x for g in data['groups'] for x in g['items']]
if len(items)>50:raise ValueError('bounded curated watchlist only')
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:updated=list(pool.map(check,items))
i=0
for g in data['groups']:
    count=len(g['items']);g['items']=updated[i:i+count];i+=count
data['checkedAt']=now
pathlib.Path(args.output).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
changes=[(a['number'],a['status'],b['status'],a.get('head'),b.get('head'))for a,b in zip(items,updated)if any(a[k]!=b[k]for k in ('status','head','mergeCommit','coverage'))]
print(json.dumps({'checked':len(items),'gaps':sum(r['coverage']=='unavailable'for r in updated),'meaningfulChanges':changes},ensure_ascii=False))
