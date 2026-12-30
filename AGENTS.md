# AGENTS.md — resto-pos-store-app

React 19 + TypeScript + Vite SPA: admin dashboard, POS terminal (`/pos`), Kitchen Display (`/kds`). Workspace overview: `../AGENTS.md`; deep docs: `../docs/`.

## Commands
- Install: `npm install` (Node per `.nvmrc`: v24.11)
- Dev: `npm run dev` (Vite, default :5173; backend CORS already allows it)
- Build + typecheck: `npm run build` (`tsc -b && vite build`; strict, `noUnusedLocals/Parameters`)
- Lint: `npm run lint`
- Tests: none configured

## Env
- `VITE_APP_API_URL` — API base (default `http://127.0.0.1:8000/api/v1`). `.env.example` is wrong (`BRIME_APP_TRAM_LINK`); ignore its key.

## Layout
- `src/App.tsx` — all routes + `ProtectedRoute requiredPermission` guards
- `src/features/<name>/{api,pages,components,slices}` — feature slices (users, menu, item, category, deals, orders, pos, kds, tables, reservations, coupons, promotions, recipes, inventory, shifts, reports, audit, loyalty, expenses, approvals, permissions, settings, stores, assets, customers, dashboard, auth)
- `src/components/common/` — shared UI primitives; `components/layouts/` — Auth/Session/Pos/Kds layouts
- `src/utils/api.ts` — axios instance, JWT proactive refresh, `getMediaURL`, `getApiErrorMessage`
- `src/hooks/usePermission.ts` — `useHasPermission`, `checkUserAnyPermission`
- `src/app/store.ts` — Redux: `ui`, `auth`, `cart`, `settings` only
- `design/` — outdated MVP ERD/OpenAPI; do not treat as contract

## Rules
- Server data → TanStack Query hooks in the feature's `*Api.ts` using `utils/api.ts` (never a fresh axios instance).
- New page → add route in `App.tsx` with the permission key matching the backend (`schemas/permission.py` in backend).
- Reuse `components/common/*`; Tailwind 4 classes with `dark:` variants; Formik + Yup for forms; `react-hot-toast` for feedback.
- Display images via `getMediaURL()`; show errors via `getApiErrorMessage()`.
- Frontend permission checks are UX only; the backend enforces.
- Don't edit `dist/`, `node_modules/`, lockfile by hand.

## Gotchas
- Tokens in `localStorage` (`accessToken`, `refreshToken`); `auth.user` (`any`-typed) is set from `GET /users/me` by `AppInitializer.tsx`; `permissions` is empty until that loads.
- KDS and live-tables WebSocket URLs come from `VITE_APP_API_URL` (via `getBaseURL()` in `utils/api.ts`) with `?token=<accessToken>`.
- Cart/promotion/deal math in `features/pos/slices/cartSlice.ts` is an instant estimate; authoritative totals come from `POST /orders/preview` and order creation on the server.
- Both `moment` and `dayjs` installed; prefer `dayjs`.
