#!/usr/bin/env python3
"""Anonymous public HF / ModelScope model discovery. Produces candidates, NEVER release alerts.

Run: python3 scripts/sota-discovery.py --limit 30 --pages 1
     python3 scripts/sota-discovery.py --platform modelscope --limit 30 --pages 2
No weights or model code are downloaded. First page alone is explicitly partial
when a next cursor exists. Only publisher-specific official event/weight review
can promote a candidate to a site entry.
"""
import argparse
import concurrent.futures
import datetime as dt
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

AUTHORS = (
    "deepseek-ai", "Qwen", "moonshotai", "zai-org", "MiniMaxAI",
    "tencent", "ByteDance-Seed", "PrimeIntellect", "openbmb", "inclusionAI",
    "mistralai", "xai-org", "OpenMOSS-Team", "sand-ai", "meituan-longcat",
    "mindlab-research", "vllm-sr", "stepfun-ai", "nvidia", "meta-llama", "google", "OpenGWM", "Nanbeige",
    "meta-models", "Amazon-FMR", "Amazon-FAR", "allenai", "stdlogits", "ibm-granite", "qvac",
)
MS_AUTHORS = ("deepseek-ai", "Tencent-Hunyuan", "inclusionAI", "ZhipuAI", "OpenBMB", "moonshotai", "OpenGWM", "Nanbeige")
SORTS = ("createdAt", "lastModified")
MS_URL = "https://www.modelscope.cn/api/v1/models"
BASE = "https://huggingface.co/api/models"
MAX_BODY = 4 * 1024 * 1024
NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$")


def utc_now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def url_for(author, sort, limit):
    if not NAME.fullmatch(author) or sort not in SORTS or not 1 <= limit <= 100:
        raise ValueError("invalid author, sort or limit")
    return BASE + "?" + urllib.parse.urlencode(
        {"author": author, "sort": sort, "direction": -1, "limit": limit}
    )


def next_page(link, author, sort):
    """Only follow a next link on the exact same anonymous API/author/sort."""
    for part in (link or "").split(","):
        m = re.search(r'<([^>]+)>\s*;\s*rel="?next"?', part)
        if m:
            url = urllib.parse.urlsplit(m.group(1))
            q = urllib.parse.parse_qs(url.query)
            if (url.scheme, url.netloc, url.path) != (
                "https", "huggingface.co", "/api/models"
            ) or q.get("author") != [author] or q.get("sort") != [sort] or q.get("direction") != ["-1"]:
                raise ValueError("unexpected continuation link")
            return m.group(1)
    return None


def public_get(url, timeout=12):
    # Reject cross-origin redirects before following, including accidental
    # downloads, while allowing ordinary same-endpoint redirect.
    class SameApi(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, hdrs, newurl):
            target = urllib.parse.urlsplit(newurl)
            if (target.scheme, target.netloc, target.path) != (
                "https", "huggingface.co", "/api/models"
            ):
                raise ValueError("unexpected API redirect")
            return super().redirect_request(req, fp, code, msg, hdrs, newurl)
    opener = urllib.request.build_opener(SameApi())
    req = urllib.request.Request(url, headers={
        "Accept": "application/json",
        "User-Agent": "Guanzhi-Library-public-source-discovery/1.0",
    })
    with opener.open(req, timeout=timeout) as response:
        data = response.read(MAX_BODY + 1)
        if len(data) > MAX_BODY:
            raise ValueError("public response exceeds metadata budget")
        if "json" not in response.headers.get("Content-Type", "").lower():
            raise ValueError("expected JSON response")
        return response.status, json.loads(data), response.headers.get("Link")


