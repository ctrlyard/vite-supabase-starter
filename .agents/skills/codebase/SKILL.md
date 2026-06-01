# Codebase Skill — vite-supabase-starter

> Load this skill at the start of every session working on this codebase.

## Stack
- Vite + React 18 + TypeScript
- Supabase (Postgres + Auth + Edge Functions + Storage)
- Tailwind CSS
- React Router v6
- Sonner (toasts)

## Critical Rules (always enforced)

1. **No direct Supabase in pages/components** — use `src/lib/api/` modules or hooks
2. **No hardcoded strings** — use `T.xxx`, `ROUTES.xxx`, `Z.xxx`, `FIELD_LIMITS.xxx`, `TIMING.*`
3. **No manual loading/error state** — use `useAsyncAction()` for mutations
4. **No manual IntersectionObserver** — use `usePaginatedQuery()` for lists
5. **Icons from `@/lib/icons` only** — never import from lucide-react directly
6. **Errors use `getErrorMessage(err)`** — never raw `catch (e: any)`
7. **Every table has RLS** using `is_member()` / `is_admin()` helpers
8. **Status columns use CHECK constraints** — never free-form strings
9. **No wildcard CORS** — use `getCorsHeaders(req)` from `_shared/cors.ts`
10. **500 errors return only "Internal server error"** — log real error server-side
11. **No hardcoded colors** — use semantic CSS classes
12. **No hardcoded z-index** — use `Z.xxx` tokens
13. **No separate Edit pages** — inline editing via `isEditing` state toggle
14. **Forms use `FormPageShell` + `FormField` + `SubmitButton`** — never raw inputs

## Import Aliases

```ts
import { T, ROUTES, Z, FIELD_LIMITS, DEBOUNCE_INPUT_MS } from "@/lib/constants"
import { supabase } from "@/lib/supabase"
import { getErrorMessage, toAppError } from "@/lib/handleError"
import { useAsyncAction } from "@/hooks/useAsyncAction"
import { usePaginatedQuery } from "@/hooks/usePaginatedQuery"
import { useConfirm } from "@/hooks/useConfirm"
```

## DAL Pattern

Every table gets a file in `src/lib/api/`. API modules:
- Always `import { supabase } from "@/lib/supabase"`
- Always use `T.tableName` for table references
- Always wrap errors with `throw toAppError(error)`
- Always type the return value (no implicit `any`)

## Hook Patterns

### Mutation (useAsyncAction)
```tsx
const { execute, isLoading, error } = useAsyncAction()
const handleSubmit = () => execute(async () => {
    await createItem(orgId, formData)
    navigate(ROUTES.items)
})
```

### List (usePaginatedQuery)
```tsx
const { items, isLoading, sentinelRef, refresh } = usePaginatedQuery(
    useCallback((from, to) => fetchItems(orgId, from, to), [orgId])
)
// Attach: <div ref={sentinelRef} />
```

### Single fetch (useDataQuery)
```tsx
const { data: item, isLoading } = useDataQuery(
    () => fetchItem(id),
    [id]
)
```

## Database Standards

Every migration must:
- Use `gen_random_uuid()` for PKs
- Include `id`, `created_at`, `updated_at`
- Include `org_id` (FK, NOT NULL, CASCADE)
- Enable RLS
- Add `set_updated_at()` trigger
- Use CHECK constraints for status columns
- Add `idx_{table}_org_id` index minimum

## Edge Function Standards

Every edge function must:
- Handle OPTIONS preflight: `if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })`
- Use `getCorsHeaders(req)` — never hardcode CORS
- Return `errorResponse()` and `successResponse()` — never raw `new Response()`
- Verify auth via `supabase.auth.getUser()` before any data access
- Return only "Internal server error" for 500s — log real error via `console.error`
