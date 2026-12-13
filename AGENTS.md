# AGENTS.md — Pagar Frontend

## Project Overview

Pagar is a Next.js 16 frontend (React 19, TypeScript, Tailwind CSS v4) for a food/nutrition reporting platform. The UI language is Indonesian. Package manager is **pnpm**.

## Build / Dev / Lint Commands

| Command            | Description                                  |
| ------------------ | -------------------------------------------- |
| `pnpm dev`         | Start Next.js dev server                     |
| `pnpm build`       | Production build (type-checks included)      |
| `pnpm format`      | Auto-format with Biome (`--write`)           |
| `pnpm lint`        | Lint with Biome (no auto-fix)                |
| `pnpm lint:strict` | Lint with Biome, warnings fail (used in CI)  |

There is **no test runner configured** (no Vitest/Jest). If you add tests, use Vitest.

### Pre-commit Hook (Husky)

The `.husky/pre-commit` hook runs `pnpm format && pnpm lint:strict` on every commit. Always run `pnpm format` before committing to avoid hook failures.

## Tech Stack

- **Framework:** Next.js 16 (App Router, RSC by default)
- **React:** 19.2 — use React 19 APIs (use, useActionState, etc.)
- **Styling:** Tailwind CSS v4 (PostCSS plugin, `@import "tailwindcss"` in globals.css)
- **UI Library:** shadcn/ui (radix-nova style) — components live in `src/components/ui/`
- **Icons:** HugeIcons (`@hugeicons/core-free-icons` + `@hugeicons/react`)
- **Forms:** react-hook-form + @hookform/resolvers + Zod (imported from `zod/v3`)
- **Data Fetching:** TanStack Query v5
- **State Management:** Zustand v5
- **Validation:** Zod for forms, the session cookie and env vars only. API responses are **not** Zod-parsed (see Architecture Rule 1)
- **Linter/Formatter:** Biome 2.4 (replaces Prettier + ESLint for formatting/linting)
- **Font:** Poppins (via CSS `--font-sans`)

## Directory Structure

```
src/
  app/            # Next.js App Router pages and layouts
  components/     # Dumb/presentational components (props-only, no data fetching)
    ui/           # shadcn/ui primitives — DO NOT manually edit these files
  containers/     # Smart components (data fetching, orchestration, minimal styling)
  hooks/          # Custom hooks (TanStack Query wrappers, Zustand stores)
  lib/            # Utilities (cn(), query-keys, shared helpers)
    api/          # API client, error classes, client-side error handling
    formatters/   # Date, currency, string formatting helpers
    ui-mappers/   # Status/enum to UI representation mappers
  rpc/            # Server actions that call the backend (import them from "@/rpc")
  types/
    api.ts        # Backend response shapes (plain TS types, snake_case)
    mappers.ts    # Backend shape -> domain model (defensive reads)
    ui.ts         # Domain models used by hooks, containers and components
```

## Architecture Rules (CRITICAL)

### 1. RPC Boundary: Typed Responses + Defensive Mappers

API responses are typed, not validated. The boundary is the RPC function: it calls the backend, maps the response to a domain model, and returns only the domain model. Mapping problems are caught and reported by `createServerRpc`, so a bad payload never crashes a page and never leaks internals to users.

```typescript
// src/rpc/sppg-dashboard.ts
"use server";

import {
  type ApiDataResponse,
  type ApiSppgDashboard,
  mapSppgDashboardDtoToDomain,
  type TSppgDashboard,
} from "@/types";
import { createServerRpc } from "./server-rpc";

export const fetchSppgDashboard = createServerRpc(
  "fetchSppgDashboard",
  async ({ api }): Promise<TSppgDashboard> => {
    const response =
      await api.get<ApiDataResponse<ApiSppgDashboard>>("/sppg/dashboard");

    return mapSppgDashboardDtoToDomain(response.data);
  },
);
```

