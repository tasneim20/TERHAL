export const paths = {
  home: "/",
  onboarding: "/onboarding",
  trips: "/trips",
  workspace: "/workspace",
  itinerary: "/itinerary",
  destination: "/destination",
} as const;

export type Page = keyof typeof paths;

export function pagePath(page: Page, destinationId?: string) {
  return page === "destination" && destinationId
    ? `${paths.destination}/${encodeURIComponent(destinationId)}`
    : paths[page];
}
