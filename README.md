# 🍽️ PaGar (Pantau Gizi & Anggaran) Frontend

PaGar is a modern web application built with **Next.js 16** and **React 19** serving as a food and nutrition reporting platform. The application promotes transparency in public nutrition programs and budget realization in Indonesia. 

All backend calls go through server-side RPCs that map API responses into frontend domain models. Mapping is defensive (missing fields fall back to sensible defaults), and every RPC shares one error boundary: backend validation messages reach the user, while unexpected failures are reported to Sentry and shown as a generic message.

## 🚀 Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI Library:** React 19, shadcn/ui, Tailwind CSS v4
- **State Management:** TanStack Query v5 (Server State), Zustand (Client State)
- **Forms & Validation:** React Hook Form, Zod (forms only)
- **Tooling:** Biome (Linting & Formatting), pnpm

## 📦 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- [pnpm](https://pnpm.io/installation) (v8 or higher)

### Installation

1. Clone the repository and install dependencies:

```bash
pnpm install
```

2. Create your local env file and set the backend base URL:

```bash
cp .env.example .env.local
```

Set `PAGAR_API_BASE_URL` in `.env.local` to your backend origin.

3. Start the app:

```bash
cp .env.example .env.local
```

4. Open `http://localhost:3000`.

## Current Route Behavior

The app does not serve a content page at `/` for now.

- `/` redirects to `/laporan-masyarakat` for unauthenticated users.
- `/` redirects to the authenticated landing page for signed-in users.
- `/dashboard` redirects to the correct dashboard landing page or `/auth/masuk`.

This interception is handled by [`src/proxy.ts`](./src/proxy.ts).

## Route Overview

Public surfaces:

- `/laporan-masyarakat`
- `/laporan-sppg`
- `/laporan-sppg/[id]`
- `/auth/masuk`
- `/auth/daftar`
- `/auth/daftar/publik`
- `/auth/daftar/sekolah`
- `/auth/daftar/sppg`
- `/auth/lupa-kata-sandi`

Protected public-role surfaces:

- `/profil`
- `/tambah-laporan`

SPPG dashboard:

- `/dashboard/sppg`
- `/dashboard/sppg/manajemen-laporan`
- `/dashboard/sppg/laporan-periodik`
- `/dashboard/sppg/profil`

Admin dashboard:

- `/dashboard/admin`
- `/dashboard/admin/kelola-akun`
- `/dashboard/admin/profil`

## Authentication

Authentication currently uses:

- server actions in [`src/lib/auth/actions.ts`](./src/lib/auth/actions.ts)
- a server-owned session cookie
- route gating in [`src/proxy.ts`](./src/proxy.ts)
- navigation policy in [`src/lib/auth/navigation.ts`](./src/lib/auth/navigation.ts)

The session cookie is parsed and serialized in [`src/lib/auth/cookie.ts`](./src/lib/auth/cookie.ts).

3. Start the development server:

```bash
pnpm dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser. The app serves a public landing page at the root route.

## 🔐 Authentication & Seed Accounts

Authentication interfaces with the real backend API, using server actions and server-owned session cookies (`src/lib/auth/` and `src/rpc/auth.ts`). Role-based route protection and navigation handling is governed by `src/proxy.ts`. 

## 🏗️ Architecture & Data Flow

Backend responses never reach the UI directly. Each RPC maps them into frontend domain models:

```text
Backend API -> RPC (fetch + defensive mapping + error boundary) -> TanStack Query -> Container -> Presentational Component
```

- **RPC Layer (`src/rpc/`):** Server actions built with `createServerRpc`, using the API client from `server-api-client.ts`. Import them from `@/rpc`, which unwraps their result envelope so callers get data or a `ServerRpcCallError`.
- **Smart/Dumb Components:** 
  - `src/components/`: Pure, presentational UI components.
  - `src/containers/`: Smart components that handle orchestration, state, and data fetching.
- **Types (`src/types/`):** Backend response shapes (`api.ts`, plain TS types), domain models (`ui.ts`) and the mappers between them (`mappers.ts`).


## 🗂️ Project Structure

```text
src/
├── app/          # Next.js App Router pages, layouts, and API routes
├── components/   # Dumb/presentational UI components (including shadcn/ui)
├── containers/   # Smart orchestration components handling data/logic
├── hooks/        # Custom React hooks (TanStack Query, Zustand, etc.)
├── lib/          # Utilities, formatters, auth logic, and query keys
├── rpc/          # RPC layer for network calls, API client wrappers
└── types/        # API response types, domain models, and mappers
```

## 🗺️ Route Overview

- **Public:** 
  - `/` (Landing Page)
  - `/laporan-masyarakat`, `/laporan-sppg`, `/laporan-sppg/[id]`
  - `/auth/masuk`, `/auth/daftar`, `/auth/lupa-kata-sandi`
- **Protected (Public Role):** 
  - `/profil`
  - `/tambah-laporan`
- **SPPG Dashboard:** 
  - `/dashboard/sppg` (Main)
  - `/dashboard/sppg/manajemen-laporan`
  - `/dashboard/sppg/laporan-periodik`
  - `/dashboard/sppg/laporan-publik`
  - `/dashboard/sppg/profil`
- **Admin Dashboard:** 
  - `/dashboard/admin` (Main)
  - `/dashboard/admin/kelola-akun`
  - `/dashboard/admin/keluhan`
  - `/dashboard/admin/profil`

## 🛠️ Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Starts the Next.js development server with Turbopack |
| `pnpm build` | Builds the app for production (includes type-checking) |
| `pnpm start` | Runs the built production application |
| `pnpm format` | Auto-formats code using Biome (`--write`) |
| `pnpm lint` | Lints code using Biome |
| `pnpm lint:strict` | Lints code using Biome and strictly errors on warnings |

> **Note:** A Husky pre-commit hook runs `pnpm format && pnpm lint` automatically before every commit to ensure code quality.
