/**
 * Route constants — never hardcode "/some/path" in navigate() or Link.
 *
 * Usage:
 *   import { ROUTES, routeTo } from "@/lib/constants"
 *   navigate(ROUTES.dashboard)
 *   navigate(routeTo.itemDetail("item-id-123"))
 *
 * Add your app's routes here.
 */
export const ROUTES = {
    // ── Auth ──
    login:        "/login",
    signup:       "/signup",

    // ── Core ──
    dashboard:    "/dashboard",
    profile:      "/profile",
    settings:     "/settings",
    notifications: "/notifications",

    // ── Example CRUD module ──
    items:        "/items",
    itemNew:      "/items/new",
    itemDetail:   "/items/:id",
} as const

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES]

/**
 * Dynamic route builders — for routes with path parameters.
 *
 * Usage:
 *   navigate(routeTo.itemDetail("abc-123"))
 */
export const routeTo = {
    itemDetail: (id: string) => `/items/${id}`,
}