**Key Rules:**
1. **Backend shapes live in `src/types/api.ts`** as plain TS types (`ApiXxx`). They describe what the backend sends; they are not a runtime guarantee.
2. **Mappers read defensively** — write them in `src/types/mappers.ts` and use its local helpers (`toNumber`, `toDate`, `toList`, `firstAttachmentUrl`) plus `??` fallbacks, so missing or oddly typed fields degrade to sensible defaults instead of throwing.
3. **RPC functions return domain models** (`src/types/ui.ts`), never `ApiXxx` types.
4. **Every RPC is built with `createServerRpc(operationName, handler)`** in a `"use server"` module. The handler gets `{ api }` (paths are relative to `/pagar/v1`; pass `{ auth: false }` for public endpoints).
5. **Import RPCs from `@/rpc`**, never from their own modules — `src/rpc/index.ts` unwraps the result envelope (see Error Handling). Add new RPCs there.
6. **Mocks:** if an endpoint does not exist yet, return mock data from the handler with `delayedValue()` (`@/lib/utils`) and the same mapper, then swap in `api.get` later. Consumers stay unchanged.

### 2. Smart / Dumb Component Split

- **`src/components/`** — Presentational only. Receive all data via props. NEVER import `useQuery`, stores, or any data-fetching hook here.
- **`src/containers/`** — Data orchestration. Fetch data via custom hooks, handle loading/error/empty states, pass data down to components.

### 3. Unified RPC Layer

All backend calls live in `src/rpc/` and run on the server (the auth token is in an httpOnly cookie). Route handlers that stream files (e.g. the periodic-report export) use `getServerApiClient().download()` directly.

### 4. Data Flow

```
Backend API -> RPC (createServerRpc: fetch + map + error boundary) -> Domain Model -> TanStack Query hook -> Container -> Component
```

Everything after the RPC works with clean domain models.

## Code Style Guidelines

### Formatting (Biome)

- **Indent:** 2 spaces
- **Quotes:** Double quotes for strings
- **Semicolons:** Yes (Biome default)
- **Trailing commas:** Yes
- **Line width:** Biome default (80)
- **Import sorting:** Biome `organizeImports` is enabled — imports are auto-sorted on format

### TypeScript

- **Strict mode** is enabled (`"strict": true` in tsconfig)
- Use `type` keyword for type-only imports: `import type { Foo } from "..."`
- Prefer `interface` for component props, `type` for unions/intersections
- Path alias: `@/*` maps to `src/*` — always use `@/` imports, never relative `../`
- Exception: relative imports are acceptable for sibling files in the same directory (e.g., `"./nutritional-facts"`)

### Naming Conventions

- **Files:** kebab-case (`civil-report-card.tsx`, `use-dialog.tsx`)
- **Components:** PascalCase named exports (`export function CivilReportCard`)
- **Hooks:** camelCase with `use` prefix (`useDialogStore`)
- **Types/Interfaces:** PascalCase (`CivilReportCardProps`, `NutritionalFact`)
- **Backend response types:** PascalCase with `Api` prefix (`ApiDailyReport`, `ApiListResponse<T>`)
- **Domain models:** PascalCase with `T` prefix (`TSppgReport`)
- **Form schemas (Zod):** camelCase with `Schema` suffix (`loginSchema`)
- **Mappers:** camelCase `mapXDtoToDomain` pattern (`mapSppgReportDtoToDomain`)
- **Query keys:** Centralized in `src/lib/query-keys.ts`
- **Containers:** PascalCase with `Container` suffix (`CivilReportContainer`)

### Components

- Use `function` declarations (not arrow functions) for component exports
- Props are destructured in the function signature
- Define props interfaces next to the component, exported when used externally
- Use `cn()` from `@/lib/utils` for conditional class merging
- Tailwind classes must be sorted (Biome `useSortedClasses` rule is enabled)
- Use `"use client"` directive only when the component requires client-side interactivity (state, effects, event handlers)
- Default to server components (no directive needed)

