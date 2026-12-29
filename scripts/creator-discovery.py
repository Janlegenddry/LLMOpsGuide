#!/usr/bin/env python3
"""Read only explicitly verified supplemental public Atom feeds. Discovery, not publishing.

No authentication, cookies, media downloads, profile scraping or alternate login.
A feed entry is a candidate, not an automatically verified article or platform coverage.
"""
import argparse
import concurrent.futures
import datetime as dt
import json
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ATOM = '{http://www.w3.org/2005/Atom}'
YT = '{http://www.youtube.com/xml/schemas/2015}'
MAX = 2 * 1024 * 1024
ROOT = Path(__file__).resolve().parent.parent


def endpoint(c):
    if not c.get('supplemental') or c.get('identity') != 'verified':
        raise ValueError('supplemental verified channel required')
    u = urllib.parse.urlsplit(c['feed'])
    if u.scheme != 'https' or u.username or u.password or u.port or u.fragment:
        raise ValueError('unsafe endpoint')
    aid = c['accountId']
    if c['platform'] == 'youtube':
        if not re.fullmatch(r'UC[A-Za-z0-9_-]{22}', aid) or (u.netloc, u.path, urllib.parse.parse_qs(u.query)) != ('www.youtube.com', '/feeds/videos.xml', {'channel_id':[aid]}):
            raise ValueError('channel identity mismatch')
    elif c['platform'] in ('github', 'creator-site'):
        if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', aid) or (u.netloc, u.path, u.query) != ('github.com', f'/{aid}/commits/main.atom', ''):
            raise ValueError('repository identity mismatch')
    else:
        raise ValueError('unsupported feed type')
    return c['feed']


def parsed_time(s):
    t = dt.datetime.fromisoformat(s.replace('Z', '+00:00'))
    if not t.tzinfo:
        raise ValueError('missing timezone')
    return t.astimezone(dt.timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z')


def parse_feed(payload, c):
    endpoint(c)
    if len(payload) > MAX or b'<!DOCTYPE' in payload.upper() or b'<!ENTITY' in payload.upper():
        raise ValueError('invalid XML limits or entity declaration')
    root = ET.fromstring(payload)
    if root.tag != ATOM+'feed':
        raise ValueError('not an Atom feed')
    if c['platform'] == 'youtube':
        # Official feed root sometimes omits UC; entries and channel URI retain it.
        aid = c['accountId']
        uri = 'https://www.youtube.com/channel/'+aid
        if root.findtext(YT+'channelId') not in (aid, aid[2:]) or root.findtext(ATOM+'author/'+ATOM+'uri') != uri:
            raise ValueError('feed owner mismatch')
    entries=[]
    seen=set()
    for e in root.findall(ATOM+'entry')[:100]:
        title=(e.findtext(ATOM+'title') or '').strip()[:500]
        if c['platform']=='youtube':
            vid=e.findtext(YT+'videoId') or ''
            if e.findtext(YT+'channelId') != c['accountId'] or not re.fullmatch(r'[A-Za-z0-9_-]{11}', vid):
                raise ValueError('entry owner or video mismatch')
            stamp=parsed_time(e.findtext(ATOM+'published') or '')
            key=vid; url='https://www.youtube.com/watch?v='+vid; kind='published'
        else:
            links=[l.get('href','') for l in e.findall(ATOM+'link') if l.get('rel','alternate')=='alternate']
            pattern=r'https://github\.com/'+re.escape(c['accountId'])+r'/commit/([a-f0-9]{40})'
            matches=[re.fullmatch(pattern,l) for l in links]; m=next((m for m in matches if m),None)
            if not m: raise ValueError('commit link identity mismatch')
            stamp=parsed_time(e.findtext(ATOM+'updated') or e.findtext(ATOM+'published') or '')
            key=m.group(1); url=m.group(0); kind='revision'
        if not title or key in seen:
            raise ValueError('missing title or duplicate entry')
        seen.add(key)
        entries.append({'candidateId':key,'url':url,'title':title,'observedAt':stamp,'dateKind':kind,'review':'needs-content-review'})
    return entries


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError('redirect: do not follow beyond exact verified source')


def fetch(creator, channel):
    checked=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    row={'creatorId':creator,'platform':channel['platform'],'accountId':channel['accountId'],'checkedAt':checked,'state':'unavailable','candidates':[],'httpStatus':None}
    try:
        url=endpoint(channel)
        op=urllib.request.build_opener(NoRedirect())
        with op.open(urllib.request.Request(url,headers={'User-Agent':'GuanzhiLibraryPublicAtomReader/1.0','Accept':'application/atom+xml,application/xml,text/xml'}),timeout=15) as r:
            row['httpStatus']=r.status
            body=r.read(MAX+1)
        row['candidates']=parse_feed(body,channel)
        row['state']='recent-feed-readable'
    except Exception as e:
        row['httpStatus']=getattr(e,'code',row['httpStatus']);row['error']=str(e)[:240]
    return row


def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--input',default=str(ROOT/'src/content/creators.json'));args=ap.parse_args()
    data=json.loads(Path(args.input).read_text())
    jobs=[(c['id'],ch) for c in data['creators'] for ch in c['channels'] if ch.get('feed')]
    if len(jobs)>30:raise ValueError('bounded source allowlist')
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        rows=list(pool.map(lambda v:fetch(*v),jobs))
    print(json.dumps({'schemaVersion':1,'scope':'supplemental feed discovery only; original platform coverage unchanged; verify material source content and deduplicate before publishing','sources':rows},ensure_ascii=False,indent=2))
    return 2 if any(r['state']=='unavailable' for r in rows) else 0

if __name__=='__main__':raise SystemExit(main())
