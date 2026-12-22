import { createHashRouter, Navigate } from "react-router";
import { RootLayout } from "@/layouts/RootLayout";
import { LandingPage } from "@/pages/LandingPage/LandingPage";
import { paths } from "./paths";

export const router = createHashRouter([
  {
    Component: RootLayout,
    children: [
      { index: true, Component: LandingPage },
      { path: "/home", element: <Navigate to={paths.home} replace /> },
      { path: paths.onboarding, lazy: async () => ({ Component: (await import("@/pages/OnboardingPage/OnboardingPage")).OnboardingPage }) },
      { path: paths.trips, lazy: async () => ({ Component: (await import("@/pages/TripsPage/TripsPage")).TripsPage }) },
      { path: paths.workspace, lazy: async () => ({ Component: (await import("@/pages/WorkspacePage/WorkspacePage")).WorkspacePage }) },
      { path: `${paths.destination}/:destinationId?`, lazy: async () => ({ Component: (await import("@/pages/DestinationDetailsPage/DestinationDetailsPage")).DestinationDetailsPage }) },
      { path: paths.itinerary, lazy: async () => ({ Component: (await import("@/pages/ItineraryPage/ItineraryPage")).ItineraryPage }) },
      { path: "*", element: <Navigate to={paths.home} replace /> },
    ],
  },
]);
