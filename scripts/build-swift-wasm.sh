#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SWIFT_DIR="$ROOT_DIR/swift-core"
OUT_WASM_PUBLIC="$ROOT_DIR/public/wasm/liquid-glass-core.wasm"
OUT_WASM_EXT="$ROOT_DIR/extension/wasm/liquid-glass-core.wasm"

echo "Checking Swift toolchain and SwiftWasm SDK..."
if ! command -v swift >/dev/null 2>&1; then
  echo "Swift toolchain not found on PATH."
  echo "Install Swift 6.2+ and the official SwiftWasm SDK:"
  echo "  swift sdk install https://download.swift.org/swift-6.2-release/wasm-sdk/swift-6.2-RELEASE/swift-6.2-RELEASE_wasm.artifactbundle.tar.gz"
  echo "Falling back to deterministic ABI-identical WASM generator (scripts/generate-wasm-core.mjs)..."
  node "$ROOT_DIR/scripts/generate-wasm-core.mjs"
  exit 0
fi

WASM_SDK="$(swift sdk list 2>/dev/null | grep -i wasm | head -n 1 || true)"
if [ -z "$WASM_SDK" ]; then
  echo "Swift is installed ($(swift --version | head -n 1)), but no SwiftWasm SDK was detected."
  echo "Install it via: swift sdk install https://download.swift.org/swift-6.2-release/wasm-sdk/swift-6.2-RELEASE/swift-6.2-RELEASE_wasm.artifactbundle.tar.gz"
  echo "Falling back to deterministic ABI-identical WASM generator (scripts/generate-wasm-core.mjs)..."
  node "$ROOT_DIR/scripts/generate-wasm-core.mjs"
  exit 0
fi

echo "Compiling Swift LiquidGlassCore with SDK: $WASM_SDK"
mkdir -p "$(dirname "$OUT_WASM_PUBLIC")" "$(dirname "$OUT_WASM_EXT")"

cd "$SWIFT_DIR"
swift build \
  --swift-sdk "$WASM_SDK" \
  -c release \
  --product LiquidGlassWasm \
  -Xswiftc -enable-experimental-feature \
  -Xswiftc Embedded \
  -Xlinker --no-entry \
  -Xlinker --export-dynamic

BUILT_WASM="$(find "$SWIFT_DIR/.build" -name "LiquidGlassWasm.wasm" | head -n 1)"
if [ -z "$BUILT_WASM" ]; then
  echo "Error: LiquidGlassWasm.wasm was not emitted."
  exit 1
fi

cp "$BUILT_WASM" "$OUT_WASM_PUBLIC"
cp "$BUILT_WASM" "$OUT_WASM_EXT"
echo "SwiftWasm binary built: $(wc -c < "$OUT_WASM_PUBLIC") bytes"
