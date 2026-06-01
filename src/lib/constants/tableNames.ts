/**
 * Table names — never hardcode "my_table" in a query.
 *
 * Usage:
 *   import { T } from "@/lib/constants"
 *   supabase.from(T.profiles).select(...)
 *
 * Add your app's tables here.
 */
export const T = {
    // ── Core system tables ──
    profiles:     "profiles",
    notifications: "notifications",
    audit_log:    "audit_log",

    // ── Add your domain tables below ──
    // example: items: "items",
} as const

export type TableName = (typeof T)[keyof typeof T]
