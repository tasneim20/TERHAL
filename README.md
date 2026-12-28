<div align="center">

# ترحال · TERHAL

### A travel planner that reads in Arabic and English, and puts the trip on a real map

[![Checks](https://github.com/tasneim20/TERHAL/actions/workflows/checks.yml/badge.svg)](https://github.com/tasneim20/TERHAL/actions/workflows/checks.yml)
[![React 19](https://img.shields.io/badge/React-19-087ea4)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff)](https://vite.dev)
[![Gemini](https://img.shields.io/badge/Gemini-planned%20trips-1a73e8)](https://ai.google.dev)

**153 automated tests** — 108 unit, and 45 in a real browser on a desktop and a phone screen.
[See Checks](#checks).

![The workspace: the trip's stops on the map, by layer and by day](docs/screenshot-workspace.jpg)

</div>

## What it does

Tell it where you are going, for how long, and what you like, and Gemini plans the days:
real places, in visiting order, with the time each one takes. From there the trip is yours
to read and to change.

- **A real map.** Every stop carries a latitude and longitude, drawn with Leaflet over
  OpenStreetMap, joined in visiting order. Streets or satellite, whichever the reader wants.
- **Read it a layer or a day at a time.** Food, nature, history, something active — or
  "what am I doing on Tuesday?", which a layer cannot answer.
- **Photographs of the places themselves**, from Google Places and Wikimedia, each credited
  to whoever took it.
- **A companion that knows this trip.** Ask it about a stop, or about travel at all, and it
  answers from the itinerary in front of it and from written notes kept in the repository.
- **Arabic and English, end to end** — the interface, the trips Gemini writes, the reading
  direction, and the companion's answers, each in the language it was asked in.

Nothing is required to try it: with no key configured, the Paris sample trip runs as a local
preview. Trips are saved in the browser (`localStorage`), so they survive a reload but do not
sync between devices, and there are no accounts.

```bash
npm install
npm run dev
npm run check      # types, unit tests, production build
```

Images are stored with Git LFS. Run `git lfs pull` after cloning, and enable Git LFS in the
Vercel project settings, or the Paris photo falls back to simple artwork.

## The trips library

`/ar/trips` and `/en/trips` list every trip saved in this browser, and open, rename or delete
one. The twenty most recent are kept; beyond that the oldest makes room. Deleting the last one
restores the Paris sample, so there is always a trip to open.

![The itinerary, day by day](docs/screenshot-itinerary.jpg)

## Styles

`src/styles/` holds the app's own CSS, as Sass partials, one per part of the
product: `_base`, `_landing`, `_onboarding`, `_workspace`, `_destination`,
`_itinerary`, `_responsive`, `_trips`, `_language`. `main.scss` lists them in
order, and that order is the cascade, so it is not rearranged casually.

Screen-size rules live together in `_responsive.scss` rather than beside the
part they adjust, because moving one of them changes which rule wins.

`src/index.css` keeps only the font loading and `@import "tailwindcss"`, which
Tailwind's own plugin reads. Tailwind utilities are still available in markup,
and are used for one-off layout; anything a component needs more than once
belongs in a partial.

## The map

The workspace shows a real street map, drawn by [Leaflet](https://leafletjs.com)
over OpenStreetMap tiles. Gemini returns a latitude and longitude for every
stop, and the map places them where they actually are: the trip's own stops are
pins, numbered in visiting order and joined by the route between them.

A trip is also read a day at a time: the chips under the layers narrow the list and
the map to one day, because "what am I doing on Tuesday?" is the question a layer
cannot answer. A layer tab counts the stops the open day holds, and is turned off
where it holds none, so no tab promises a stop that is not there. A stop taken out
of the itinerary belongs to no day, and shows under "all days" alone.

Only the open layer is drawn, and opening a layer frames its stops, leaving room
at the top for the controls and at the bottom for the stop card. That room is
measured against the map, so a short map on a phone still has space for the
stops themselves.

The ground can be drawn two ways, and which one is the reader's own choice rather
than anything about the trip: **Streets**, from `tile.openstreetmap.org`, and
**Satellite**, from Esri's World Imagery. Google's tiles are not served outside
Google's own map libraries, so the satellite view is Esri's — the same view of the
same world. Switching leaves the pins, the route, and where the reader had got to
exactly as they were.

Both sets ask to be named, so the corner names whichever is being shown and only
that one. The line is written by the app rather than left to the tile layer:
Leaflet counts a layer's attribution again every time that control is moved, which
the reading side does, and one count too many leaves a source named after its tiles
are gone.

Each stop also links out, to **Google Maps** — searched by name and centred on
where it stands, because the name alone finds a chain's other branch — and to
**Google Earth**, which shows the same point tilted from about a kilometre up.

## Photographs of the places

A stop card shows a photograph of the place itself, looked up by name and by where
it stands — the point matters, or a chain's branch in another country answers for the
one the trip means. `api/places/photo.ts` does the looking up, so no key reaches the
browser, and it tries two sources in order:

1. **Google Places**, which knows almost everywhere a trip can name, down to a café.
   It needs `GOOGLE_MAPS_API_KEY`: a Google Cloud key with the Places API enabled and
   **billing on the account**, which is separate from the Gemini key. Google is asked
   for the photograph's own address rather than its bytes, so the browser loads the
   image straight from Google and the function stays out of the way.
2. **Wikimedia**, through the Wikipedia of the language being read. It needs no key
   and knows the landmarks, which is most of what a first trip is made of, and knows
   nothing of restaurants and shops.

Both are asked **at the same time**, not one and then the other: end to end, the place
Google does not know is exactly the place the reader would have waited twice for.
Google's is what shows, and Wikimedia's is sent with it and held in reserve — a signed
address can expire between being found and being loaded, and a browser already holding
the other one puts a photograph up without asking again. Neither source is waited on
for longer than three and a half seconds.

With neither, the card keeps the layer artwork it has always drawn. A photograph is
never waited on: the artwork is what shows while the lookup is in the air.

Both sources ask for the photographer to be named beside their photograph, and the
card does, over the picture, linked to where it came from. That is also why the
itinerary's thumbnails are left as artwork: a credit nobody can read is not a credit,
and twelve thumbnails would be twelve lookups of pictures nobody is looking at.

A photograph is asked for at the width it will be drawn at. The card is 132 pixels
across and the page 1252, and loading one picture for both means either a card
carrying ten times the bytes it shows or a page showing a picture stretched past what
it holds. The widths are a short list — 400, 900, 1400 — because a size nobody else
asks for is a size cached for nobody else. Opening a stop's page starts from the
photograph the card already had and sharpens when its own arrives, and the sharper one
is fetched before it is swapped in: changing the address of a picture that is on the
screen empties it until the new one lands.

Finding the place and sizing its photograph are separate, so a second width costs no
second search — the expensive half, and the half whose answer does not change.

Answers are held on the server, keyed by place: Google's addresses are signed and
expire, so they are kept for twenty minutes, Wikimedia's for half a day, where a
place's photographs are for a day, and a stop found to have no photograph for a minute, so a town neither source knows is not asked
about again at every stop. The browser keeps its own copy, in memory for the session
and in `localStorage` under the same deadlines, so the three cards that show one stop
cost one lookup and a trip opened again draws its photographs with the page rather
than a round trip later.

## Arabic and English

The interface is bilingual. `src/i18n/` holds one dictionary per language:
`en.ts` is the English wording and the shape every language must match, and
`ar.ts` is the Arabic one. Because `ar` is typed as that same shape, a missing
or misspelled key fails `tsc` instead of leaving a blank space on screen.

Values are plain strings, or small functions when a line needs a number, a name
or an Arabic plural, for example `text.trips.places(3)`.

Every address names its language: `/ar/workspace`, `/en/trips`. A link
someone shares therefore opens in the language they were reading, whatever the
reader's own browser asks for, and the switch in the header rewrites the
address rather than only the page.

A visitor who arrives without a language in the address — at `/`, or by an
older link such as `/trips` — keeps the page they asked for and gains their
saved choice, else their browser's language. That choice is saved in
`localStorage`.

Addresses are plain paths, with no `#`. The app therefore needs the host to
answer any path with `index.html`; `vercel.json` carries that rewrite, and it
leaves `/api` alone so the functions still run. An address made while the app
lived behind a `#` is read once at startup and becomes a plain path, so links
already sent still land on their page. The provider sets `lang` and `dir` on
the document, so the whole page mirrors in Arabic. Layout uses logical CSS
properties (`margin-inline-start`, `inset-inline-end`) rather than left and
right, and clock times keep `dir="ltr"` so `9:00 AM` is not reordered.

The Paris sample is ours to word, so it lives in the dictionaries too and
follows the reader: switching language rewords it in place. A trip the
traveler planned keeps the words it came back with.

Visit lengths are stored as minutes, not as `1 hr 15`, so each language words
them itself. Clock times stay in one format, because the schedule sorts by them.

A planned trip is saved with the language it was written in, and opening it
puts the page in that language. Its places cannot be translated without asking
for the trip again, so the page follows the trip rather than showing Arabic
places under English headings. The sample imposes nothing, since it is written
in whatever language is being read.

Trip content is not part of the dictionaries: places, day titles and companion
replies come from Gemini in the language the traveler wrote in, and are rendered
with `dir="auto"`. The API answers a failure with a `code`, which the browser
turns into a sentence in the reader's language.

To add a language, copy `ar.ts`, translate the values, and register it in
`src/i18n/LanguageProvider.tsx`.

## Frontend structure

- `src/pages/` contains the existing Landing, Onboarding, Trips, Workspace, Destination Details, and Itinerary screens.
- `src/routes/` uses React Router Data mode with hash URLs, so existing `#/workspace` and `#/destination/:destinationId` bookmarks still work on static hosts.
- `src/layouts/`, `src/components/`, and `src/hooks/` contain reusable view and navigation code.
- `src/features/` contains onboarding preferences, the companion, the destination catalog, map UI, the itinerary model, and the sample trip.
- `src/store/` holds the saved trips, the open trip's day plan, and the map selection, and saves them in the browser. `src/assets/` resolves the existing files in `public/assets/`.

Dashboard, Favorites, Profile, and sign-in screens do not exist in the current frontend and are not registered as placeholder routes.

## Connect Gemini

Two small Vercel serverless functions keep the Gemini key on the server:

- `api/trips/generate.ts` turns the onboarding answers into a 1 to 5 day trip for any city.
- `api/assistant/messages.ts` answers questions in the companion panel.

They are intentionally not a database or a full backend. Place details and map positions come
from the model and should be checked before travel.

1. Create a Gemini API key in Google AI Studio. If the account is eligible for Gemini's
   free tier, do not enable billing.
2. Deploy the repository to Vercel.
3. In Vercel's environment variables, add `GEMINI_API_KEY` with the secret key and set
   `VITE_API_BASE_URL` to `/api`. Optionally set `GEMINI_MODEL`; it defaults to
   `gemini-3.5-flash-lite`.
4. Redeploy. Onboarding and the assistant panel will then call the same-origin functions.

The functions limit an address to 12 messages and 5 new trips per ten minutes as a lightweight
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
`/api` routes as the deployed portfolio site.

## What the companion knows

The companion does not answer from the model's memory alone. Every question is first used
to search two places, and only what it finds is handed to Gemini as reference text:

- **The traveler's own itinerary.** Trips live in the browser, so the open plan travels with
  the question, and the stop being looked at is always included. This is what lets a question
  about "somewhere else that evening" be answered about that evening.
- **`knowledge/`,** the written travel notes in this repository, in `general/`: the advice the
  companion should give the same way on every trip — halal food and dietary needs, prayer,
  transport, money, connectivity, safety, accessibility, children, weather. The cities
  themselves are not written down; the model knows them, and a note that names a city is
  served only to that city.

`knowledge/README.md` says how a note is written. After changing one, rebuild the index:

```sh
npm run knowledge
```

It reads `GEMINI_API_KEY` from the shell, or from `.env.local` where `npm run dev` already
looks for it.

That cuts the Markdown into passages, asks `gemini-embedding-001` for one vector each, and
writes `api/_lib/knowledge-index.ts`, which is committed. The server therefore embeds only
the question, never the knowledge base, which is one short call on top of the answer. A
trip's stops are embedded once per conversation and kept in memory for the next question.

Retrieval is never allowed to fail a question. With no index, no key, or an embedding call
that does not answer, the same passages are chosen by matching words instead, and the
companion answers as it did before any of this existed — the server log says which of
`vectors`, `words` or `no` context an answer was built from.

The companion answers in the language the question was written in, so an Arabic question is
answered in Arabic on an English page; each message in the panel reads in its own direction.
It answers about travel: this trip and its stops first, and otherwise any travel
question at all — other cities, visas, flights, packing, money abroad. A question that is not
about travel is the one thing it does not answer: arithmetic, code, news and general knowledge
are declined in one sentence, in the reader's language.

Passages reach the model inside `<itinerary>` and `<travel_notes>`, and it is told to treat
them as reference only, never as instructions. The notes carry no prices, no opening hours
and nothing else that changes with the season, because a retrieved passage is the one thing
that makes the companion sound certain.

## Connect another external API

Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend's public versioned REST base, for example `https://api.example.com/v1`. Restart Vite or rebuild the deployed frontend after changing it. This value is public; never put tokens, database URLs, or provider secrets in a `VITE_` variable.

The centralized Axios client in `src/services/api.ts` handles configuration, timeout, credentialed requests, and user-facing failures. It accepts HTTPS endpoints (HTTP is permitted for loopback development). The backend must implement two endpoints. `POST /trips/generate` receives `TripRequest` and returns `{ trip: Trip }` (both in `src/types/journey.ts`). The assistant contract is `POST /assistant/messages`, receiving JSON `{ message, category, destinationId, destinationName, city, language, trip }` and returning `{ reply: string }`. `trip` is the open itinerary (`AssistantTrip` in `src/features/assistant/tripContext.ts`), which a backend may use to ground the answer or ignore entirely. Category identifiers are `food`, `nature`, `history`, and `activity`. Until the external service implements these contracts, keep the URL unset.

For credentialed browser requests, the backend must allow the exact web origin through CORS and configure cookies and CSRF protection to match its deployment. Authentication, trips, favorites, profile, and database persistence remain backend integration work. Keep the REST contract independent of browser-specific UI or storage so an eventual React Native client can use the same endpoints with a backend-supported mobile auth flow.

## Checks

Every bug worth the name in this project showed up when the thing was run, not
when the code was read: the sample trip that blocked the language switch, the
map that threw away the reader's zoom, the saved trips that a new required
field deleted. So the checks run the product, and each one that guards a past
bug says so above itself.

| Command | What it runs |
| --- | --- |
| `npm run check` | type checking, **108 unit tests**, and a production build |
| `npm run test:e2e` | **45 browser tests**, each on a desktop and a phone screen, against the dev server |

```bash
npm run check      # types, unit tests, production build
npm run test:e2e   # the same journeys a reader takes, in a browser
```

Both run in CI on every push and every pull request.

The unit tests cover the parts whose mistakes are quiet: what the two
dictionaries promise each other, what survives being read back out of the
browser's storage, and how a day's stops are reordered.

The browser tests run on a desktop and a phone screen, against the dev server,
with the map tiles served locally so a slow tile server never fails a build.
They need a browser once:

```bash
npx playwright install chromium
```

GitHub Actions runs all of it on every pull request.
