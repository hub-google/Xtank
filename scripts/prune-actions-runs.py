"""Prune superseded Actions runs, retaining unexpired evidence."""
import collections, json, os, urllib.request, urllib.error
base = "https://api.github.com/repos/" + os.environ["GITHUB_REPOSITORY"]
headers = {"Authorization": "Bearer " + os.environ["GH_TOKEN"], "Accept": "application/vnd.github+json", "User-Agent": "xtank-cleanup", "X-GitHub-Api-Version": "2022-11-28"}
def api(path, method="GET"):
    with urllib.request.urlopen(urllib.request.Request(base + path, headers=headers, method=method), timeout=30) as response:
        data = response.read()
        return json.loads(data) if data else None
runs = []
for page in range(1, 101):
    batch = api(f"/actions/runs?per_page=100&page={page}")["workflow_runs"]
    runs.extend(batch)
    if len(batch) < 100:
        break
runs.sort(key=lambda r: (r["created_at"], r["id"]), reverse=True)
keep = {int(os.environ["GITHUB_RUN_ID"])}
counts = collections.Counter()
outcomes = set()
for r in runs:
    if r["status"] != "completed":
        keep.add(r["id"])
        continue
    group = (r["workflow_id"], r.get("head_branch") or "")
    outcome = r.get("conclusion")
    if outcome not in ("cancelled", "skipped", "stale"):
        counts[group] += 1
        key = (*group, outcome)
        if counts[group] <= 3 or key not in outcomes:
            keep.add(r["id"])
        outcomes.add(key)
    if r.get("name") in ("發布 X-TANK 網頁試玩", "Windows EXE build and 72-case GUI QA") and outcome == "success":
        keep.add(r["id"])
deleted = evidence = 0
errors = []
for r in runs:
    rid = r["id"]
    if rid in keep or r["status"] != "completed":
        continue
    try:
        artifacts = api(f"/actions/runs/{rid}/artifacts?per_page=100")
        if artifacts["total_count"] > 100 or any(not a.get("expired", True) for a in artifacts["artifacts"]):
            evidence += 1
            continue
        api(f"/actions/runs/{rid}", "DELETE")
        deleted += 1
        print(f"DELETED {rid} {r.get('conclusion')}", flush=True)
    except urllib.error.HTTPError as exc:
        errors.append((rid, exc.code))
        print(f"FAILED {rid}: HTTP {exc.code}", flush=True)
        if exc.code in (401, 403, 429):
            break
summary = f"Scanned {len(runs)}; deleted {deleted}; protected evidence {evidence}; errors {len(errors)}."
print(summary)
with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
    f.write(summary + "\n")
if errors:
    raise SystemExit(1)
