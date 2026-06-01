# Architecture Rules — 29 Non-Negotiables

These rules are enforced in every file, every PR, every AI agent session.
If a rule is violated, fix it — don't ship around it.

---

## Architecture (Rules 1–8)

**Rule 1: No direct Supabase in pages or components.**
All DB access goes through the DAL (`src/lib/api/`). Components import from hooks or API modules — never from `supabase` directly.

**Rule 2: No hardcoded strings.**
Use constants for everything:
- Table names → `T.xxx` from `@/lib/constants`
- Routes → `ROUTES.xxx`
- RPC names → `RPC.xxx`
- Edge function names → `EF.xxx`
- Z-index → `Z.xxx`
- Field limits → `FIELD_LIMITS.xxx`

**Rule 3: No relative imports 3+ levels deep.**
Use the `@/` path alias. `../../lib/api/profiles` → `@/lib/api/profiles`.

**Rule 4: No manual loading/error state.**
Use `useAsyncAction()` for mutations. It handles try/catch, loading flag, error message, toast, and telemetry automatically.

**Rule 5: No manual IntersectionObserver.**
Use `usePaginatedQuery()` for all infinite scroll lists. It manages the observer, page state, and fetcher lifecycle.

**Rule 6: No duplicate provider data.**
Global state lives in providers: `useAuth()` for the user, `useHOA()` for the current organization. Don't re-fetch what a provider already holds.

**Rule 7: Icons from `@/lib/icons` only.**
Never import directly from `lucide-react`. The barrel file controls which icons are in the bundle.

**Rule 8: Errors use `getErrorMessage()` — never raw catch.**
```ts
// ❌
catch (e: any) { setError(e.message) }

// ✅
catch (err) { setError(getErrorMessage(err)) }
```

---

## Database (Rules 9–14)

**Rule 9: Every table has RLS enabled.**
Policies must use `is_member()` or `is_admin()` helper functions — never inline `auth.uid()` comparisons that can be copy-pasted wrong.

**Rule 10: Every table has `org_id`.**
Foreign key, NOT NULL, CASCADE delete. No orphaned rows.

**Rule 11: Every table has `id`, `created_at`, `updated_at`.**
`id` is UUID with `gen_random_uuid()` default. `updated_at` is maintained by a trigger.

**Rule 12: Status columns use CHECK constraints.**
Never store arbitrary strings. `status TEXT CHECK (status IN ('active', 'inactive'))`.

**Rule 13: Migrations are append-only timestamped files.**
Never edit an existing migration. Never edit `database.ts` manually — it's auto-generated.

**Rule 14: Functions use SECURITY DEFINER + search_path + auth check.**
```sql
CREATE FUNCTION my_func() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  -- ...
END;
$$;
```

---

## Security (Rules 15–18)

**Rule 15: Never trust client-sent IDs.**
Re-derive the user's organization membership server-side from `auth.uid()`. Never accept `org_id` from the request body.

**Rule 16: No wildcard CORS.**
Use `getCorsHeaders(req)` from `supabase/functions/_shared/cors.ts`. It checks against an allowlist and falls back to the primary domain.

**Rule 17: 500 errors return only "Internal server error".**
Log the real error server-side. Never surface stack traces, SQL errors, or internal details to the client.

**Rule 18: No PII to AI providers.**
Never send emails, phone numbers, full names, or raw DB rows to LLM APIs. Truncate at 4000 chars. Strip identifying fields first.

---

## UI / Design (Rules 19–23)

**Rule 19: No hardcoded colors.**
Use semantic CSS classes: `badge-*`, `btn-*`, `text-status-*`. Define new semantic classes in `index.css` — never `text-red-500` inline.

**Rule 20: No inline `backdropFilter`.**
Use `glass-*` CSS utility classes from `index.css`.

**Rule 21: Forms use `FormField` + `SubmitButton` + `FormPageShell`.**
Never use raw `<input>` or `<button type="submit">` directly in form pages.

**Rule 22: No hardcoded z-index.**
Use Z tokens from `@/lib/constants`:
```tsx
// ❌
className="z-50"

// ✅
className={Z.overlay}
```

**Rule 23: No separate Edit pages.**
Inline editing via `isEditing` state toggle on the detail page. One route, two modes.

---

## Resilience (Rules 24–29)

**Rule 24: Providers use Realtime + polling fallback.**
Supabase Realtime subscriptions drop silently on network changes. Always set a polling interval as fallback.

**Rule 25: Async setState checks `mountedRef.current`.**
```ts
const mountedRef = useRef(true)
useEffect(() => { return () => { mountedRef.current = false } }, [])
// Before every setState in async code:
if (!mountedRef.current) return
```

**Rule 26: Feature gating via `useFeatures()` + `FEATURE_CATALOG`.**
Never check the subscription tier directly in components. Use the hook.

**Rule 27: Automation-first.**
Every feature must reduce manual work. No manual-only workflows — every action should have a trigger → automation → notification path where possible.

**Rule 28: SSOT wins.**
`RULES.md` overrides all other docs. If code contradicts this file, verify the code and update this file. Code is the ultimate truth; this is the human-readable map.

**Rule 29: No quick fixes.**
Production-grade only. No band-aids, no `// TODO: fix later`, no `as any` to silence TypeScript.

---

## Update Cascade

When any rule changes:
1. Update this file
2. Update the AI agent skill in `.agents/skills/`
3. Update your VS Code / Cursor User Rules if you have them configured
