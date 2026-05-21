# Flowea Boilerplate

A monorepo starter built with **pnpm workspaces** + **Turborepo**.

## Stack

| Path | Stack | Port (dev) |
| --- | --- | --- |
| `apps/api` | Node.js + Express + TypeScript + MongoDB (Mongoose) + Socket.IO + JWT | `4000` |
| `apps/superadmin` | Next.js 15 (App Router) + TS + Tailwind + PWA + react-query | `3000` |
| `packages/shareui` | Shared shadcn/ui-based component kit (Radix + Tailwind) | — |

The API ships with:
- `/api/health` health check
- `/api/auth/login` + `/api/auth/register` JWT auth
- `/realtime` JWT-authenticated Socket.IO endpoint

The Next.js app ships with:
- Login page (uses `LoginPage` from `@flowea/shareui`)
- Auth gate that redirects unauthenticated users to `/login`
- Sidebar app shell with theme toggle and sign-out
- Placeholder dashboard

## Getting started

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # set MONGODB_URI and JWT_SECRET
pnpm --filter @flowea/api seed           # creates admin@example.com / admin@123
pnpm dev                                  # runs api + superadmin in parallel
```

Run a single app:

```bash
pnpm --filter @flowea/api dev
pnpm --filter @flowea/superadmin dev
```

Typecheck / lint / build:

```bash
pnpm typecheck
pnpm lint
pnpm build
```

## Theming

The colour system is shared from `packages/shareui` and follows the
**60 / 30 / 10** distribution rule:

| Role | % | Default | Hex |
| --- | --- | --- | --- |
| Background (cream) | 60 | `--brand-cream` | `#D2D2C8` |
| Foreground / sidebar (charcoal) | 30 | `--brand-charcoal` | `#212A31` |
| Secondary (olive) | — | `--brand-olive` | `#69532C` |
| Primary / accent (rust) | 10 | `--brand-rust` | `#7C3E2E` |

### To re-skin the whole app

Open **`packages/shareui/src/theme.css`** and edit the four HSL triples at
the top of `:root` (`--brand-cream`, `--brand-charcoal`, `--brand-olive`,
`--brand-rust`). Every other variable (`--background`, `--primary`,
`--sidebar-*`, `--chart-*`, etc.) derives from them, so changing one number
repaints the whole UI — light and dark mode together.

Convert hex → HSL with any picker (e.g. `https://hslpicker.com`) and paste
the triple **without the `hsl()` wrapper** — Tailwind composes the wrapper
itself via `hsl(var(--…))`.

### How it's wired

- `packages/shareui/src/theme.css` — CSS variables (light + dark) +
  Tailwind base/components/utilities directives.
- `packages/shareui/src/tailwind-preset.ts` — maps the variables to Tailwind
  colour tokens, plus shared keyframes/animations.
- Apps import both:
  - `src/app/globals.css` → `@import "@flowea/shareui/theme.css";`
  - `tailwind.config.ts` → `presets: [shareuiPreset]`
