/**
 * useConfirm — styled confirmation dialogs that replace browser `confirm()`.
 *
 * Usage:
 *   const { confirm, ConfirmDialog } = useConfirm()
 *
 *   // In your handler:
 *   const ok = await confirm({ title: "Delete item?", message: "This cannot be undone." })
 *   if (!ok) return
 *   await deleteItem()
 *
 *   // In your JSX:
 *   return <div>...{ConfirmDialog}</div>
 */

import { useCallback, useRef, useState, type ReactNode } from "react"

interface ConfirmOptions {
    title: string
    message: string
    /** If true, confirm button is styled as destructive (red) */
    destructive?: boolean
    /** Override the confirm button label (default: "Confirm" / "Delete") */
    confirmLabel?: string
    /** Override the cancel button label (default: "Cancel") */
    cancelLabel?: string
}

interface ConfirmState extends ConfirmOptions {
    open: boolean
}

export function useConfirm() {
    const [state, setState] = useState<ConfirmState>({
        open: false,
        title: "",
        message: "",
    })

    const resolveRef = useRef<((value: boolean) => void) | null>(null)

    const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
        return new Promise((resolve) => {
            resolveRef.current = resolve
            setState({ ...opts, open: true })
        })
    }, [])

    const handleClose = useCallback((confirmed: boolean) => {
        setState((prev) => ({ ...prev, open: false }))
        resolveRef.current?.(confirmed)
        resolveRef.current = null
    }, [])

    const ConfirmDialog: ReactNode = state.open ? (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => handleClose(false)}
        >
            <div
                className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                    {state.title}
                </h2>
                <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
                    {state.message}
                </p>
                <div className="flex gap-3">
                    <button
                        onClick={() => handleClose(false)}
                        className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
                    >
                        {state.cancelLabel ?? "Cancel"}
                    </button>
                    <button
                        onClick={() => handleClose(true)}
                        className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-colors ${
                            state.destructive
                                ? "bg-red-500 hover:bg-red-600"
                                : "bg-blue-500 hover:bg-blue-600"
                        }`}
                    >
                        {state.confirmLabel ?? (state.destructive ? "Delete" : "Confirm")}
                    </button>
                </div>
            </div>
        </div>
    ) : null

    return { confirm, ConfirmDialog }
}
