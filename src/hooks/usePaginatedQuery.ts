import { useCallback, useEffect, useRef, useState } from "react"
import { DEFAULT_PAGE_SIZE } from "@/lib/constants/pagination"

// ── Types ──────────────────────────────────────────────

interface UsePaginatedQueryOptions {
    /** Items per page (default 20) */
    pageSize?: number
    /** When false the hook skips fetching. Flipping to true triggers initial fetch. */
    enabled?: boolean
    /** IntersectionObserver rootMargin for pre-fetching (default "200px") */
    rootMargin?: string
}

interface UsePaginatedQueryResult<T> {
    items: T[]
    setItems: React.Dispatch<React.SetStateAction<T[]>>
    isLoading: boolean
    isLoadingMore: boolean
    hasMore: boolean
    /** Non-null when the last fetch threw an error */
    error: string | null
    /** Reset to page 0 and re-fetch */
    refresh: () => Promise<void>
    /** Manually trigger next page load */
    loadMore: () => void
    /** Callback ref — attach to a sentinel <div> at the bottom of your list */
    sentinelRef: (node: HTMLDivElement | null) => void
}

// ── Hook ───────────────────────────────────────────────

/**
 * Reusable infinite-scroll pagination hook.
 *
 * @param fetcher  Async function that receives `(from, to)` range indices
 *                 and returns an array of items for that page.
 *                 Wrap in `useCallback` — a new reference triggers an
 *                 automatic reset + re-fetch from page 0.
 * @param options  `pageSize` (default 20) and `enabled` (default true).
 *
 * Usage:
 *   const { items, isLoading, sentinelRef } = usePaginatedQuery(
 *     useCallback((from, to) => fetchItems(orgId, from, to), [orgId])
 *   )
 *   // Attach sentinelRef to a div at the bottom of your list
 *   <div ref={sentinelRef} />
 */
export function usePaginatedQuery<T>(
    fetcher: (from: number, to: number) => Promise<T[]>,
    options?: UsePaginatedQueryOptions
): UsePaginatedQueryResult<T> {
    const pageSize = options?.pageSize ?? DEFAULT_PAGE_SIZE
    const enabled = options?.enabled ?? true
    const rootMargin = options?.rootMargin ?? "200px"

    const [items, setItems] = useState<T[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isLoadingMore, setIsLoadingMore] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const pageRef = useRef(0)
    const fetchIdRef = useRef(0)
    const sentinelNodeRef = useRef<HTMLDivElement | null>(null)
    const observerRef = useRef<IntersectionObserver | null>(null)

    const hasMoreRef = useRef(hasMore)
    const isLoadingRef = useRef(isLoading)
    const isLoadingMoreRef = useRef(isLoadingMore)

    hasMoreRef.current = hasMore
    isLoadingRef.current = isLoading
    isLoadingMoreRef.current = isLoadingMore

    const fetchPage = useCallback(
        async (page: number, isInitial: boolean) => {
            const id = ++fetchIdRef.current

            if (isInitial) setIsLoading(true)
            else setIsLoadingMore(true)

            try {
                const from = page * pageSize
                const to = from + pageSize - 1
                const results = await fetcher(from, to)

                if (id !== fetchIdRef.current) return

                if (isInitial) setItems(results)
                else setItems((prev) => [...prev, ...results])

                setHasMore(results.length === pageSize)
                setError(null)
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load data')
            } finally {
                if (id === fetchIdRef.current) {
                    setIsLoading(false)
                    setIsLoadingMore(false)
                }
            }
        },
        [fetcher, pageSize]
    )

    useEffect(() => {
        if (!enabled) return
        pageRef.current = 0
        setHasMore(true)
        fetchPage(0, true)
    }, [fetchPage, enabled])

    const refresh = useCallback(async () => {
        pageRef.current = 0
        setHasMore(true)
        await fetchPage(0, true)
    }, [fetchPage])

    const loadMore = useCallback(() => {
        if (!hasMoreRef.current || isLoadingRef.current || isLoadingMoreRef.current) return
        pageRef.current += 1
        fetchPage(pageRef.current, false)
    }, [fetchPage])

    const sentinelRef = useCallback(
        (node: HTMLDivElement | null) => {
            if (observerRef.current) {
                observerRef.current.disconnect()
                observerRef.current = null
            }

            sentinelNodeRef.current = node
            if (!node) return

            const observer = new IntersectionObserver(
                (entries) => {
                    if (
                        entries[0]?.isIntersecting &&
                        hasMoreRef.current &&
                        !isLoadingRef.current &&
                        !isLoadingMoreRef.current
                    ) {
                        pageRef.current += 1
                        fetchPage(pageRef.current, false)
                    }
                },
                { rootMargin }
            )

            observer.observe(node)
            observerRef.current = observer
        },
        [fetchPage, rootMargin]
    )

    useEffect(() => {
        return () => {
            observerRef.current?.disconnect()
        }
    }, [])

    return {
        items,
        setItems,
        isLoading,
        isLoadingMore,
        hasMore,
        error,
        refresh,
        loadMore,
        sentinelRef,
    }
}
