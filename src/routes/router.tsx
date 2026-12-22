import { createBrowserRouter } from "react-router";
import { LanguageHome, LanguageLayout } from "@/layouts/LanguageLayout";
import { RootLayout } from "@/layouts/RootLayout";
import { LandingPage } from "@/pages/LandingPage/LandingPage";
import { paths } from "./paths";

const page = (load: () => Promise<Record<string, React.ComponentType>>, name: string) => async () => ({
  Component: (await load())[name],
});

/**
 * Addresses made while the app lived behind a "#" — bookmarks, links already
 * sent — still name a page. Read it before the router does, and the address
 * becomes a plain path without a redirect the reader can see.
 */
if (window.location.hash.startsWith("#/")) {
  window.history.replaceState(null, "", window.location.hash.slice(1));
}

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      { index: true, Component: LanguageHome },
      {
        path: ":language",
        Component: LanguageLayout,
        children: [
          { index: true, Component: LandingPage },
          { path: paths.onboarding.slice(1), lazy: page(() => import("@/pages/OnboardingPage/OnboardingPage"), "OnboardingPage") },
          { path: paths.trips.slice(1), lazy: page(() => import("@/pages/TripsPage/TripsPage"), "TripsPage") },
          { path: paths.workspace.slice(1), lazy: page(() => import("@/pages/WorkspacePage/WorkspacePage"), "WorkspacePage") },
          { path: `${paths.destination.slice(1)}/:destinationId?`, lazy: page(() => import("@/pages/DestinationDetailsPage/DestinationDetailsPage"), "DestinationDetailsPage") },
          { path: paths.itinerary.slice(1), lazy: page(() => import("@/pages/ItineraryPage/ItineraryPage"), "ItineraryPage") },
          { path: "*", Component: LanguageHome },
        ],
      },
    ],
  },
]);
