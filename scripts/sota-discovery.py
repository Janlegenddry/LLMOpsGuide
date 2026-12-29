#!/usr/bin/env python3
"""Anonymous public HF model discovery. Produces candidate observations, NEVER release alerts.

Run: python3 scripts/sota-discovery.py --limit 30 --pages 1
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
    "mindlab-research", "vllm-sr", "stepfun-ai", "nvidia", "meta-llama", "google",
)
SORTS = ("createdAt", "lastModified")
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
    parser.add_argument("--author", action="append", help="Repeat to target known publisher IDs")
    parser.add_argument("--limit", type=int, default=30, choices=range(1, 101), metavar="1..100")
    parser.add_argument("--pages", type=int, default=1, choices=range(1, 6), metavar="1..5")
    args = parser.parse_args(argv)
    authors = tuple(dict.fromkeys(args.author or AUTHORS))
    if any(not NAME.fullmatch(author) for author in authors):
        parser.error("invalid publisher ID")
    jobs = [(a, s) for a in authors for s in SORTS]
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        futures = [pool.submit(collect, a, s, args.limit, args.pages) for a, s in jobs]
        results = [f.result() for f in futures]
    candidates = merge(results)
    # No baseline comparison here: sightings are not releases and failed sources
    # are not empty sources. Downstream review must retain historical coverage.
    print(json.dumps(dict(schemaVersion=1, checkedAt=utc_now(),
                          interpretation="anonymous directory sightings only; no release, license or weight availability inferred",
                          sourceChecks=[{k:v for k,v in r.items() if k != "observations"} |
                                        {"observedRows":len(r["observations"])} for r in results],
                          candidates=candidates), ensure_ascii=False, indent=2))
    return 2 if any(r["status"] in ("partial-error", "unavailable") for r in results) else 0


if __name__ == "__main__":
    sys.exit(main())
