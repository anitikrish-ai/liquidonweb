// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "LiquidGlassCore",
    products: [
        .library(
            name: "LiquidGlassCore",
            targets: ["LiquidGlassCore"]
        ),
        .executable(
            name: "LiquidGlassWasm",
            targets: ["LiquidGlassCore"]
        ),
    ],
    targets: [
        .target(
            name: "LiquidGlassCore",
            swiftSettings: [
                .enableExperimentalFeature("Extern"),
            ]
        ),
        .testTarget(
            name: "LiquidGlassCoreTests",
            dependencies: ["LiquidGlassCore"]
        ),
    ]
)
