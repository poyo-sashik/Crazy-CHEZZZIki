#!/bin/bash
set -euo pipefail

if [[ "$(uname -s)" != Darwin ]]; then
  echo 'Для сборки .app нужны macOS и Command Line Tools для Xcode.' >&2
  exit 1
fi

cd "$(dirname "$0")/.."
app="dist/Crazy Chezz.app"
bin="$app/Contents/MacOS/CrazyChezz"
resources="$app/Contents/Resources"
mkdir -p "$resources" "$app/Contents/MacOS"
cp macos/Info.plist "$app/Contents/Info.plist"
cp macos/Game.icns "$resources/Game.icns"
cp dist/CrazyChezz.html "$resources/game.html"

xcrun --sdk macosx clang -arch x86_64 -arch arm64 -mmacosx-version-min=11.0 \
  -fobjc-arc -O2 -Wall -framework Cocoa -framework WebKit macos/main.m -o "$bin"
xcrun lipo -verify_arch x86_64 arm64 "$bin"
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - "$app"
codesign --verify --strict --verbose "$app"
ditto -c -k --keepParent "$app" dist/CrazyChezz-macOS.zip
