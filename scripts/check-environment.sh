#!/usr/bin/env bash
set -u

PASS=0
FAIL=0
WARN=0

green() { printf '\033[32m✓\033[0m %s\n' "$1"; }
red() { printf '\033[31m✕\033[0m %s\n' "$1"; }
yellow() { printf '\033[33m!\033[0m %s\n' "$1"; }

ok() { PASS=$((PASS + 1)); green "$1"; }
bad() { FAIL=$((FAIL + 1)); red "$1"; }
warn() { WARN=$((WARN + 1)); yellow "$1"; }

have() { command -v "$1" >/dev/null 2>&1; }

echo "========================================"
echo " Environment readiness check"
echo " (host tools — run before / with the app)"
echo "========================================"
echo

# Node / npm
if have node; then
  NODE_V="$(node -v | sed 's/^v//')"
  NODE_MAJOR="${NODE_V%%.*}"
  if [ "$NODE_MAJOR" -ge 20 ]; then
    ok "Node.js v$NODE_V (>= 20 required)"
  else
    bad "Node.js v$NODE_V (need >= 20, ideally 20 LTS)"
  fi
else
  bad "Node.js not found — install Node 20 LTS from https://nodejs.org"
fi

if have npm; then
  ok "npm $(npm -v)"
else
  bad "npm not found"
fi

if have npx; then
  ok "npx available"
else
  bad "npx not found"
fi

if have watchman; then
  ok "Watchman $(watchman version 2>/dev/null | head -1 || echo installed)"
else
  warn "Watchman not found (recommended on macOS: brew install watchman)"
fi

# Expo CLI via npx (no global install required)
if have npx; then
  if npx --yes expo --version >/dev/null 2>&1; then
    ok "Expo CLI reachable via npx (expo $(npx --yes expo --version 2>/dev/null))"
  else
    warn "Could not invoke Expo CLI via npx (will work after npm install in this repo)"
  fi
fi

# macOS / Xcode / iOS
if [ "$(uname -s)" = "Darwin" ]; then
  ok "macOS $(sw_vers -productVersion 2>/dev/null || echo detected)"

  if have xcodebuild; then
    XCODE_V="$(xcodebuild -version 2>/dev/null | head -1)"
    ok "Xcode: $XCODE_V"
  else
    bad "Xcode / xcodebuild not found — install Xcode from the App Store"
  fi

  if xcode-select -p >/dev/null 2>&1; then
    ok "Xcode CLT path: $(xcode-select -p)"
  else
    bad "Xcode Command Line Tools not selected (xcode-select --install)"
  fi

  if have xcrun && xcrun simctl list devices available >/dev/null 2>&1; then
    SIM_COUNT="$(xcrun simctl list devices available 2>/dev/null | grep -c 'iPhone\|iPad' || true)"
    if [ "${SIM_COUNT:-0}" -gt 0 ]; then
      ok "iOS Simulator runtimes available ($SIM_COUNT device lines)"
    else
      bad "No iOS Simulator devices found — install a simulator runtime in Xcode → Settings → Platforms"
    fi
  else
    bad "simctl unavailable — open Xcode once and install iOS Simulator"
  fi

  if have pod; then
    ok "CocoaPods $(pod --version 2>/dev/null)"
  else
    warn "CocoaPods not found (needed for ios native builds: sudo gem install cocoapods)"
  fi
else
  warn "Not macOS — iOS Simulator / Xcode checks skipped"
fi

# Android
if have java; then
  JAVA_V="$(java -version 2>&1 | head -1)"
  ok "Java: $JAVA_V"
else
  warn "Java not found in PATH (Android Studio usually provides one)"
fi

if [ -n "${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}" ]; then
  SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
  ok "Android SDK path: $SDK"
else
  warn "ANDROID_HOME / ANDROID_SDK_ROOT not set — configure after installing Android Studio"
fi

if have adb; then
  ok "adb $(adb version 2>/dev/null | head -1)"
else
  warn "adb not found — add Android platform-tools to PATH"
fi

if have emulator; then
  ok "Android emulator binary found"
else
  warn "Android emulator binary not in PATH — create an AVD in Android Studio"
fi

# Project local checks
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [ -f package.json ]; then
  ok "package.json present"
else
  bad "package.json missing"
fi

if [ -d node_modules/expo ] && [ -d node_modules/react-native ]; then
  ok "node_modules installed (expo + react-native present)"
else
  warn "Dependencies not installed yet — run: npm install"
fi

if [ -d patches ] && ls patches/*.patch >/dev/null 2>&1; then
  ok "patch-package patches present"
else
  warn "No patches directory (unexpected for this test repo)"
fi

echo
echo "----------------------------------------"
echo " Result: $PASS passed · $FAIL failed · $WARN warnings"
echo "----------------------------------------"

if [ "$FAIL" -eq 0 ]; then
  echo
  echo "Host tools look ready."
  echo "Next:"
  echo "  1) npm install"
  echo "  2) npm start"
  echo "  3) Open in iOS Simulator and/or Android Emulator"
  echo "  4) Confirm the in-app dashboard is all green"
  exit 0
fi

echo
echo "Fix the failed items above, then re-run: npm run check:env"
exit 1
