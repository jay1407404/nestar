# Nestar Web

Run `npm ci` and `npm run dev` from `apps/nestar-web`. Open http://localhost:3000.
Start the existing Nestar API separately for live listings.

## Routes and rendering

- `src/pages/index.tsx` is the static home page at `/`. Next.js prepares its HTML at build time.
- `src/pages/property/index.tsx` serves `/property`. For example, `/property?city=Seoul&page=2` calls `getServerSideProps` on the server, which passes the city and page to `getProperties`. The service sends the existing GraphQL input with a locationList of ["SEOUL"] and a limit of 12.
- Next.js Link changes routes in the browser. The shared layout stays mounted while Next.js loads the destination page and its data.

## Shared files

- `_document.tsx` defines the HTML shell and includes Material UI styles rendered on the server.
- `_app.tsx` applies the theme, default metadata and shared layout. Individual pages can override the title and description using next/head.
- `src/components/layout/Layout.tsx` wraps page content with Header and Footer.

For a different API host, set these values in this folder's `.env.local` before building.

```
GRAPHQL_URL=http://localhost:3007/graphql
NEXT_PUBLIC_API_URL=http://localhost:3007
```

The public URL is used by the browser for uploaded photos. Keep credentials out of it.
