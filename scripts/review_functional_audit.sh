#!/usr/bin/env bash
# Every test gets fresh storage, a fresh process and only a local server URL.
set -uo pipefail
: "${AUDIT_CASES:?Missing audit case list}"
: "${RUNNER_TEMP:?Run in disposable CI only}"
export MOTHERSHIP_NO_BROWSER=1
export MOTHERSHIP_TEACHER_KEY=5030
export PORT=8877
export LOCAL_URL="http://127.0.0.1:$PORT"
logdir="$RUNNER_TEMP/mothership-audit-${AUDIT_GROUP:-local}"
mkdir -p "$logdir"
failed=0; passed=0; pid=""
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; pid=""; fi
}
trap cleanup EXIT
printf '| Browser case | Result |\n|---|---|\n' >> "$GITHUB_STEP_SUMMARY"
for test in $AUDIT_CASES; do
  if [[ ! "$test" =~ ^test_[A-Za-z0-9_]+\.cjs$ || ! -f "tests/$test" ]]; then echo "Invalid audit test: $test"; exit 2; fi
  echo "::group::$test"
  MOTHERSHIP_DATA_DIR="$(mktemp -d "$RUNNER_TEMP/mothership-data-XXXXXX")" python server.py > "$logdir/$test.server.log" 2>&1 &
  pid=$!
  ready=0
  for i in $(seq 1 60); do
    if curl -fsS "$LOCAL_URL/api/health" >/dev/null 2>&1; then ready=1; break; fi
    if ! kill -0 "$pid" 2>/dev/null; then break; fi
    sleep 1
  done
  if [[ $ready -eq 1 ]] && timeout 240s node "tests/$test" 2>&1 | tee "$logdir/$test.log"; then
    printf '| %s | PASS |\n' "$test" >> "$GITHUB_STEP_SUMMARY"
    echo "AUDIT_PASS $test"
    passed=$((passed+1))
  else
    printf '| %s | FAIL |\n' "$test" >> "$GITHUB_STEP_SUMMARY"
    echo "AUDIT_FAIL $test"
    tail -80 "$logdir/$test.server.log" || true
    failed=$((failed+1))
  fi
  cleanup
  echo "::endgroup::"
done
echo "AUDIT_TOTAL passed=$passed failed=$failed"
[[ $failed -eq 0 ]]
