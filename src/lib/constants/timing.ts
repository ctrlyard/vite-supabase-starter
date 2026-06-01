/**
 * Centralized timing constants — never hardcode setTimeout/setInterval values.
 * Import from @/lib/constants instead.
 */

// ── Polling intervals ──────────────────────────────────
export const BADGE_POLL_INTERVAL_MS = 30_000       // 30s — badge count refresh
export const VERSION_CHECK_INTERVAL_MS = 60_000    // 60s — build version check

// ── Auth timeouts ──────────────────────────────────────
export const AUTH_FETCH_TIMEOUT_MS = 15_000        // edge function timeout
export const POSTGREST_TIMEOUT_MS = 15_000         // global fetch timeout for Supabase queries
export const AUTH_LOADING_ESCAPE_MS = 5_000        // force sign-out escape hatch

// ── UI feedback ────────────────────────────────────────
export const ERROR_DISPLAY_MS = 3_000              // error message auto-dismiss
export const COPIED_FLASH_MS = 2_000               // "Copied!" indicator duration
export const STATUS_RESULT_FLASH_MS = 2_000        // status update result auto-dismiss
export const ANIMATION_BAR_DELAY_MS = 100          // slight delay before animated elements
export const SCROLL_MICRO_DELAY_MS = 50            // micro-delay for scroll-into-view

// ── Form lifecycle ─────────────────────────────────────
export const SUCCESS_NAV_MS = 1_000                // navigate back after success
export const SUBMIT_RESET_MS = 8_000               // reset submit state to 'idle'
export const SUCCESS_FLASH_MS = 3_000              // success indicator auto-dismiss
export const DEBOUNCE_INPUT_MS = 400               // input debounce (search, validation)
export const SHEET_CLOSE_DELAY_MS = 600            // delay before closing sheet after action
export const NAV_AFTER_ACTION_MS = 800             // navigate away after successful form submit
