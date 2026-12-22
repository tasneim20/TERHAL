import type { ReactNode } from "react";
import { AppHeader } from "@/components/shared/AppHeader";

export function TripPageLayout({
  page,
  children,
}: {
  page: "workspace" | "destination" | "itinerary" | "trips";
  children: ReactNode;
}) {
  return (
    <main className={`${page} page-enter`}>
      <AppHeader page={page} />
      {children}
    </main>
  );
}
