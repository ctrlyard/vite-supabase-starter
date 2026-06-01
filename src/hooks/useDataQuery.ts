/**
 * useDataQuery — Simple data fetching hook with loading/error state.
 *
 * Use this for single-fetch queries (not paginated lists).
 * For paginated lists, use usePaginatedQuery instead.
 *
 * Usage:
 *   const { data, isLoading, error, refresh } = useDataQuery(
 *     () => fetchProfile(userId),
 *     [userId]                          // re-fetch when these deps change
 *   )
 */

import { useState, useEffect, useCallback, useRef } from "react"
import { getErrorMessage } from "@/lib/handleError"

interface UseDataQueryResult<T> {
    data: T | null
    isLoading: boolean
    error: string | null
    refresh: () => void
}

export function useDataQuery<T>(
    fetcher: () => Promise<T>,
    deps: unknown[] = []
): UseDataQueryResult<T> {
    const [data, setData] = useState<T | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const mountedRef = useRef(true)
    const [refreshKey, setRefreshKey] = useState(0)

    useEffect(() => {
        mountedRef.current = true
        return () => { mountedRef.current = false }
    }, [])

    useEffect(() => {
        let cancelled = false
        setIsLoading(true)
        setError(null)

        fetcher()
            .then((result) => {
                if (!cancelled && mountedRef.current) {
                    setData(result)
                }
            })
            .catch((err) => {
                if (!cancelled && mountedRef.current) {
                    setError(getErrorMessage(err))
                }
            })
            .finally(() => {
                if (!cancelled && mountedRef.current) {
                    setIsLoading(false)
                }
            })

        return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshKey, ...deps])

    const refresh = useCallback(() => setRefreshKey((k) => k + 1), [])

    return { data, isLoading, error, refresh }
}
