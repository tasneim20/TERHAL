import type { CSSProperties } from "react";
import { terhalAssets } from "@/assets/terhalAssets";
import { Icon } from "@/components/ui/Icon";
import { layerData } from "@/features/destinations/catalog";
import { mapLink } from "@/utils/mapLink";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import type { Layer, Spot } from "@/types/journey";
import { useMapViewport } from "./useMapViewport";

export function MapCanvas({
  layer,
  selected,
  onSelect,
  zoom,
  setZoom,
}: {
  layer: Layer;
  selected: Spot;
  onSelect: (spot: Spot) => void;
  zoom: number;
  setZoom: (n: number) => void;
}) {
  const { trip } = useJourney();
  const { text } = useLanguage();
  const data = layerData[layer];
  const stops = trip.spots.filter((spot) => spot.layer === layer);
  const route = stops.map((s) => `${s.x},${s.y}`).join(" ");
  const { minZoom, maxZoom, defaultZoom, pan, dragging, scale, updateZoom, resetView, handlePointerDown, handlePointerMove, stopDragging } = useMapViewport(zoom, setZoom);

  return (
    <div
      className={`map-canvas ${dragging ? "dragging" : ""}`}
      style={{ "--layer": data.color } as CSSProperties}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      aria-label={`Illustrated ${text.layers[layer].label} map of ${trip.city}. Drag to pan or use the zoom controls.`}
    >
      <div className="map-topbar">
        <div className="location-pill">
          <span className="pulse-dot" /> {[trip.city, trip.country].filter(Boolean).join(", ")} <small>{text.workspace.approximate}</small>
        </div>
        <a href={mapLink(selected, trip)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-md bg-(--paper) px-3 text-sm font-bold text-(--indigo)">
          <Icon name="route" size={16} /> {text.workspace.mapLookup}
        </a>
      </div>
      <div
        className="map-transform-surface"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
        }}
      >
        <img className="map-art object-cover" src={terhalAssets.map} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />
        <svg className="map-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline className="active-route" points={route} />
        </svg>
        {trip.source === "sample" && <div className="map-labels">
          <span style={{ left: "46%", top: "53%" }}>LE MARAIS</span>
          <span style={{ left: "21%", top: "33%" }}>8TH ARR.</span>
          <span style={{ left: "67%", top: "69%" }}>BASTILLE</span>
          <span style={{ left: "38%", top: "76%" }}>LATIN QUARTER</span>
        </div>}
        {stops.map((spot, index) => (
          <button
            key={spot.id}
            className={`map-marker ${selected.id === spot.id ? "selected" : ""}`}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            onClick={() => onSelect(spot)}
            aria-label={`Stop ${index + 1}: ${spot.name}`}
            aria-pressed={selected.id === spot.id}
          >
            <span>{index + 1}</span>
            {selected.id === spot.id && <b>{spot.name}</b>}
          </button>
        ))}
      </div>
      <div className="map-controls" aria-label={text.workspace.zoomControls}>
        <button
          onClick={() => updateZoom(zoom + 1)}
          aria-label={text.workspace.zoomIn}
          title={text.workspace.zoomIn}
          disabled={zoom === maxZoom}
        >
          <Icon name="plus" size={16} />
        </button>
        <span aria-live="polite">{zoom}</span>
        <button
          onClick={() => updateZoom(zoom - 1)}
          aria-label={text.workspace.zoomOut}
          title={text.workspace.zoomOut}
          disabled={zoom === minZoom}
        >
          <Icon name="minus" size={16} />
        </button>
      </div>
      <button
        className="map-reset"
        onClick={resetView}
        disabled={zoom === defaultZoom && pan.x === 0 && pan.y === 0}
        aria-label={text.workspace.resetViewLabel}
        title={text.workspace.resetViewLabel}
      >
        <Icon name="map" size={15} />
        <span>{text.workspace.resetView}</span>
      </button>
    </div>
  );
}