def collect(author, sort, limit=30, pages=1, get=public_get):
    result = dict(author=author, sort=sort, checkedAt=utc_now(), pages=0,
                  httpStatus=None, status="unavailable", observations=[], error=None)
    url = url_for(author, sort, limit)
    try:
        for _ in range(pages):
            status, rows, link = get(url)
            result["httpStatus"] = status
            if status != 200 or not isinstance(rows, list):
                raise ValueError("expected successful model list")
            # Invalid records cannot silently count as empty successful coverage.
            observations = []
            for row in rows:
                if not isinstance(row, dict):
                    raise ValueError("invalid model list row")
                repo = row.get("id")
                if not isinstance(repo, str) or not repo.lower().startswith(author.lower() + "/"):
                    raise ValueError("unexpected publisher or missing repository ID")
                observations.append(dict(id=repo, createdAt=row.get("createdAt"),
                                         lastModified=row.get("lastModified")))
            result["observations"].extend(observations)
            result["pages"] += 1
            url = next_page(link, author, sort)
            if not url:
                result["status"] = "complete-directory"
                break
        else:
            result["status"] = "partial-directory"
    except (urllib.error.URLError, ValueError, OSError, TypeError) as error:
        if isinstance(error, urllib.error.HTTPError):
            result["httpStatus"] = error.code
        result["status"] = "partial-error" if result["pages"] else "unavailable"
        result["error"] = type(error).__name__ + ": " + str(error)[:180]
    return result


def model_scope_list(author, page, limit, timeout=12):
    """Public SDK list_models endpoint. PUT is a documented read-only search.

    Do not send authorization/cookies or follow off-endpoint/login redirects.
    """
    if not NAME.fullmatch(author) or not 1 <= page <= 5 or not 1 <= limit <= 100:
        raise ValueError("invalid ModelScope list parameters")

    class SameListing(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, hdrs, newurl):
            t = urllib.parse.urlsplit(newurl)
            if (code not in (307, 308) or t.scheme != "https"
                or t.netloc not in ("modelscope.cn", "www.modelscope.cn")
                or t.path not in ("/api/v1/models", "/api/v1/models/") or t.query):
                raise ValueError("unexpected listing redirect")
            return urllib.request.Request(newurl, data=req.data,
                headers=dict(req.header_items()), method="PUT")

    body = json.dumps({"Path":author,"PageNumber":page,"PageSize":limit}).encode()
    request = urllib.request.Request(MS_URL, data=body, method="PUT", headers={
        "Content-Type":"application/json","Accept":"application/json",
        "User-Agent":"Guanzhi-Library-public-source-discovery/1.0",
    })
    with urllib.request.build_opener(SameListing()).open(request,timeout=timeout) as response:
        data=response.read(MAX_BODY+1)
        if len(data)>MAX_BODY or "json" not in response.headers.get("Content-Type","").lower():
            raise ValueError("expected bounded JSON metadata")
        return response.status,json.loads(data)


def ms_time(value):
    if not isinstance(value,(int,float)) or isinstance(value,bool) or value<=0:
        return None
    try:
        return dt.datetime.fromtimestamp(value,dt.timezone.utc).isoformat(timespec="seconds")
    except (ValueError,OverflowError,OSError):
        return None