#### Component Props Pattern (Pragmatic Default)

**Default: Accept domain objects as props** for domain-specific components:

```typescript
// src/components/reports/sppg-report-card.tsx
import { formatShortDate } from "@/lib/formatters/date";
import type { TSppgReport } from "@/types";

export interface SppgReportCardProps {
  report: TSppgReport; // Accept full domain object
}

export function SppgReportCard({ report }: SppgReportCardProps) {
  // Use shared helpers for transformations
  const postedAt = formatShortDate(report.postedAt);
  const author = report.author.sppgName;

  return (
    <Card>
      <h3>{report.title}</h3>
      <p>{author} • {postedAt}</p>
      <NutritionalFacts facts={report.nutritionalFacts} />
    </Card>
  );
}
```

**Rules:**
1. **Components accept domain objects** - this keeps call sites simple: `<SppgReportCard report={report} />`
2. **Use shared helpers for transformations** - never duplicate formatting logic (date, currency, status)
3. **Extract helpers when you see duplication** - if the same transformation appears in 2+ places, create a helper in `src/lib/formatters/` or `src/lib/ui-mappers/`
4. **Components can access nested properties** - `report.author.sppgName` is fine
5. **Keep components focused** - if a component needs extensive data reshaping, consider if it should be split

**Helper Organization:**
- `src/lib/formatters/` - Pure data transformations (dates, currency, strings)
- `src/lib/ui-mappers/` - Domain-to-UI mappings (status → badge variant, enum → label)

### shadcn/ui Components

- **PRIORITIZE SHADCN/UI:** Whenever building UI, you MUST prioritize using and composing `shadcn/ui` components over building custom elements from scratch. I have provided a `shadcn/ui` skill for this project—use it to search, add, and correctly implement components.
- Located in `src/components/ui/` — these are auto-generated by `shadcn`
- **DO NOT manually edit** files in `src/components/ui/`
- To add new shadcn components: `pnpm dlx shadcn@latest add <component-name>`
- Biome config excludes `**/components/ui` from linting

### Icons

Use HugeIcons, not Lucide:

```tsx
import { ThumbsUp } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

<HugeiconsIcon icon={ThumbsUp} size={16} />;
```

### Error Handling

Next.js hides thrown error messages from Server Actions in production, so RPCs return failures as data and `@/rpc` turns them back into errors on the caller's side.

- **Inside an RPC handler**, just throw (or let the API client throw). `createServerRpc` decides what users may see:
  - Backend 4xx (`ApiClientError`) → the backend message (for validation errors, the first field message).
  - `UserFacingError` (`@/lib/api`) → its message. Throw this for checks you do yourself, in Indonesian.
  - Anything else (5xx, network failure, non-JSON body, a mapper bug) → logged to the server console and Sentry, user sees the generic `API_REQUEST_FAILED_MESSAGE`.
- **Expired sessions** (`auth_expired`) redirect to `/auth/session-expired` — on the server inside `@/rpc`, on the client via the QueryClient caches in `src/components/providers/`.
- **Mutations:** a failed mutation shows `toast.error(getErrorMessage(error))` globally. Do NOT add your own error toast; to handle the error yourself, set `meta: { errorToast: false }` on the mutation.
- **Queries:** containers render their own loading/error/empty states. Permanent errors (4xx, expired session) are not retried.
- Use `getErrorMessage(error)` (`@/lib/api/client-error-handling`) whenever you show an error message yourself.
- Use `sonner` (`<Toaster />`) for toast notifications (already set up in Providers)

### State Management

- **Server state:** TanStack Query (queries + mutations)
- **Client state:** Zustand stores in `src/hooks/` (see `use-dialog.tsx` pattern)
- Avoid prop drilling — use Zustand for cross-cutting client concerns
- Clear the query cache when the signed-in user changes (`useLogin` and `useLogout` already do this)

