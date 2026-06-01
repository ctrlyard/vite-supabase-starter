/**
 * Z-index layer hierarchy — Single Source of Truth for every z-index in the app.
 *
 * Layer              | Value    | Used by
 * -------------------|----------|-------------------------------------------------
 * content            | z-10     | Floating elements within scrollable content
 * sticky             | z-30     | Sticky headers (PageHeader)
 * nav                | z-40     | Top navigation bar
 * overlay            | z-50     | Modals, popovers, generic overlays
 * sheetBackdrop      | z-[60]   | Bottom sheet backdrop
 * sheetPanel         | z-[61]   | Bottom sheet panel (above its own backdrop)
 * bottomNav          | z-[62]   | Bottom nav (above open sheets so tabs stay visible)
 * premiumLock        | z-[70]   | Paywall modal (above everything except toast)
 * skipLink           | z-[100]  | Accessibility skip-to-content link (focus-only)
 * toast              | z-[9999] | Toast notifications (always on top)
 *
 * Rules:
 *  1. Never hardcode z-index values — always import Z and use a named token.
 *  2. Add a new token here before using a new stacking context anywhere.
 *  3. Tokens increase monotonically — never reuse a value for two distinct layers.
 */
export const Z = {
    content:       "z-10",
    sticky:        "z-30",
    nav:           "z-40",
    overlay:       "z-50",
    sheetBackdrop: "z-[60]",
    sheetPanel:    "z-[61]",
    bottomNav:     "z-[62]",
    premiumLock:   "z-[70]",
    skipLink:      "z-[100]",
    toast:         "z-[9999]",
} as const

export type ZLayer = keyof typeof Z
