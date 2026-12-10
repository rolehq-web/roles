# rôle. frontend

Next.js 16 (App Router) + TypeScript. The styling is `src/app/globals.css` (the design's own CSS, no Tailwind).

## Run

```bash
npm install
cp .env.local.example .env.local   # then set API_KEY to the value in backend/.env
npm run dev                        # http://localhost:3000
npm run build && npm start         # production
```

The browser never talks to the backend directly: `/api/v1/*` is proxied by `src/app/api/v1/[...path]/route.ts`, which adds the secret `api-key` on the server.

## Folders

```
src/
├── app/                      pages (one folder per URL)
│   ├── (marketing)/          public site: /, /jobs, /job-seekers, /recruiters, /how-it-works, /faq, /blog
│   ├── (auth)/               /login, /signup  (?as=recruiter|candidate)
│   ├── onboarding/           verification screens (logged in)
│   ├── dashboard/            the app: discover, jobs, requests, matches, chat, account… (logged in)
│   └── api/v1/[...path]/     proxy to the backend
├── components/
│   ├── ui/                   small reusable pieces: Icon, Avatar, Badge, Field, Segmented, Dialog, Toaster, Loader (use it wherever data comes from the backend)
│   ├── layout/               Shell, PublicNav, PublicFooter, Providers, RequireAuth, app/ (Sidebar, Topbar…)
│   ├── modals/               ModalRoot + registry (which component draws each pop-up)
│   └── shared/               used by several features: Pagination, SupportChatBox, ToastButton
├── features/<area>/          everything for one area: components/, lib/, hooks, store, actions
├── services/                 backend calls: api-client, auth, onboarding, jobs
├── store/                    zustand stores: session (token, user, status), ui (toast, pop-up), app (demo screens)
├── constants/                routes, demo data
├── lib/                      helpers: utils, storage, navigation, confetti
├── types/                    API types
└── proxy.ts                  redirects to /login when there is no session (Next 16 "proxy", was middleware)
```

## Conventions

- Paths come from `ROUTES` in `src/constants/routes.ts`, never typed by hand.
- Open a pop-up with `openModal(kind, arg)`; show a message with `toast(msg, note)` (both in `src/store/ui-store.ts`).
- Backend calls go through `src/services/*` and return `{ code, message, data }`; show errors with `errMsg(j)`.
- Discover, requests, matches, chat, invite and profiles still use sample data in `src/store/app-store.ts`
  until their APIs exist. Auth, verification and jobs (list, apply, post) use the real backend.
