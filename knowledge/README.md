# The knowledge base

Markdown the travel companion is allowed to answer from, beside the traveler's
own itinerary. `general/` holds advice that travels with the traveler whatever
the city.

The cities themselves are deliberately not written down here: the model knows
them, and a file per city is a second thing to keep true. A note belongs here
when it is advice the companion should give the same way every time, wherever
the trip is.

A file may still name a city, and then it serves only that city — nothing ships
that way today, and it is how a note would be added for one city alone without
reaching every trip.

A file starts with a short front matter block:

```md
---
title: Getting around a city
city: Paris          # leave out in general/, so the file serves every city
topic: transport
---
```

`city` is matched against the trip's own city and country, in either language,
so write the name the trip would carry. `topic` is a single word; it is shown to
the model beside the passage.

Every `## heading` starts a new passage, and a long passage is split again at a
paragraph break. A passage is retrieved on its own, so it has to read on its
own: say which city it is about rather than relying on the heading above it.

Write what stays true. Prices, opening hours and anything that changes with the
season belong nowhere in here — the companion is told never to claim them, and a
passage that carries one only makes it sound certain.

Arabic files work the same: the model that indexes them matches across
languages, so an Arabic question finds an English passage and the other way
round. English keeps the base in one voice, the way `src/i18n/en.ts` does.

## Rebuilding the index

`api/_lib/knowledge-index.json` is what the server reads; this folder is only
its source. After changing anything here:

```sh
npm run knowledge
```

The key is read from `.env.local`, the same file `npm run dev` uses, so it only
has to be written down once. A `GEMINI_API_KEY` set in the shell wins over it.

Commit the rebuilt index. Without it the companion falls back to plain word
matching, which still answers, but less well.
