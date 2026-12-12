import XCTest
@testable import LiquidGlassCore

final class LiquidGlassCoreTests: XCTestCase {
    func testVersionMatchesABI() {
        XCTAssertEqual(lgVersion(), 100)
    }

    func testMediaElementsAreAlwaysSkipped() {
        XCTAssertEqual(lgSurfaceScore(width: 400, height: 300, hasBg: 1, isInteractive: 0, isFixed: 0, isOpaqueMedia: 1), 0)
        XCTAssertEqual(lgClassifyElement(tagCode: 12, roleCode: 0, width: 400, height: 300, hasBg: 1, isFixed: 0), 0)
    }

    func testNavigationAndModalClassification() {
        XCTAssertEqual(lgClassifyElement(tagCode: 1, roleCode: 1, width: 1200, height: 64, hasBg: 1, isFixed: 1), 1)
        XCTAssertEqual(lgClassifyElement(tagCode: 9, roleCode: 10, width: 480, height: 320, hasBg: 1, isFixed: 1), 12)
    }

    func testLowPowerClampsBlur() {
        XCTAssertEqual(lgComputeBlur(baseBlur: 24, categoryId: 12, isDark: 1, lowPower: 1), 14.0)
    }
}
