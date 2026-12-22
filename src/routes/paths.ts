export const paths = {
  home: "/",
  onboarding: "/onboarding",
  trips: "/trips",
  workspace: "/workspace",
  itinerary: "/itinerary",
  destination: "/destination",
} as const;

export type Page = keyof typeof paths;

/**
 * A page's address, which always names the language it is read in, so a link
 * someone shares opens in the language they were reading.
 */
export function pagePath(language: string, page: Page, destinationId?: string) {
  const tail =
    page === "destination" && destinationId
      ? `${paths.destination}/${encodeURIComponent(destinationId)}`
      : paths[page];
  return `/${language}${tail === paths.home ? "" : tail}`;
}

/** The same address, in another language. */
export function swapLanguage(pathname: string, language: string) {
  return pathname.replace(/^\/[^/]*/, `/${language}`);
}