## Biome Lint Notes

- Biome rule `noArrayIndexKey` is sometimes suppressed with inline comments when index is stable: `// biome-ignore lint/suspicious/noArrayIndexKey: stable index`
- `noUnknownAtRules` is off (for Tailwind directives)
- React and Next.js recommended rules are enabled

## Adding a New Feature (Checklist)

1. **Describe the backend response** in `src/types/api.ts` (`ApiXxx`, reuse `ApiDataResponse<T>` / `ApiListResponse<T>`)
2. **Add the domain model** to `src/types/ui.ts` if a suitable one does not exist
3. **Create a mapper** in `src/types/mappers.ts` (pure, defensive: `toNumber`, `toDate`, `toList`, fallbacks)
4. **Create the RPC** in `src/rpc/` with `createServerRpc("operationName", async ({ api }) => ...)`, returning the domain model; for paginated lists use `normalizePageParams` + `toPaginatedResult` from `@/lib/pagination/to-paginated-result`
5. **Export it from `src/rpc/index.ts`** through `withUnwrappedResult`
6. **Add a query key** to `src/lib/query-keys.ts`
7. **Create a TanStack Query hook** in `src/hooks/` that imports the RPC from `@/rpc` (for responsive list pages, use `useResponsiveList`)
8. **Build the container** in `src/containers/`: call the hook, handle loading/error/empty states, pass domain objects down
9. **Build the component** in `src/components/`: domain objects as props, shared helpers from `src/lib/formatters/` or `src/lib/ui-mappers/`
10. **Run verification**: `pnpm format && pnpm lint:strict && pnpm build`

### Example: Adding a Reports Feature

```typescript
// 1. src/types/api.ts
export interface ApiReport {
  id: string;
  title?: string | null;
  created_at?: string | null;
  attachments?: ApiAttachment[] | null;
}

// 3. src/types/mappers.ts
export function mapReportDtoToDomain(dto: ApiReport): TReport {
  return {
    id: dto.id,
    title: dto.title ?? "Tanpa judul",
    createdAt: toDate(dto.created_at),
    imageUrl: firstAttachmentUrl(dto.attachments),
  };
}

// 4. src/rpc/reports.ts ("use server")
export const fetchReports = createServerRpc(
  "fetchReports",
  async ({ api }): Promise<TReport[]> => {
    const response = await api.get<ApiListResponse<ApiReport>>("/reports");
    return (response.data ?? []).map(mapReportDtoToDomain);
  },
);

// 5. src/rpc/index.ts
export const fetchReports = withUnwrappedResult(fetchReportsRpc);

// 7. src/hooks/use-reports.ts
export function useReports() {
  return useQuery({
    queryKey: ["reports"], // add a factory to src/lib/query-keys.ts
    queryFn: () => fetchReports(),
  });
}

// 8. src/containers/report-container.tsx
export function ReportContainer() {
  const { data: reports, isError, isLoading } = useReports();
  if (isLoading) return <Skeleton />;
  if (isError) return <p>Gagal memuat laporan.</p>;
  return reports?.map((report) => <ReportCard key={report.id} report={report} />);
}
```

<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **pagar-fe** (995 symbols, 2614 relationships, 72 execution flows). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.

> If any GitNexus tool warns the index is stale, run `npx gitnexus analyze` in terminal first.

## Always Do

- **MUST run impact analysis before editing any symbol.** Before modifying a function, class, or method, run `gitnexus_impact({target: "symbolName", direction: "upstream"})` and report the blast radius (direct callers, affected processes, risk level) to the user.
- **MUST run `gitnexus_detect_changes()` before committing** to verify your changes only affect expected symbols and execution flows.
- **MUST warn the user** if impact analysis returns HIGH or CRITICAL risk before proceeding with edits.
- When exploring unfamiliar code, use `gitnexus_query({query: "concept"})` to find execution flows instead of grepping. It returns process-grouped results ranked by relevance.
- When you need full context on a specific symbol — callers, callees, which execution flows it participates in — use `gitnexus_context({name: "symbolName"})`.

