import { useState } from "react";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { Icon } from "@/components/ui/Icon";
import { TripPageLayout } from "@/layouts/TripPageLayout";
import { ChatPanel } from "@/features/assistant/ChatPanel";
import { MapCanvas } from "@/features/maps/MapCanvas";
import { MapStopCard } from "@/features/maps/MapStopCard";
import { TripSidebar } from "@/features/trips/TripSidebar";

export function WorkspacePage() {
  const { layer, selected, setSelected, selectLayer } = useJourney();
  const { text } = useLanguage();
  const [zoom, setZoom] = useState(13);
  const [chatOpen, setChatOpen] = useState(() => window.matchMedia("(min-width: 1101px)").matches);
  const [layersOpen, setLayersOpen] = useState(false);
  return (
    <TripPageLayout page="workspace">
      <div className={`workspace-grid ${chatOpen ? "" : "chat-closed"}`}>
        <button className="workspace-layer-toggle" aria-expanded={layersOpen} aria-controls="workspace-layers"
          onClick={() => setLayersOpen(!layersOpen)}>
          <Icon name="layers" /> {text.workspace.exploreLayers(text.layers[layer].label)}
        </button>
        <TripSidebar open={layersOpen} />

        <section className="map-region">
          <MapCanvas
            layer={layer}
            selected={selected}
            onSelect={setSelected}
            zoom={zoom}
            setZoom={setZoom}
          />
          <MapStopCard />
          {!chatOpen && (
            <button className="floating-chat" aria-expanded={false} aria-controls="workspace-companion" onClick={() => {
              setChatOpen(true);
              requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#workspace-companion header button")?.focus());
            }}>
              <Icon name="chat" />
              <span>{text.workspace.askCompanion}</span>
            </button>
          )}
        </section>
        <ChatPanel open={chatOpen} onLayer={selectLayer} onClose={() => {
          setChatOpen(false);
          requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(".floating-chat")?.focus());
        }} />
      </div>
    </TripPageLayout>
  );
}
