# PaGar: Pantau Gizi & Anggaran

> Transparansi gizi dan anggaran program Makan Bergizi Gratis (MBG), terbuka untuk semua.

PaGar is a transparency platform for Indonesia's free school meal program (Makan Bergizi Gratis, MBG). The kitchens that cook the meals (SPPG, Satuan Pelayanan Pemenuhan Gizi) publish a report for every school day: the menu, its nutrition facts, the number of portions, what the ingredients cost and photos. Schools and residents can read those reports, compare them with what actually arrived, and file a review or complaint, which an administrator follows up.

The goal: anyone can check what was served and what it cost, and problems get reported and tracked instead of getting lost in a group chat.

**Live:** https://pagar-gizi.netlify.app

![SPPG reports feed, readable without an account](docs/screenshots/laporan-sppg.webp)

## Contents

- [What you can see on the live site](#what-you-can-see-on-the-live-site)
- [Screenshots](#screenshots)
- [Features by role](#features-by-role)
- [Run it locally](#run-it-locally)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Known limitations](#known-limitations)
- [Credits](#credits)

## What you can see on the live site

Without an account you can browse the landing page, the **SPPG reports** (`/laporan-sppg`, with a detail page per report) and the **community reports** (`/laporan-masyarakat`). These are the transparency pages, and they are public by design.

Logging in as a kitchen, school, resident or admin is not open to the public on the live site, and no credentials for it are published. To try every role, run the project locally with its demo data: one command, described below.

## Screenshots

Taken from the local demo stack (`pnpm demo`) with the seeded Kota Malang data.

| | |
| --- | --- |
| **Landing page**<br>![Landing page](docs/screenshots/landing.webp) | **Report detail** (public): nutrition per portion and the kitchen<br>![SPPG report detail](docs/screenshots/laporan-sppg-detail.webp) |
| **Community reports** (resident view)<br>![Community reports](docs/screenshots/laporan-masyarakat.webp) | **New report** (school view)<br>![Report form](docs/screenshots/tambah-laporan.webp) |
| **SPPG dashboard**: today's status, calories, remaining budget<br>![SPPG dashboard](docs/screenshots/sppg-dashboard.webp) | **SPPG daily report form**<br>![Daily report form](docs/screenshots/sppg-input-laporan.webp) |
| **Admin dashboard**: totals and latest complaints<br>![Admin dashboard](docs/screenshots/admin-dashboard.webp) | **Account approval** for new schools and kitchens<br>![Account approval](docs/screenshots/admin-validasi-akun.webp) |

## Features by role

**Everyone (no login)**
- Feed of SPPG daily reports with search, and a detail page per report: photo, calories, protein, carbohydrates and fat per portion with their share of the daily requirement (AKG), and the kitchen's details.
- Feed of community reports with ratings and photos.
- Registration as a resident, a school or an SPPG kitchen, and password reset by email.

**Resident (Warga) and school (Sekolah)**
- File a report about a meal: star rating, the kitchen it concerns, a title, a description and a photo (JPG, PNG or WEBP).
- Profile page.

**SPPG (kitchen)**
- Dashboard: whether today's report has been sent, average calories this week, remaining monthly budget, the latest reports and the community reports about this kitchen.
- Daily report form: menu, meal time, portions, nutrition facts, budget lines, a photo of the meal and a photo of the receipts. The draft is kept in the browser until it is sent, and photos are compressed before upload.
- Report history, and a monthly recap (periodic report) that can be downloaded as a PDF.
- All community reports about the kitchen, and a profile page.

**Admin**
- Dashboard with totals (reports, kitchens, schools, residents) and the latest complaints.
- Complaint handling: move a report from *Menunggu* to *Investigasi* to *Selesai*.
- Account management: all accounts by role, and approval or rejection of new school and SPPG registrations, which cannot log in until approved.

## Run it locally

### One command: `pnpm demo`

Requirements: **Docker** (Docker Desktop or Docker Engine with Compose v2, running), **Git**, **Node.js 20+** and **pnpm**. Linux and macOS are supported; on Windows, run it inside WSL 2.

```bash
git clone https://github.com/JavaneseIvankov/pagar-fe.git
cd pagar-fe
pnpm demo
```

The script ([`scripts/demo.mjs`](scripts/demo.mjs)):

1. clones the backend ([JavaneseIvankov/pagar2026](https://github.com/JavaneseIvankov/pagar2026)) into the git-ignored `.demo/pagar-be`, at a pinned commit;
2. starts MySQL and the API with Docker Compose, which applies the migrations and seeds the demo data on the first run, and waits until both are healthy;
3. installs the frontend dependencies if needed and starts the Next.js dev server with `PAGAR_API_BASE_URL` pointing at the local API;
4. prints the URL and the demo accounts.

Then open **http://localhost:3000**. The first run takes a few minutes (dependency install, image build and seed); later runs are much faster.

| Command | What it does |
| --- | --- |
| `pnpm demo` | Start everything (seeds only when the database is new) |
| Ctrl+C | Stop the frontend and the backend containers; the data is kept |
| `pnpm demo:down` | Remove the backend containers; the data is kept |
| `pnpm demo:reset` | Remove the backend containers and the demo data; the next `pnpm demo` seeds again |

Ports: frontend 3000, API 8080, MySQL 3307 (the backend ports are bound to 127.0.0.1). If one is busy, the script says so and how to change it with `PORT`, `PAGAR_API_PORT` or `PAGAR_DB_PORT`, e.g. `PAGAR_API_PORT=18080 pnpm demo`. `PAGAR_BE_REF=main pnpm demo` tries the latest backend instead of the pinned commit, and `PAGAR_BE_DIR=../pagar2026 pnpm demo` uses a backend checkout of your own.

The local backend needs no secrets: uploaded photos are stored on local disk instead of Cloudinary, and emails (password reset links included) are written to the API log: `docker compose -p pagar-demo logs -f api`.

### Local demo accounts

> **Local only.** These accounts exist only in the database that the local stack seeds. They do not work on the live site.

Every account uses the password **`password123`**.

| Username | Role | Status | After login |
| --- | --- | --- | --- |
| `admin_malang` | Admin | Approved | `/dashboard/admin` |
| `sppg_malang` | SPPG (Klojen Cempaka Sari) | Approved | `/dashboard/sppg` |
| `sppg_lowokwaru`, `sppg_sukun` | SPPG (two more kitchens) | Approved | `/dashboard/sppg` |
| `sdn_kauman1` | School (SD Negeri Kenanga Kauman) | Approved | `/laporan-masyarakat` |
| `warga_malang` | Resident | Approved | `/laporan-masyarakat` |
| `sdn_polowijen`, `smp_mutiara_arjosari` | School | Pending | cannot log in until an admin approves |
| `sppg_blimbing` | SPPG | Pending | cannot log in until an admin approves |
| `sd_bintang_kdk` | School | Rejected | cannot log in |

To try the approval flow, log in as `admin_malang`, approve `sdn_polowijen` under *Kelola Akun > Validasi Akun*, then log in as `sdn_polowijen`.

The demo data covers Kota Malang: 3 kitchens serving 10 schools, a report for every school day from 1 October to 11 December 2026, and 40 community reports. All institutions and people are fictional. The full account list is in the backend's [`accounts.js`](https://github.com/JavaneseIvankov/pagar2026/blob/main/src/seeders/data/accounts.js).

### Manual setup (against any backend)

The frontend reaches the backend through a single server-side variable, `PAGAR_API_BASE_URL`: the API origin, without `/pagar/v1`. To run against a backend you already have:

```bash
pnpm install
echo "PAGAR_API_BASE_URL=http://127.0.0.1:8080" > .env.local
pnpm dev
```

To run the backend on its own, see its [README](https://github.com/JavaneseIvankov/pagar2026#run-it-locally) (`docker compose up -d --wait` in the backend repository).

| Script | Description |
| --- | --- |
| `pnpm dev` | Next.js dev server (Turbopack) |
| `pnpm build` / `pnpm start` | Production build (type-checks included) and server |
| `pnpm format` | Format with Biome |
| `pnpm lint` / `pnpm lint:strict` | Lint with Biome; `lint:strict` fails on warnings and runs in the pre-commit hook |

## Architecture

```mermaid
flowchart LR
  Browser -->|"pages and server actions"| Next["Next.js 16 on Netlify<br/>(App Router + RPC layer)"]
  Next -->|"REST /pagar/v1 + JWT"| API["Express 5 API<br/>(Netlify Function)"]
  API --> DB[("TiDB Cloud<br/>MySQL-compatible")]
  API --> Cloudinary["Cloudinary<br/>(photos)"]
  API --> Resend["Resend<br/>(email)"]
  Browser -->|"images"| Cloudinary
```

**Frontend.** Next.js 16 with the App Router and React 19. Pages are React Server Components by default; only interactive parts are client components.

- **RPC boundary.** The browser never calls the backend directly. Every backend call is a server action in [`src/rpc/`](src/rpc), built with `createServerRpc`. It reads the auth token from an httpOnly cookie, calls the API and maps the response into a frontend domain model with defensive mappers ([`src/types/mappers.ts`](src/types/mappers.ts)), so a missing or oddly typed field degrades to a sensible default instead of crashing a page. Failures come back as data: backend validation messages reach the user, anything unexpected is reported to Sentry and shown as a generic message.
- **Data flow.** `Backend API -> RPC (fetch + map + error boundary) -> domain model -> TanStack Query hook -> container -> presentational component`. Containers ([`src/containers/`](src/containers)) fetch data and handle loading, error and empty states; components ([`src/components/`](src/components)) only receive props.
- **Auth.** Login is a server action that keeps the session in an httpOnly cookie. [`src/proxy.ts`](src/proxy.ts) gates routes by role, and an expired session leads to a dedicated page.

**Backend.** Express 5, Sequelize and MySQL, with role-based JWT auth and photo uploads to Cloudinary. It runs on Netlify as a single serverless function backed by TiDB Cloud. Details are in the [backend README](https://github.com/JavaneseIvankov/pagar2026).

## Tech stack

| Area | Frontend | Backend |
| --- | --- | --- |
| Language and runtime | TypeScript (strict), Node.js 22 | JavaScript, Node.js 22 |
| Framework | Next.js 16 (App Router, Server Components, server actions), React 19 | Express 5 |
| UI | Tailwind CSS v4, shadcn/ui, HugeIcons, Motion | |
| Data | TanStack Query v5, Zustand | Sequelize 6, mysql2 |
| Forms and validation | React Hook Form, Zod | express-validator |
| Services | Sentry | TiDB Cloud (MySQL), Cloudinary, Resend |
| Hosting | Netlify | Netlify Functions |
| Tooling | pnpm, Biome, Husky | Docker Compose for local runs |

## Project structure

```text
src/
  app/          # App Router pages and layouts: (public) pages, auth/*, dashboard/{admin,sppg}
  components/   # Presentational components (props only); ui/ holds the shadcn/ui primitives
  containers/   # Data orchestration: hooks plus loading, error and empty states
  hooks/        # TanStack Query hooks and Zustand stores
  lib/          # API client and errors, auth, formatters, query keys, pagination
  rpc/          # Server actions that call the backend (import them from "@/rpc")
  types/        # api.ts (backend shapes), ui.ts (domain models), mappers.ts
scripts/demo.mjs    # pnpm demo: the local full-stack demo
docs/screenshots/   # README images
```

Contributor conventions (architecture rules, naming, code style) are in [AGENTS.md](AGENTS.md).

## Known limitations

- The demo data ends on **11 December 2026**. The SPPG dashboard's *Status Hari Ini* only shows a report as sent when one exists for today, so in the local demo it reads *Belum Terkirim* until you submit one. The weekly and monthly figures also follow the current date.
- Not every seeded community report has a photo; those show a placeholder.
- There are no automated tests yet. Changes are checked with the TypeScript build, Biome and manual runs.

## Credits

- **Frontend:** Priyambodo Arundaya Satmika ([@JavaneseIvankov](https://github.com/JavaneseIvankov)).
- **Backend:** originally written by Jasmine Aqilah Rahmadia ([jasmineeer/pagar2026](https://github.com/jasmineeer/pagar2026)). The [fork](https://github.com/JavaneseIvankov/pagar2026) adds the Netlify deployment, the demo dataset and the local Docker stack.
- **Photos:** the food photos in the demo data are from Unsplash, under the [Unsplash License](https://unsplash.com/license). Authors and sources are listed in the backend's [SEED_IMAGES.md](https://github.com/JavaneseIvankov/pagar2026/blob/main/SEED_IMAGES.md).
