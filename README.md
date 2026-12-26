# Hostel Swap

React 19 + TypeScript frontend prototype. All ten Figma screens and supporting demo routes are in `src/App.tsx`. Login is simulated, app state resets on reload, and no environment variables or backend are required.

Use Node.js 22.12+ and pnpm 10.34.3. Run `pnpm install --frozen-lockfile`, then `pnpm dev`, and open http://localhost:8443. Run `pnpm exec tsc --noEmit && pnpm build` to verify. After stopping the dev server, use `pnpm preview` to serve the build.

`vite.config.ts` registers React and Tailwind CSS and retains the Figma preview helpers, which import `.figma/make/site.json`. Tailwind v4 is configured via `@import 'tailwindcss'` and `@theme` in `src/index.css`; no separate Tailwind or PostCSS config is required. The lockfile pins dependencies. The favicon, seven illustrations and listing photos, and local Inter and Playfair Display fonts are in `public/`.
## Local Development

Frontend Website: http://localhost:8443/

Backend Server: http://localhost:5000/

Database Test: http://localhost:5000/db-test