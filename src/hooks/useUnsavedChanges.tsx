/**
 * useUnsavedChanges — guards against accidental data loss on form pages.
 *
 * Two layers of protection:
 *   1. `beforeunload` — browser-native dialog on refresh/close (web only)
 *   2. `useBlocker`   — React Router blocker for SPA navigation (back button, links)
 *
 * Usage:
 *   const isDirty = !!(title || description)
 *   const { ConfirmDialog } = useUnsavedChanges({ isDirty })
 *
 *   return <>{ConfirmDialog}<FormPageShell ...>...</FormPageShell></>
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { useBlocker } from "react-router-dom"

interface UseUnsavedChangesOptions {
    /** Whether the form currently has unsaved changes */
    isDirty: boolean
    /** Message shown in the styled discard dialog */
    message?: string
}

export function useUnsavedChanges({
    isDirty,
    message = "You have unsaved changes that will be lost.",
}: UseUnsavedChangesOptions) {
    const submittedRef = useRef(false)

    /**
     * Call markSubmitted() right before navigating after a successful submit.
     * This disables the blocker so it doesn't fire on intentional navigation.
     */
    const markSubmitted = useCallback(() => { submittedRef.current = true }, [])

    const effectiveDirty = isDirty && !submittedRef.current

    // ── 1. Browser-level guard ──
    useEffect(() => {
        if (!effectiveDirty) return
        const handler = (e: BeforeUnloadEvent) => {
            e.preventDefault()
            e.returnValue = ""
        }
        window.addEventListener("beforeunload", handler)
        return () => window.removeEventListener("beforeunload", handler)
    }, [effectiveDirty])

    // ── 2. SPA-level guard ──
    const blocker = useBlocker(effectiveDirty)
    const blockerRef = useRef(blocker)
    blockerRef.current = blocker

    const [isSaving] = useState(false)

    const handleDiscard = useCallback(() => {
        blockerRef.current.proceed?.()
    }, [])

    const handleKeepEditing = useCallback(() => {
        blockerRef.current.reset?.()
    }, [])

    let ConfirmDialog: ReactNode = null

    if (blocker.state === "blocked") {
        ConfirmDialog = (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">
                    <h2 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                        Discard changes?
                    </h2>
                    <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
                        {message}
                    </p>
                    <div className="flex gap-3">
                        <button
                            onClick={handleKeepEditing}
                            disabled={isSaving}
                            className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400"
                        >
                            Keep Editing
                        </button>
                        <button
                            onClick={handleDiscard}
                            disabled={isSaving}
                            className="flex-1 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-600"
                        >
                            Discard
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return { ConfirmDialog, markSubmitted }
}
