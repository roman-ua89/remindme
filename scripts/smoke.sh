#!/usr/bin/env bash
# Smoke test a deployment: the SPA shell is served (at / and at a deep link), and the API reports the expected commit.
#
# Usage: scripts/smoke.sh <base-url> [expected-sha]
#   base-url      e.g. https://remindme-abc123.vercel.app (no trailing slash needed)
#   expected-sha  commit that /api/v1/health must report; omit to skip the commit check (e.g. after a rollback)
#
# Env:
#   VERCEL_AUTOMATION_BYPASS_SECRET  sent as x-vercel-protection-bypass when set (protected deployment URLs)
#   SMOKE_TIMEOUT                    seconds to keep retrying before failing (default 60)
#   SMOKE_INTERVAL                   seconds between attempts (default 5)
#   SMOKE_DEEP_LINK                  client-side route that must also get the SPA shell (default /player);
#                                    set it empty to skip, e.g. after rolling back to a deployment older than the fallback
#
# Retries the whole check until it passes or the timeout runs out, so a cold start or a URL that
# still serves the previous commit gets time to settle instead of failing on the first answer.
set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 ]]; then
    echo "Usage: $0 <base-url> [expected-sha]" >&2
    exit 64
fi

BASE="${1%/}"
SHA="${2:-}"
TIMEOUT="${SMOKE_TIMEOUT:-60}"
INTERVAL="${SMOKE_INTERVAL:-5}"
DEEP_LINK="${SMOKE_DEEP_LINK-/player}"

HDR=()
if [[ -n "${VERCEL_AUTOMATION_BYPASS_SECRET:-}" ]]; then
    HDR=(-H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET")
fi

fetch() {
    # ${HDR[@]+...} keeps `set -u` happy on bash 3.2 when the array is empty.
    curl -fsS --max-time 15 ${HDR[@]+"${HDR[@]}"} "$1"
}

check() {
    local page health
    if ! page="$(fetch "$BASE/" 2>&1)"; then
        REASON="GET / failed: $page"
        return 1
    fi
    if [[ "$page" != *'<div id="app"'* ]]; then
        REASON='GET / did not contain <div id="app"'
        return 1
    fi
    # A client-side route opened directly (reload, bookmark) must get the SPA shell too, not a 404.
    if [[ -n "$DEEP_LINK" ]]; then
        if ! page="$(fetch "$BASE$DEEP_LINK" 2>&1)"; then
            REASON="GET $DEEP_LINK (SPA fallback) failed: $page"
            return 1
        fi
        if [[ "$page" != *'<div id="app"'* ]]; then
            REASON="GET $DEEP_LINK (SPA fallback) did not contain <div id=\"app\""
            return 1
        fi
    fi
    if ! health="$(fetch "$BASE/api/v1/health" 2>&1)"; then
        REASON="GET /api/v1/health failed: $health"
        return 1
    fi
    if [[ "$health" != *'"status":"ok"'* ]]; then
        REASON="health is not ok: $health"
        return 1
    fi
    if [[ -n "$SHA" && "$health" != *"\"commit\":\"$SHA\""* ]]; then
        REASON="health reports a different commit (want $SHA): $health"
        return 1
    fi
    return 0
}

REASON=''
deadline=$((SECONDS + TIMEOUT))
attempt=1
until check; do
    if ((SECONDS >= deadline)); then
        echo "Smoke FAILED for $BASE after $attempt attempt(s): $REASON" >&2
        exit 1
    fi
    echo "Attempt $attempt: $REASON; retrying in ${INTERVAL}s" >&2
    attempt=$((attempt + 1))
    sleep "$INTERVAL"
done

if [[ -n "$SHA" ]]; then
    echo "Smoke OK: $BASE is serving $SHA"
else
    echo "Smoke OK: $BASE is up (commit not checked)"
fi
