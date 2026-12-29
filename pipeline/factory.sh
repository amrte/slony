#!/usr/bin/env bash
# Runs the museum queue (pipeline/museum.json) and publishes finished batches.
#   pipeline/factory.sh status                 what is live, ready, running
#   pipeline/factory.sh start                  start or resume the work in the background
#   pipeline/factory.sh wait 8                 return when 8 finished elephants wait to be published
#   pipeline/factory.sh pictures slug ...      compress the models and render their thumbnails
#   pipeline/factory.sh publish "text" slug .. check the prints, commit, publish, check the live site
cd "$(dirname "$0")/.." || exit 1
PY=${SLONY_PYTHON:-pipeline/.venv/bin/python}
LOG=work/factory.log
SITE=https://amrte.github.io/slony
running() { pgrep -f 'factory.sh work|drive.sh' >/dev/null; }

ready() { # finished here, wanted by the queue, not on main yet
  git fetch -q origin main 2>/dev/null
  comm -12 <(for d in work/publish/*/; do [ -f "$d/info.json" ] && [ "$d/info.json" -nt "$d/view.glb" ] && basename "$d"; done | sort) \
    <(python3 -c "import json;print(*[q['slug'] for q in json.load(open('pipeline/museum.json')) if not q.get('skip')],sep='\n')" | sort) |
    comm -23 - <(git ls-tree --name-only origin/main public/models/ | sed 's#.*/##' | sort)
}

case "$1" in
status)
  git fetch -q origin main 2>/dev/null
  echo "live: $(git ls-tree --name-only origin/main public/models/ | wc -l)"
  python3 - <<'P'
import json, os
q = [x for x in json.load(open("pipeline/museum.json")) if x.get("photos") and not x.get("skip")]
print("queue still to publish:", sum(not os.path.exists(f"public/models/{x['slug']}/view.glb") for x in q), "of", len(q))
P
  echo "ready to publish: $(ready | wc -l)"; ready
  running && echo "work: running" || echo "work: NOT RUNNING"
  [ -x "$PY" ] && echo "tools: installed" || echo "tools: missing, run pipeline/setup.sh and npm ci"
  newest=$(find work -name '*.ply' -o -name 'info.json' -o -name 'cut_*.png' 2>/dev/null | xargs -r stat -c %Y 2>/dev/null | sort -n | tail -1)
  [ -n "$newest" ] && echo "last result: $((($(date +%s) - newest) / 60)) minutes ago"
  grep -h FAILED "$LOG" 2>/dev/null | tail -5
  ;;
start)
  running && { echo "already running"; exit; }
  mkdir -p work
  nohup "$0" work >>"$LOG" 2>&1 &
  echo "started, log in $LOG"
  ;;
work)
  # Cut-outs run first and alone: they need 7 GB of memory.
  "$PY" pipeline/museum.py photos
  while [ ! -f work/stop ]; do
    slug=$("$PY" pipeline/museum.py todo)
    [ -z "$slug" ] && break
    "$PY" pipeline/museum.py shapes "$slug"
    wait
    "$PY" pipeline/museum.py finish "$slug" &
  done
  wait
  echo "QUEUE FINISHED"
  ;;
wait)
  while [ "$(ready | wc -l)" -lt "${2:-8}" ] && running; do sleep 15; done
  running || echo "WORK STOPPED"
  echo "READY"; ready
  ;;
pictures)
  shift
  npm run -s pack -- "$@" && npm run -s build >/dev/null && npm run -s shots -- "$@"
  ;;
publish)
  text=$2; shift 2
  out=$(mktemp -d)
  OUT=$out node scripts/export-prints.mjs "$@" && "$PY" pipeline/check_prints.py "$out" || { echo "print check failed, nothing published"; exit 1; }
  rm -rf "$out"
  for s in "$@"; do for f in view.glb print.glb floor.webp thumb.webp photos.json; do [ -f "public/models/$s/$f" ] || { echo "missing $s/$f, nothing published"; exit 1; }; done; done
  git add -A && git commit -qm "$text${COMMIT_TRAILER:+

$COMMIT_TRAILER}"
  branch=$(git branch --show-current)
  git fetch -q origin main && git merge -q --no-edit origin/main
  git push -q origin "$branch" 2>&1 | grep -v remote
  git push -q origin HEAD:main 2>&1 | grep -v remote
  sha=$(git rev-parse HEAD)
  for _ in $(seq 40); do
    sleep 5
    state=$(gh api "repos/amrte/slony/actions/runs?head_sha=$sha&branch=main" -q '.workflow_runs[0]|[.status,.conclusion]|@tsv')
    case "$state" in *completed*) break ;; esac
  done
  echo "publishing: $state"
  for s in "$@"; do for f in view.glb print.glb thumb.webp; do
    got=$(curl -s -m 60 -o /dev/null -w '%{http_code} %{size_download}' "$SITE/models/$s/$f")
    [ "$got" = "200 $(stat -c %s "public/models/$s/$f")" ] || echo "NOT LIVE $s/$f: $got"
  done; done
  echo "checked $# elephants on the live site"
  ;;
*) sed -n '2,8p' "$0" ;;
esac
