# Swift Liquid Glass — Safari Web Extension Adapter

Safari requires extensions to be wrapped in a signed native macOS/iOS app container built with Xcode. Unlike Google Chrome or Microsoft Edge, Safari cannot load an unpacked Chromium `.zip` directly.

## Requirements
- macOS Sonoma (14.0) or later
- Safari 17+
- Xcode 15+ with Command Line Tools

## Build Steps on macOS
1. Extract `swift-liquid-glass-safari-adapter.zip`.
2. Run `./convert-for-xcode.sh` in Terminal.
3. Open the generated Xcode project, select your Apple Development signing team, and build & run (`⌘R`).
4. In Safari, open **Settings → Extensions** and enable **Swift Liquid Glass**.
