# vite-supabase-starter

A production-grade starter template for building **mobile-first SaaS apps** with Vite, React, TypeScript, Supabase, and Capacitor.

Battle-tested in production at [CtrlYard](https://ctrlyard.com) — extracted and generalized as a reusable foundation.

## What This Is

Not a "hello world" scaffold. This is the architectural layer we use in a real SaaS product — covering error handling, pagination, async state, form patterns, edge function security, and database standards.

> **Philosophy:** Everything that could be a copy-paste is a centralized constant, hook, component, or utility. The goal is a codebase where no two files solve the same problem differently.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vite + React 18 + TypeScript |
| Mobile | Capacitor (iOS + Android) |
| Backend | Supabase (Postgres + Auth + Edge Functions + Storage) |
| Styling | Tailwind CSS |
| Forms | React Hook Form + Zod |
| Routing | React Router v6 |
| Toasts | Sonner |
| Icons | Lucide React (via barrel) |

---

## What's Included

### 🔒 29 Architecture Rules
[`RULES.md`](./RULES.md) — enforced, non-negotiable rules covering architecture, database, security, UI, and resilience. Read this first.

### 📦 Constants Barrel (`src/lib/constants/`)
Every magic string, status value, and configuration is a typed constant. Import everything from `@/lib/constants`:
- `T.xxx` — table names
- `ROUTES.xxx` — all app routes
- `Z.xxx` — z-index tokens
- `FIELD_LIMITS` — max field lengths
- `TIMING` — all timeouts and intervals
- `QUERY_LIMITS` — pagination page sizes

### 🗄️ Data Access Layer (`src/lib/api/`)
No component ever calls `supabase.from()` directly. All DB access goes through typed API modules. Includes working examples for `profiles` and `notifications`.

### 🪝 Core Hooks (`src/hooks/`)
| Hook | Purpose |
|------|---------|
| `usePaginatedQuery` | Infinite scroll with IntersectionObserver — plug in any fetcher |
| `useAsyncAction` | Eliminates try/catch/loading/error boilerplate from mutations |
| `useConfirm` | Promise-based styled confirmation dialog |
| `useUnsavedChanges` | Blocks navigation when form has unsaved changes |
| `useEditableField` | Inline field editing without a separate edit page |
| `useDataQuery` | Simple data fetching with loading/error state |

### 🎨 UI Components (`src/components/`)
- **`FormPageShell`** — standard create/edit page wrapper with fixed footer bar
- **`DetailPageShell`** — read-only detail page wrapper
- **`PageHeader`** — consistent header with back button + actions
- **`SetupWizard`** — multi-step wizard with stepper, intro card, summary card
- **`FormField`** + **`SubmitButton`** — form primitives, never use raw `<input>`
- **`EmptyState`** — consistent empty states
- **`SwipeToDelete`** — swipe gesture for list items
- **`SearchInput`**, **`TogglePills`** — filter UI primitives

### 🔐 Edge Function Utilities (`supabase/functions/_shared/`)
| Module | Purpose |
|--------|---------|
| `cors.ts` | Allowlist-based CORS (no wildcards), `errorResponse()`, `successResponse()` |
| `rate-limit.ts` | Per-user rate limiting via Supabase |
| `fetch-retry.ts` | Exponential backoff for outbound HTTP |
| `error-reporter.ts` | Structured error logging + secret sanitization |

### 🗃️ Database Standards (`supabase/migrations/`)
- Baseline migration with `is_member()` / `is_admin()` RLS helper functions
- `audit_log` table — every write is traceable
- `profiles` table linked to `auth.users`
- All the standards documented in the comments

### 🤖 Agent Skills (`.agents/skills/`)
Antigravity/Cursor agent skills pre-configured with your codebase conventions. Any AI coding assistant picks up the rules automatically.

---

## Quick Start

```bash
# 1. Clone and install
git clone https://github.com/YOUR_ORG/vite-supabase-starter.git my-app
cd my-app
npm install

# 2. Set up Supabase
cp .env.example .env.local
# Fill in your Supabase URL + anon key

# 3. Run migrations
npx supabase db push

# 4. Start dev server
npm run dev
```

---

## Project Structure

```
src/
├── lib/
│   ├── api/           # Data Access Layer — one file per table
│   ├── constants/     # Every constant, enum, and config
│   ├── AppError.ts    # Structured error class
│   ├── handleError.ts # toAppError() + getErrorMessage()
│   ├── supabase.ts    # Supabase client (singleton)
│   ├── auth.tsx       # Auth provider + useAuth()
│   ├── validation.ts  # Shared Zod schemas
│   └── dateUtils.ts   # Date formatting utilities
├── hooks/             # All reusable React hooks
├── components/
│   ├── layout/        # Page shells, navigation, modals
│   └── ui/            # Form primitives, lists, feedback
└── pages/
    └── ExampleCrud/   # Working CRUD example using all patterns

supabase/
├── functions/
│   └── _shared/       # Shared edge function utilities
└── migrations/
    └── 00000000_baseline.sql

.agents/
└── skills/            # AI agent codebase skills
```

---

## The Core Patterns (5-minute read)

### 1. Never write raw Supabase in components

```tsx
// ❌ Wrong
const { data } = await supabase.from('profiles').select('*')

// ✅ Right — use the DAL
import { fetchProfile } from '@/lib/api/profiles'
const profile = await fetchProfile(userId)
```

### 2. Never manage loading/error state manually

```tsx
// ❌ Wrong — 8+ lines of boilerplate per action
const [loading, setLoading] = useState(false)
const [error, setError] = useState<string | null>(null)
const handleSubmit = async () => {
  setLoading(true)
  try { await save() }
  catch (e) { setError(e.message) }
  finally { setLoading(false) }
}

// ✅ Right — 1 line
const { execute, isLoading, error } = useAsyncAction()
const handleSubmit = () => execute(async () => { await save() })
```

### 3. Never hardcode strings

```tsx
// ❌ Wrong
await supabase.from('user_profiles').select(...)
navigate('/admin/settings')

// ✅ Right
import { T, ROUTES } from '@/lib/constants'
await supabase.from(T.profiles).select(...)
navigate(ROUTES.settings)
```

### 4. Infinite scroll in 3 lines

```tsx
const { items, isLoading, sentinelRef } = usePaginatedQuery(
  useCallback((from, to) => fetchItems(hoaId, from, to), [hoaId])
)
// Attach sentinelRef to a div at the bottom of your list
```

---

## Customizing for Your App

1. **Add your domain tables** — follow the pattern in `supabase/migrations/00000000_baseline.sql`
2. **Add API modules** — copy `src/lib/api/profiles.ts` as a template
3. **Add constants** — add to `src/lib/constants/` and re-export from `index.ts`
4. **Add hooks** — follow patterns in `src/hooks/`
5. **Add routes** — add to `src/lib/constants/routes.ts` and `src/router.tsx`

---

## Credits

Extracted from [CtrlYard](https://ctrlyard.com) — HOA management platform.

## License

MIT
