import { createHashRouter } from "react-router";
import { LanguageHome, LanguageLayout } from "@/layouts/LanguageLayout";
import { RootLayout } from "@/layouts/RootLayout";
import { LandingPage } from "@/pages/LandingPage/LandingPage";
import { paths } from "./paths";

const page = (load: () => Promise<Record<string, React.ComponentType>>, name: string) => async () => ({
  Component: (await load())[name],
});

export const router = createHashRouter([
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
