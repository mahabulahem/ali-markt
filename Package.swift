// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "SunDooK",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "SunDooK", targets: ["SunDooK"])],
    targets: [.target(name: "SunDooK")],
    swiftLanguageModes: [.v5]
)