def collect_ms(author, limit=30, pages=1, get=model_scope_list):
    result=dict(author=author,sort="provider-order",checkedAt=utc_now(),pages=0,
                httpStatus=None,providerCode=None,status="unavailable",
                reportedTotal=None,observations=[],error=None)
    seen=set()
    try:
        for page in range(1,pages+1):
            status,payload=get(author,page,limit)
            result["httpStatus"]=status
            if not isinstance(payload,dict):
                raise ValueError("expected ModelScope list response")
            result["providerCode"]=payload.get("Code")
            if status!=200 or payload.get("Code")!=200 or payload.get("Success") is False:
                raise ValueError("ModelScope listing not successful")
            data=payload.get("Data")
            if not isinstance(data,dict):
                raise ValueError("listing Data unavailable")
            total=data.get("TotalCount")
            if not isinstance(total,int) or isinstance(total,bool) or total<0:
                raise ValueError("listing total unavailable")
            if result["reportedTotal"] is not None and total!=result["reportedTotal"]:
                raise ValueError("listing total changed during pagination")
            result["reportedTotal"]=total
            rows=data.get("Models")
            if rows is None and (page-1)*limit>=total:
                rows=[]
            if not isinstance(rows,list) or len(rows)>limit:
                raise ValueError("listing Models unavailable or exceeds requested page size")
            if len(rows)==0 and (page-1)*limit<total:
                raise ValueError("unexpected empty page before reported total")
            observations=[]
            for row in rows:
                if (not isinstance(row,dict) or not isinstance(row.get("Path"),str)
                    or row["Path"].casefold()!=author.casefold()
                    or not isinstance(row.get("Name"),str) or not row["Name"]):
                    raise ValueError("unexpected publisher or missing model name")
                repo=row["Path"]+"/"+row["Name"]
                observations.append(dict(id=repo,createdAt=ms_time(row.get("CreatedTime")),
                                         lastModified=ms_time(row.get("LastUpdatedTime"))))
            result["observations"].extend(observations)
            seen.update(x["id"] for x in observations)
            result["pages"]+=1
            if page*limit>=total:
                if len(seen)==total:
                    result["status"]="complete-directory"
                else:
                    result["status"]="partial-error"
                    result["error"]="distinct model count differs from reported total"
                break
        else:
            result["status"]="partial-directory"
    except (urllib.error.URLError,ValueError,OSError,TypeError) as error:
        if isinstance(error,urllib.error.HTTPError):result["httpStatus"]=error.code
        result["status"]="partial-error" if result["pages"] else "unavailable"
        result["error"]=type(error).__name__+": "+str(error)[:180]
    return result


def merge(results):
    seen = {}
    for result in results:
        for row in result["observations"]:
            key = row["id"]
            item = seen.setdefault(key, dict(id=row["id"], createdAt=None,
                                             lastModified=None, seenSorts=[],
                                             releaseStatus="unverified-candidate"))
            for field in SORTS:
                value = row.get(field)
                if isinstance(value, str):
                    previous = item[field]
                    # Different observations may disagree after an update;
                    # retain latest modification, earliest creation, neither
                    # interpreted as public release time.
                    item[field] = (min(previous, value) if field == "createdAt"
                                   else max(previous, value)) if previous else value
            if result["sort"] not in item["seenSorts"]:
                item["seenSorts"].append(result["sort"])
    return sorted(seen.values(), key=lambda row: row["id"].casefold())


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--platform", choices=("hf","modelscope"), default="hf")
    parser.add_argument("--author", action="append", help="Repeat to target known publisher IDs")
    parser.add_argument("--limit", type=int, default=30, choices=range(1, 101), metavar="1..100")
    parser.add_argument("--pages", type=int, default=1, choices=range(1, 6), metavar="1..5")
    args = parser.parse_args(argv)
    authors = tuple(dict.fromkeys(args.author or (AUTHORS if args.platform=="hf" else MS_AUTHORS)))
    if any(not NAME.fullmatch(author) for author in authors):
        parser.error("invalid publisher ID")
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        if args.platform=="hf":
            jobs=[(a,s) for a in authors for s in SORTS]
            futures=[pool.submit(collect,a,s,args.limit,args.pages) for a,s in jobs]
        else:
            futures=[pool.submit(collect_ms,a,args.limit,args.pages) for a in authors]
        results=[f.result() for f in futures]
    candidates = merge(results)
    # No baseline comparison here: sightings are not releases and failed sources
    # are not empty sources. Downstream review must retain historical coverage.
    print(json.dumps(dict(schemaVersion=1, platform=args.platform, checkedAt=utc_now(),
                          interpretation="anonymous directory sightings only; no release, license or weight availability inferred",
                          sourceChecks=[{k:v for k,v in r.items() if k != "observations"} |
                                        {"observedRows":len(r["observations"])} for r in results],
                          candidates=candidates), ensure_ascii=False, indent=2))
    return 2 if any(r["status"] in ("partial-error", "unavailable") for r in results) else 0


if __name__ == "__main__":
    sys.exit(main())
