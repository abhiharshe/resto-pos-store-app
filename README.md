# Resto-POS Store App

Web app for running a restaurant on the Resto-POS platform. It needs the
[backend API](../resto-pos-backend).

## What's in it

| Area | Path | Used for |
|---|---|---|
| Admin | `/dashboard` and other pages | Stores, menu, orders, users, coupons, promotions, deals, tables, reservations, recipes, customers, approvals, permissions, settings |
| POS | `/pos` | Taking orders, checkout and bill printing |
| Kitchen display | `/kds` | Live order queue for the kitchen |

What each user sees depends on their role and permissions.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS 4, Redux Toolkit, TanStack Query, React Router,
Formik and Yup.

## Setup

You need Node 24 (see `.nvmrc`) and a running backend.

```sh
npm install
npm run dev
```

The app opens at `http://localhost:5173`.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `VITE_APP_API_URL` | `http://127.0.0.1:8000/api/v1` | Backend API address |

Set it in a `.env` file in this folder. It is built into the app, so rebuild after changing it.
The key in `.env.example` is outdated and is not read.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Type check and production build into `dist/` |
| `npm run lint` | ESLint |
| `npm run preview` | Serve the production build locally |

There are no automated tests. Run `build` and `lint`, then try your change in the browser.

## Project layout

```
src/
├── app/             # Redux store and typed hooks
├── components/      # Shared UI and layouts
├── features/<name>/ # api/, pages/, components/, slices/
├── utils/api.ts     # HTTP client and token refresh
└── App.tsx          # All routes and permission guards
```

## Conventions

- Fetch server data with TanStack Query hooks that use the client in `utils/api.ts`.
  Redux is only for client state: auth, cart, UI and settings.
- Add routes in `App.tsx` with the same permission key the backend checks.
  Frontend checks only hide things; the backend enforces access.
- Reuse the components in `components/common/`.
- Show images with `getMediaURL()` and errors with `getApiErrorMessage()`.

## Deployment

- **Docker:** `Dockerfile` builds the app and serves it with nginx, which forwards `/api` and
  `/uploads` to a container named `backend` (see `nginx.conf`). The Compose setup is in the
  workspace's `deploy/` folder.
- **Vercel:** `vercel.json` is included. Set `VITE_APP_API_URL` to the backend's public address.
