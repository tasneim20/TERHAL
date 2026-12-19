# TERHAL web frontend

This React + TypeScript + Vite workspace is the web client only. Express, Prisma, PostgreSQL, and provider credentials belong in a separately managed backend project.

```sh
pnpm install
pnpm dev
pnpm exec tsc --noEmit && pnpm build
```

Without configuration, the Paris flow runs as a local preview. Itinerary edits live in the open browser tab and reset on reload. Account features and live AI are not provided in this mode.

## Frontend structure

- `src/pages/` contains the existing Landing, Onboarding, Workspace, Destination Details, and Itinerary screens.
- `src/routes/` uses React Router Data mode with hash URLs, so existing `#/workspace` and `#/destination/:destinationId` bookmarks still work on static hosts.
- `src/layouts/`, `src/components/`, and `src/hooks/` contain reusable view and navigation code.
- `src/features/` contains onboarding preferences, the companion, the destination catalog, map UI, the itinerary model, and the sample trip.
- `src/store/` keeps shared itinerary and map selection state in memory. `src/assets/` resolves the existing files in `public/assets/`.

Dashboard, Trips, Favorites, Profile, and sign-in screens do not exist in the current frontend and are not registered as placeholder routes.

## Connect the Gemini assistant

The project includes a small Vercel serverless function at `api/assistant/messages.ts`.
It keeps the Gemini key on the server and exposes the existing `POST /assistant/messages`
contract to the React application. It is intentionally not a database or a full backend.

1. Create a Gemini API key in Google AI Studio. If the account is eligible for Gemini's
   free tier, do not enable billing.
2. Deploy the repository to Vercel.
3. In Vercel's environment variables, add `GEMINI_API_KEY` with the secret key and set
   `VITE_API_BASE_URL` to `/api`. Optionally set `GEMINI_MODEL`; it defaults to
   `gemini-3.5-flash-lite`.
4. Redeploy. The assistant panel will then call the same-origin serverless function.

The function limits a browser address to 12 requests per ten minutes as a lightweight
guardrail for a portfolio deployment. It is not intended as production-grade abuse
protection. Never expose `GEMINI_API_KEY` through a `VITE_` variable, source file, or
Git repository.

### Test it locally

Create a local `.env.local` file (it is ignored by Git) containing:

```env
VITE_API_BASE_URL=/api
GEMINI_API_KEY=your_Gemini_key
```

Restart the Vite preview after saving the file. The local preview then uses the same
`/api/assistant/messages` route as the deployed portfolio site.

## Connect another external API

Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend's public versioned REST base, for example `https://api.example.com/v1`. Restart Vite or rebuild the deployed frontend after changing it. This value is public; never put tokens, database URLs, or provider secrets in a `VITE_` variable.

The centralized Axios client in `src/services/api.ts` handles configuration, timeout, credentialed requests, and user-facing failures. It accepts HTTPS endpoints (HTTP is permitted for loopback development). The **proposed** first contract is `POST /assistant/messages`, receiving JSON `{ message, category, destinationId }` and returning `{ reply: string }`. Category identifiers are `food`, `nature`, `history`, and `activity`. Until the external service implements this contract, keep the URL unset.

For credentialed browser requests, the backend must allow the exact web origin through CORS and configure cookies and CSRF protection to match its deployment. Authentication, trips, favorites, profile, and database persistence remain backend integration work. Keep the REST contract independent of browser-specific UI or storage so an eventual React Native client can use the same endpoints with a backend-supported mobile auth flow.
