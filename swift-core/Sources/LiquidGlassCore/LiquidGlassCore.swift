// LiquidGlassCore.swift
// Compact, zero-dependency Swift 6 core for Swift Liquid Glass.
// Compiles to freestanding WebAssembly (Embedded SwiftWasm) with C-ABI exports.

public enum SurfaceCategory: Int32 {
    case skip = 0
    case navigation = 1
    case sidebar = 2
    case card = 3
    case button = 4
    case input = 5
    case search = 6
    case dropdown = 7
    case menu = 8
    case tabs = 9
    case toolbar = 10
    case dialog = 11
    case modal = 12
    case floating = 13
    case notification = 14
    case panel = 15
}

public enum ElementTagCode: Int32 {
    case generic = 0
    case nav = 1
    case header = 2
    case aside = 3
    case article = 4
    case section = 5
    case button = 6
    case input = 7
    case select = 8
    case dialog = 9
    case form = 10
    case footer = 11
    case media = 12 // img, video, canvas, svg, iframe
}

public enum AriaRoleCode: Int32 {
    case none = 0
    case navigation = 1
    case complementary = 2
    case button = 3
    case search = 4
    case menu = 5
    case listbox = 6
    case tablist = 7
    case toolbar = 8
    case dialog = 9
    case alertdialog = 10
    case status = 11
    case region = 12
}

/// Returns the ABI version integer (100 = 1.0.0)
@_cdecl("lg_version")
public func lgVersion() -> Int32 {
    return 100
}

/// Scores whether an existing DOM element is safe and worthwhile to transform
/// into Liquid Glass without disrupting layout or media (0..100).
@_cdecl("lg_surface_score")
public func lgSurfaceScore(
    width: Int32,
    height: Int32,
    hasBg: Int32,
    isInteractive: Int32,
    isFixed: Int32,
    isOpaqueMedia: Int32
) -> Int32 {
    if isOpaqueMedia != 0 { return 0 }
    if width < 28 || height < 24 { return 0 }

    var score: Int32 = 20
    if hasBg != 0 { score += 30 }
    if isInteractive != 0 { score += 20 }
    if isFixed != 0 { score += 25 }

    // Penalize oversized page wrappers so we never turn <body> / full-page shells into glass
    if width > 1380 && height > 860 && isFixed == 0 {
        score -= 45
    }

    if score < 0 { return 0 }
    if score > 100 { return 100 }
    return score
}

/// Classifies an existing website element into one of the 15 Liquid Glass component treatments.
@_cdecl("lg_classify_element")
public func lgClassifyElement(
    tagCode: Int32,
    roleCode: Int32,
    width: Int32,
    height: Int32,
    hasBg: Int32,
    isFixed: Int32
) -> Int32 {
    if tagCode == ElementTagCode.media.rawValue { return SurfaceCategory.skip.rawValue }
    if width < 28 || height < 24 { return SurfaceCategory.skip.rawValue }

    // Explicit ARIA role takes highest priority
    switch roleCode {
    case AriaRoleCode.navigation.rawValue:
        return SurfaceCategory.navigation.rawValue
    case AriaRoleCode.complementary.rawValue:
        return SurfaceCategory.sidebar.rawValue
    case AriaRoleCode.search.rawValue:
        return SurfaceCategory.search.rawValue
    case AriaRoleCode.menu.rawValue:
        return SurfaceCategory.menu.rawValue
    case AriaRoleCode.listbox.rawValue:
        return SurfaceCategory.dropdown.rawValue
    case AriaRoleCode.tablist.rawValue:
        return SurfaceCategory.tabs.rawValue
    case AriaRoleCode.toolbar.rawValue:
        return SurfaceCategory.toolbar.rawValue
    case AriaRoleCode.alertdialog.rawValue:
        return SurfaceCategory.modal.rawValue
    case AriaRoleCode.dialog.rawValue:
        return SurfaceCategory.dialog.rawValue
    case AriaRoleCode.status.rawValue:
        return SurfaceCategory.notification.rawValue
    case AriaRoleCode.button.rawValue:
        return SurfaceCategory.button.rawValue
    default:
        break
    }

    // Semantic HTML tag classification
    switch tagCode {
    case ElementTagCode.nav.rawValue, ElementTagCode.header.rawValue:
        return height <= 128 ? SurfaceCategory.navigation.rawValue : SurfaceCategory.panel.rawValue
    case ElementTagCode.aside.rawValue:
        return SurfaceCategory.sidebar.rawValue
    case ElementTagCode.button.rawValue:
        return SurfaceCategory.button.rawValue
    case ElementTagCode.input.rawValue:
        return SurfaceCategory.input.rawValue
    case ElementTagCode.select.rawValue:
        return SurfaceCategory.dropdown.rawValue
    case ElementTagCode.dialog.rawValue:
        return SurfaceCategory.modal.rawValue
    case ElementTagCode.article.rawValue:
        return hasBg != 0 ? SurfaceCategory.card.rawValue : SurfaceCategory.skip.rawValue
    case ElementTagCode.footer.rawValue:
        return hasBg != 0 ? SurfaceCategory.panel.rawValue : SurfaceCategory.skip.rawValue
    default:
        break
    }

    // Geometric heuristics for floating controls & cards
    if isFixed != 0 {
        if width <= 420 && height <= 140 {
            return SurfaceCategory.floating.rawValue
        }
        return SurfaceCategory.toolbar.rawValue
    }

    if hasBg != 0 && width >= 140 && width <= 720 && height >= 72 && height <= 640 {
        return SurfaceCategory.card.rawValue
    }

    if hasBg != 0 && width >= 220 && height >= 160 && width <= 1180 && height <= 760 {
        return SurfaceCategory.panel.rawValue
    }

    return SurfaceCategory.skip.rawValue
}

