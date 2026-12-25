# Panga frontend

The website of panga, which checks APIs for common security mistakes. Built with Next.js 16, shadcn/ui (Base UI), Tailwind, TanStack Query, axios and Motion.

## Run it

You need Node.js 24, Yarn 4 and a running panga API.

```bash
cp .env.example .env.local   # set PANGA_API_URL
yarn install
yarn dev                     # http://localhost:3001
```

`yarn lint`, `yarn typecheck` and `yarn build` check the code.

## How logging in works

- The refresh token lives in an `httpOnly` cookie that only `/api/auth/*` on this website receives. Scripts can't read it.
- The access token stays in memory and is renewed when needed. See `lib/api/client.ts`.
- A refresh token works once, so a browser lock makes sure that only one tab renews it at a time.

## How requests reach the API

The browser calls `/api/panga/*` and Next.js passes it on, so the API needs no CORS. The API then sees one IP address for all visitors, and its rate limits are per address. Before real traffic, allow this website with CORS in the API and set `NEXT_PUBLIC_API_URL` to the API's address. Data requests then go there directly.

Logging in and refreshing still go through Next.js, so the API should also learn the visitor's address from a server it trusts.

## Where things are

| Folder               | What is in it                                         |
| -------------------- | ----------------------------------------------------- |
| `app/`               | Routes. Pages are thin and render a component         |
| `components/ui/`     | shadcn components                                     |
| `components/shared/` | Forms, empty and error states, panels, severity marks |
| `components/brand/`  | Logo and the blade that shows a score                 |
| `lib/api/`           | Types, axios client, error texts and query hooks      |
