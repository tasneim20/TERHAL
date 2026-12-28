import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { layerData } from "@/features/destinations/catalog";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { earthLink, mapLink } from "@/utils/mapLink";
import type { Layer, Spot } from "@/types/journey";
import { useStreetMap, type MapView } from "./useStreetMap";

export function MapCanvas({
  layer,
  selected,
  onSelect,
}: {
  layer: Layer;
  selected: Spot;
  onSelect: (spot: Spot) => void;
}) {
  // `visible` is the open layer narrowed to the day being read, and the store
  // holds one array for it: a fresh array every render would refit the map and
  // undo the reader's zoom.
  const { trip, visible: stops } = useJourney();
  const { text, dir } = useLanguage();
  // How the ground is drawn is how this reader wants to look at it, not
  // something about the trip, so it is not saved with one.
  const [view, setView] = useState<MapView>("streets");
  const holder = useRef<HTMLDivElement>(null);
  const { zoom, zoomIn, zoomOut, canZoomIn, canZoomOut, framed, frameStops } = useStreetMap({
    holder,
    stops,
    selected,
    onSelect,
    color: layerData[layer].color,
    dir,
    view,
  });

  // Opening a layer, or a different trip, frames that layer's stops.
  useEffect(() => frameStops(), [frameStops]);

  return (
    <div className="map-canvas">
      <div className="map-topbar">
        <div className="location-pill">
          <span className="pulse-dot" /> {[trip.city, trip.country].filter(Boolean).join(", ")}
        </div>
        <div className="map-links">
          <a href={mapLink(selected, trip)} target="_blank" rel="noreferrer">
            <Icon name="route" size={16} /> {text.workspace.mapLookup}
          </a>
          <a href={earthLink(selected)} target="_blank" rel="noreferrer">
            <Icon name="map" size={16} /> {text.workspace.earthLookup}
          </a>
        </div>
      </div>
      <div
        ref={holder}
        className="map-surface"
        aria-label={text.workspace.mapLabel(text.layers[layer].label, trip.city)}
      />
      <div className="map-views" role="group" aria-label={text.workspace.mapViewLabel}>
        {(["streets", "satellite"] as const).map((kind) => (
          <button
            key={kind}
            className={view === kind ? "active" : ""}
            aria-pressed={view === kind}
            onClick={() => setView(kind)}
          >
            {text.workspace[kind === "streets" ? "streetsView" : "satelliteView"]}
          </button>
        ))}
      </div>
      <div className="map-controls" aria-label={text.workspace.zoomControls}>
        <button onClick={zoomIn} aria-label={text.workspace.zoomIn} title={text.workspace.zoomIn} disabled={!canZoomIn}>
          <Icon name="plus" size={16} />
        </button>
        <span aria-live="polite">{zoom}</span>
        <button onClick={zoomOut} aria-label={text.workspace.zoomOut} title={text.workspace.zoomOut} disabled={!canZoomOut}>
          <Icon name="minus" size={16} />
        </button>
      </div>
      <button
        className="map-reset"
        onClick={frameStops}
        disabled={framed}
        aria-label={text.workspace.resetViewLabel}
        title={text.workspace.resetViewLabel}
      >
        <Icon name="map" size={15} />
        <span>{text.workspace.resetView}</span>
      </button>
    </div>
  );
}
