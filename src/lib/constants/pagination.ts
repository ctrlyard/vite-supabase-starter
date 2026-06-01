/** Default page size for all paginated queries */
export const DEFAULT_PAGE_SIZE = 20

/**
 * Per-module query limits.
 * Override DEFAULT_PAGE_SIZE only when a module genuinely needs different paging.
 */
export const QUERY_LIMITS = {
    notifications: 30,
    search:        10,
    // Add module-specific overrides here
} as const
