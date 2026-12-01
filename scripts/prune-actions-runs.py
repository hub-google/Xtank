"""Keep only the three current workflow families and recent current runs."""
import collections
import json
import os
import time
import urllib.request
import urllib.error

repo = os.environ["GITHUB_REPOSITORY"]
if repo.lower() != "hub-google/xtank":
    raise SystemExit("Refusing cleanup outside hub-google/Xtank")
current = int(os.environ["GITHUB_RUN_ID"])
base = "https://api.github.com/repos/" + repo
headers = {"Authorization": "Bearer " + os.environ["GH_TOKEN"],
           "Accept": "application/vnd.github+json",
           "User-Agent": "xtank-cleanup",
           "X-GitHub-Api-Version": "2022-11-28"}
active = {
    ".github/workflows/pages.yml": "發布 X-TANK 網頁試玩",
    ".github/workflows/web-matrix.yml": "XTANK 進階網頁驗收（手動）",
    ".github/workflows/server-soak.yml": "XTANK 多人連線與耐久驗收（手動）",
}
def api(path, method="GET"):
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(base + path, headers=headers, method=method), timeout=30) as response:
                data = response.read()
                return json.loads(data) if data else None
        except urllib.error.HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) and not (exc.code == 403 and exc.headers.get("Retry-After")):
                raise
            if attempt == 4:
                raise
            time.sleep(min(120, int(exc.headers.get("Retry-After", 5 * (attempt + 1)))))
def list_runs():
    runs = []
    for page in range(1, 101):
        batch = api(f"/actions/runs?per_page=100&page={page}")["workflow_runs"]
        runs.extend(batch)
        if len(batch) < 100:
            return sorted({r["id"]:r for r in runs}.values(), key=lambda r:(r["created_at"],r["id"]), reverse=True)
    raise RuntimeError("Unexpected pagination limit")
def is_current(r):
    return r.get("path") in active and r.get("name") == active[r["path"]] and r.get("head_branch") == "main"
runs = list_runs()
print(f"BEFORE {len(runs)} runs", flush=True)
keep = {current}
# Preserve all in-progress runs and at most 3 completed current runs per workflow:
# the latest success, latest other meaningful result, and most recent remaining.
for path in active:
    relevant = [r for r in runs if is_current(r) and r["path"] == path and r["status"] == "completed"]
    success = next((r for r in relevant if r["conclusion"] == "success"), None)
    other = next((r for r in relevant if r["conclusion"] not in ("success","cancelled","skipped","stale")), None)
    selected = {r["id"] for r in (success,other) if r}
    for r in relevant:
        if len(selected) >= 3:
            break
        if r["conclusion"] not in ("cancelled","skipped","stale"):
            selected.add(r["id"])
    keep.update(selected)
for r in runs:
    if r["status"] != "completed":
        keep.add(r["id"])
deleted = 0
errors = []
for r in runs:
    rid = r["id"]
    if rid in keep:
        continue
    try:
        api(f"/actions/runs/{rid}", "DELETE")
        deleted += 1
        print(f"DELETED {rid} {r['path']} {r.get('conclusion')}", flush=True)
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            print(f"ALREADY ABSENT {rid}", flush=True)
            continue
        errors.append((rid,exc.code))
        print(f"FAILED {rid}: HTTP {exc.code}", flush=True)
        if exc.code in (401,403,429):
            break
after = list_runs()
obsolete = [r for r in after if not is_current(r)]
summary = {"before":len(runs),"deleted":deleted,"remaining":len(after),"obsolete_remaining":[{"id":r["id"],"name":r["name"],"status":r["status"]} for r in obsolete],"errors":errors,"retained":[{"id":r["id"],"name":r["name"],"status":r["status"],"conclusion":r.get("conclusion")} for r in after]}
# Inventory the registered workflow records as well as Runs. GitHub may retain
# stale metadata briefly after their final Run is deleted.
try:
    registry = []
    for page in range(1, 11):
        batch = api(f"/actions/workflows?per_page=100&page={page}")["workflows"]
        registry.extend(batch)
        if len(batch) < 100:
            break
    summary["workflow_registry"] = [{"id":w["id"],"name":w["name"],"path":w["path"],"state":w["state"]} for w in registry]
except urllib.error.HTTPError as exc:
    summary["registry_error"] = exc.code
print("CLEANUP_RESULT " + json.dumps(summary,ensure_ascii=False),flush=True)
with open(os.environ["GITHUB_STEP_SUMMARY"],"a",encoding="utf-8") as f:
    f.write("### XTANK cleanup audit\n\n")
    f.write(f"Before: {len(runs)}; deleted: {deleted}; remaining: {len(after)}; obsolete: {len(obsolete)}; errors: {len(errors)}.\n\n")
    f.write("\n".join(f"- {r['id']} {r['name']} ({r['status']})" for r in after))
if errors or obsolete:
    raise SystemExit(1)
