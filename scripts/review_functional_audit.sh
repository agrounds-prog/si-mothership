#!/usr/bin/env bash
# Every test gets fresh storage, a fresh process and only a local server URL.
set -uo pipefail
: "${AUDIT_CASES:?Missing audit case list}"
: "${RUNNER_TEMP:?Run in disposable CI only}"
: "${GITHUB_STEP_SUMMARY:?Run as a GitHub Actions job}"
export MOTHERSHIP_NO_BROWSER=1
export MOTHERSHIP_TEACHER_KEY=5030
export PORT=8877
export LOCAL_URL="http://127.0.0.1:$PORT"
# The boot suite's public probe is opt-in from the official main workflow only.
export MOTHERSHIP_LOCAL_ONLY="${MOTHERSHIP_LOCAL_ONLY:-1}"
logdir="$RUNNER_TEMP/mothership-audit-${AUDIT_GROUP:-local}"
mkdir -p "$logdir"
failed=0; passed=0; isolated=0; pid=""
declare -A seen_sessions=()
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; pid=""; fi
}
trap cleanup EXIT
printf '| Browser case | Fresh classroom | Result |\n|---|---|---|\n' >> "$GITHUB_STEP_SUMMARY"
for test in $AUDIT_CASES; do
  if [[ ! "$test" =~ ^test_[A-Za-z0-9_]+\.cjs$ || ! -f "tests/$test" ]]; then echo "Invalid audit test: $test"; exit 2; fi
  echo "::group::$test"
  fresh=0; health=""; ready=0; session=""
  # Fail closed if the previous process leaked or the local port is occupied.
  if curl --max-time 2 -fsS "$LOCAL_URL/api/health" >/dev/null 2>&1; then
    echo "ISOLATION_FAIL local server was already responding before $test"
  elif ! data_dir="$(mktemp -d "$RUNNER_TEMP/mothership-data-XXXXXX")"; then
    echo "ISOLATION_FAIL temporary classroom storage could not be created"
  else
    MOTHERSHIP_DATA_DIR="$data_dir" python server.py > "$logdir/$test.server.log" 2>&1 &
    pid=$!
    for i in $(seq 1 60); do
      if ! kill -0 "$pid" 2>/dev/null; then break; fi
      if health="$(curl --max-time 2 -fsS "$LOCAL_URL/api/health" 2>/dev/null)"; then ready=1; break; fi
      sleep 1
    done
    if [[ $ready -eq 1 && -f "$data_dir/mothership_data.sqlite3" ]] && kill -0 "$pid" 2>/dev/null; then
      # Assert no active clients or persisted classroom state BEFORE each test.
      # Keep session IDs internal and ensure they never repeat across cases.
      session="$(python -c 'import json,re,sys; d=json.load(sys.stdin); assert d["ok"] is True and d["clients"]==0 and d["state_persisted"] is False; sid=d["session_id"]; assert re.fullmatch(r"[A-Za-z0-9_-]+",sid); print(sid)' <<< "$health")" || session=""
      if [[ -n "$session" ]] && [[ -z "${seen_sessions[$session]+seen}" ]]; then
        seen_sessions["$session"]=1
        fresh=1; isolated=$((isolated+1))
        echo "ISOLATION_PASS $test: new database, unique session, no persisted state or clients"
      else
        echo "ISOLATION_FAIL non-fresh, invalid or repeated classroom session"
      fi
    else
      echo "ISOLATION_FAIL isolated server or database not ready"
    fi
  fi
  if [[ $fresh -eq 1 ]] && timeout 240s node "tests/$test" 2>&1 | tee "$logdir/$test.log"; then
    printf '| %s | PASS | PASS |\n' "$test" >> "$GITHUB_STEP_SUMMARY"
    echo "AUDIT_PASS $test"
    passed=$((passed+1))
  else
    isolation_result=FAIL
    if [[ $fresh -eq 1 ]]; then isolation_result=PASS; fi
    printf '| %s | %s | FAIL |\n' "$test" "$isolation_result" >> "$GITHUB_STEP_SUMMARY"
    echo "AUDIT_FAIL $test"
    tail -80 "$logdir/$test.server.log" 2>/dev/null || true
    failed=$((failed+1))
  fi
  cleanup
  echo "::endgroup::"
done
echo "AUDIT_TOTAL passed=$passed failed=$failed isolated=$isolated"
[[ $failed -eq 0 && $isolated -eq $passed ]]
