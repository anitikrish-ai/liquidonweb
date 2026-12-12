#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Safari Web Extension conversion requires macOS with Xcode 15+ installed."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
OUT_DIR="${1:-$SCRIPT_DIR/xcode-project}"

echo "Converting Swift Liquid Glass Safari Adapter into an Xcode project at: $OUT_DIR"
xcrun safari-web-extension-converter "$SCRIPT_DIR" \
  --project-location "$OUT_DIR" \
  --app-name "Swift Liquid Glass" \
  --bundle-identifier "dev.swiftliquidglass.safari" \
  --swift \
  --macos-only \
  --no-open

echo "Done! Open $OUT_DIR/Swift Liquid Glass/Swift Liquid Glass.xcodeproj in Xcode to sign and run."