/// Computes adaptive backdrop blur (px) per Apple Liquid Glass material hierarchy.
@_cdecl("lg_compute_blur")
public func lgComputeBlur(
    baseBlur: Float,
    categoryId: Int32,
    isDark: Int32,
    lowPower: Int32
) -> Float {
    var scale: Float = 1.0
    switch categoryId {
    case SurfaceCategory.navigation.rawValue,
         SurfaceCategory.toolbar.rawValue,
         SurfaceCategory.floating.rawValue:
        scale = 1.15
    case SurfaceCategory.modal.rawValue,
         SurfaceCategory.dialog.rawValue,
         SurfaceCategory.menu.rawValue,
         SurfaceCategory.dropdown.rawValue:
        scale = 1.25
    case SurfaceCategory.button.rawValue,
         SurfaceCategory.input.rawValue,
         SurfaceCategory.search.rawValue,
         SurfaceCategory.tabs.rawValue:
        scale = 0.65
    case SurfaceCategory.sidebar.rawValue,
         SurfaceCategory.panel.rawValue:
        scale = 1.05
    case SurfaceCategory.notification.rawValue:
        scale = 1.10
    default:
        scale = 0.90
    }

    var result = baseBlur * scale
    if isDark != 0 {
        result *= 1.08
    }
    if lowPower != 0 && result > 14.0 {
        result = 14.0
    }
    if result < 0.0 { return 0.0 }
    if result > 40.0 { return 40.0 }
    return result
}

/// Computes adaptive translucent background opacity (0.08..0.88) maintaining contrast.
@_cdecl("lg_compute_alpha")
public func lgComputeAlpha(
    transparency: Float,
    categoryId: Int32,
    isDark: Int32
) -> Float {
    // transparency: 0 = nearly opaque glass, 100 = ultra-clear crystal glass
    let clamped = transparency < 0.0 ? 0.0 : (transparency > 100.0 ? 100.0 : transparency)
    var opacity = 0.86 - (clamped * 0.0068)

    if isDark != 0 {
        opacity += 0.06
    }

    switch categoryId {
    case SurfaceCategory.modal.rawValue,
         SurfaceCategory.dialog.rawValue,
         SurfaceCategory.menu.rawValue,
         SurfaceCategory.dropdown.rawValue:
        opacity += 0.12
    case SurfaceCategory.input.rawValue,
         SurfaceCategory.search.rawValue:
        opacity += 0.08
    case SurfaceCategory.button.rawValue:
        opacity -= 0.04
    default:
        break
    }

    if opacity < 0.10 { return 0.10 }
    if opacity > 0.88 { return 0.88 }
    return opacity
}

/// Computes adaptive backdrop vibrancy saturation percentage (100..260).
@_cdecl("lg_compute_saturation")
public func lgComputeSaturation(
    baseSat: Float,
    categoryId: Int32,
    isDark: Int32
) -> Float {
    var sat = baseSat
    if isDark != 0 {
        sat += 15.0
    }
    if categoryId == SurfaceCategory.navigation.rawValue
        || categoryId == SurfaceCategory.toolbar.rawValue
        || categoryId == SurfaceCategory.floating.rawValue
    {
        sat += 12.0
    }
    if sat < 100.0 { return 100.0 }
    if sat > 260.0 { return 260.0 }
    return sat
}

/// Computes specular edge highlight alpha (0.0..0.75).
@_cdecl("lg_compute_specular")
public func lgComputeSpecular(
    highlights: Float,
    categoryId: Int32,
    isDark: Int32
) -> Float {
    let clamped = highlights < 0.0 ? 0.0 : (highlights > 100.0 ? 100.0 : highlights)
    var factor: Float = clamped * 0.0065
    if isDark != 0 {
        factor *= 0.62
    }
    if categoryId == SurfaceCategory.floating.rawValue
        || categoryId == SurfaceCategory.modal.rawValue
        || categoryId == SurfaceCategory.button.rawValue
    {
        factor *= 1.15
    }
    if factor > 0.75 { return 0.75 }
    return factor
}

/// Computes harmonized corner radius (px) obeying Apple concentric geometry.
@_cdecl("lg_compute_radius")
public func lgComputeRadius(
    baseRadius: Float,
    categoryId: Int32
) -> Float {
    let r = baseRadius < 0.0 ? 0.0 : (baseRadius > 32.0 ? 32.0 : baseRadius)
    switch categoryId {
    case SurfaceCategory.navigation.rawValue:
        return r * 0.85
    case SurfaceCategory.button.rawValue,
         SurfaceCategory.input.rawValue,
         SurfaceCategory.tabs.rawValue:
        return r * 0.65
    case SurfaceCategory.search.rawValue:
        return r * 0.90
    case SurfaceCategory.modal.rawValue,
         SurfaceCategory.dialog.rawValue:
        return r * 1.25
    case SurfaceCategory.sidebar.rawValue:
        return r * 0.95
    default:
        return r
    }
}
