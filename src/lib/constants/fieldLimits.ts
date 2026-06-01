/**
 * Field length limits — single source of truth for all text field constraints.
 * Must match CHECK constraints in your database migrations.
 *
 * Usage:
 *   import { FIELD_LIMITS } from "@/lib/constants"
 *   <input maxLength={FIELD_LIMITS.title} />
 */
export const FIELD_LIMITS = {
    title:       100,
    description: 2000,
    body:        10000,
    name:        80,
    email:       254,
    phone:       20,
    url:         500,
    note:        500,
    tag:         50,
} as const

export type FieldLimitKey = keyof typeof FIELD_LIMITS
