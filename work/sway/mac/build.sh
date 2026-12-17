#!/bin/bash
# Usage: build.sh <absolute-html> <absolute-app> [absolute-icon.icns]
set -euo pipefail
if [[ $# -lt 2 || $# -gt 3 || ! -f "$1" || "$2" != /*.app ]]; then
    echo "Usage: build.sh <absolute-html> <absolute-app> [absolute-icon.icns]" >&2
    exit 2
fi
source_html="$1"
destination="$2"
icon="${3-}"
if [[ -n "$icon" && ! -f "$icon" ]]; then
    echo "Icon not found: $icon" >&2
    exit 2
fi
here="$(cd "$(dirname "$0")" && pwd)"
identifier="local.sway.game"
if [[ -e "$destination" || -L "$destination" ]]; then
    if [[ -L "$destination" || ! -d "$destination" ||
       "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$destination/Contents/Info.plist" 2>/dev/null || true)" != "$identifier" ]]; then
        echo "Refusing to replace unrelated path: $destination" >&2
        exit 2
    fi
fi
mkdir -p "$here/build/ModuleCache" "$(dirname "$destination")"
stage="$(mktemp -d "$here/build/package.XXXXXX")"
# File Provider automatically tags .app directories in Documents with
# FinderInfo. Stage without the extension for strict signature validation.
package="$stage/Sway"
contents="$package/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"
cp -X "$here/Info.plist" "$contents/Info.plist"
cp -X "$source_html" "$contents/Resources/Sway.html"
if [[ -n "$icon" ]]; then
    cp -X "$icon" "$contents/Resources/Sway.icns"
    /usr/libexec/PlistBuddy -c 'Add :CFBundleIconFile string Sway.icns' "$contents/Info.plist"
fi
plutil -lint "$contents/Info.plist"
sdk="$(xcrun --sdk macosx --show-sdk-path)"
for arch in arm64 x86_64; do
    native="$here/build/Sway-$arch"
    if [[ ! -x "$native" || "$here/main.swift" -nt "$native" || "$here/build.sh" -nt "$native" ]]; then
        xcrun swiftc -target "$arch-apple-macosx12.0" -sdk "$sdk" \
            -module-cache-path "$here/build/ModuleCache" -module-name Sway \
            -O -whole-module-optimization "$here/main.swift" -o "$native"
    fi
done
xcrun lipo -create "$here/build/Sway-arm64" "$here/build/Sway-x86_64" -output "$contents/MacOS/Sway"
codesign --force --timestamp=none --sign - "$package"
codesign --verify --deep --strict --verbose=2 "$package"
if [[ -d "$destination" ]]; then
    mv "$destination" "$stage/Previous"
fi
mv "$package" "$destination"
codesign --verify --deep --verbose=2 "$destination"
xcrun lipo -archs "$destination/Contents/MacOS/Sway"