## When Debugging

1. `gitnexus_query({query: "<error or symptom>"})` — find execution flows related to the issue
2. `gitnexus_context({name: "<suspect function>"})` — see all callers, callees, and process participation
3. `READ gitnexus://repo/pagar-fe/process/{processName}` — trace the full execution flow step by step
4. For regressions: `gitnexus_detect_changes({scope: "compare", base_ref: "main"})` — see what your branch changed

## When Refactoring

- **Renaming**: MUST use `gitnexus_rename({symbol_name: "old", new_name: "new", dry_run: true})` first. Review the preview — graph edits are safe, text_search edits need manual review. Then run with `dry_run: false`.
- **Extracting/Splitting**: MUST run `gitnexus_context({name: "target"})` to see all incoming/outgoing refs, then `gitnexus_impact({target: "target", direction: "upstream"})` to find all external callers before moving code.
- After any refactor: run `gitnexus_detect_changes({scope: "all"})` to verify only expected files changed.

## Never Do

- NEVER edit a function, class, or method without first running `gitnexus_impact` on it.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis.
- NEVER rename symbols with find-and-replace — use `gitnexus_rename` which understands the call graph.
- NEVER commit changes without running `gitnexus_detect_changes()` to check affected scope.

## Tools Quick Reference

| Tool | When to use | Command |
|------|-------------|---------|
| `query` | Find code by concept | `gitnexus_query({query: "auth validation"})` |
| `context` | 360-degree view of one symbol | `gitnexus_context({name: "validateUser"})` |
| `impact` | Blast radius before editing | `gitnexus_impact({target: "X", direction: "upstream"})` |
| `detect_changes` | Pre-commit scope check | `gitnexus_detect_changes({scope: "staged"})` |
| `rename` | Safe multi-file rename | `gitnexus_rename({symbol_name: "old", new_name: "new", dry_run: true})` |
| `cypher` | Custom graph queries | `gitnexus_cypher({query: "MATCH ..."})` |

## Impact Risk Levels

| Depth | Meaning | Action |
|-------|---------|--------|
| d=1 | WILL BREAK — direct callers/importers | MUST update these |
| d=2 | LIKELY AFFECTED — indirect deps | Should test |
| d=3 | MAY NEED TESTING — transitive | Test if critical path |

## Resources

| Resource | Use for |
|----------|---------|
| `gitnexus://repo/pagar-fe/context` | Codebase overview, check index freshness |
| `gitnexus://repo/pagar-fe/clusters` | All functional areas |
| `gitnexus://repo/pagar-fe/processes` | All execution flows |
| `gitnexus://repo/pagar-fe/process/{name}` | Step-by-step execution trace |

## Self-Check Before Finishing

Before completing any code modification task, verify:
1. `gitnexus_impact` was run for all modified symbols
2. No HIGH/CRITICAL risk warnings were ignored
3. `gitnexus_detect_changes()` confirms changes match expected scope
4. All d=1 (WILL BREAK) dependents were updated

## Keeping the Index Fresh

After committing code changes, the GitNexus index becomes stale. Re-run analyze to update it:

```bash
npx gitnexus analyze
```

If the index previously included embeddings, preserve them by adding `--embeddings`:

```bash
npx gitnexus analyze --embeddings
```

To check whether embeddings exist, inspect `.gitnexus/meta.json` — the `stats.embeddings` field shows the count (0 means no embeddings). **Running analyze without `--embeddings` will delete any previously generated embeddings.**

> Claude Code users: A PostToolUse hook handles this automatically after `git commit` and `git merge`.

## CLI

| Task | Read this skill file |
|------|---------------------|
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->
