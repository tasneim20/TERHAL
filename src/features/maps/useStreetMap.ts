import L from "leaflet";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Spot } from "@/types/journey";

/** The route reads as one line whatever layer is open, so it keeps its own colour. */
const ROUTE_COLOR = "#8C1D18";

const MIN_ZOOM = 3;
const MAX_ZOOM = 18;

/**
 * Room around the framed stops: for the controls at the top, and for the stop
 * card over the lower part. Measured against the map, so a short map on a
 * phone is not left with no room for the stops themselves.
 */
function framePadding(map: L.Map) {
  const { x, y } = map.getSize();
  const side = Math.min(70, x * 0.15);
  return {
    paddingTopLeft: [side, Math.min(70, Math.max(56, y * 0.12))] as L.PointTuple,
    paddingBottomRight: [side, Math.min(190, y * 0.3)] as L.PointTuple,
  };
}

function markerIcon(number: number, color: string, selected: boolean, name: string) {
  return L.divIcon({
    className: "",
    html: `<span class="map-marker ${selected ? "selected" : ""}" style="--layer:${color}">
      <span class="pin"><i>${number}</i></span>${selected ? `<b dir="auto">${name.replace(/</g, "&lt;")}</b>` : ""}
    </span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
  });
}

/**
 * A street map of the trip's stops. Leaflet owns the DOM inside the holder,
 * so everything here runs in effects rather than in the render.
 */
export function useStreetMap({
  holder,
  stops,
  selected,
  onSelect,
  color,
  dir,
}: {
  holder: RefObject<HTMLDivElement | null>;
  stops: Spot[];
  selected: Spot;
  onSelect: (spot: Spot) => void;
  color: string;
  dir: "ltr" | "rtl";
}) {
  const map = useRef<L.Map>(null);
  const drawn = useRef<L.LayerGroup>(null);
  const [zoom, setZoom] = useState(13);
  const [framed, setFramed] = useState(true);

  const bounds = useCallback(
    () => (stops.length ? L.latLngBounds(stops.map(({ lat, lng }) => [lat, lng])) : undefined),
    [stops],
  );

  const frameStops = useCallback(() => {
    const area = bounds();
    if (!map.current || !area) return;
    map.current.fitBounds(area, { ...framePadding(map.current), maxZoom: 16, animate: false });
    setFramed(true);
  }, [bounds]);

  useEffect(() => {
    if (!holder.current || map.current) return;
    const created = L.map(holder.current, {
      zoomControl: false,
      attributionControl: true,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: MAX_ZOOM,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(created);
    created.setView([48.8584, 2.2945], 13);
    created.on("zoomend", () => setZoom(created.getZoom()));
    created.on("movestart", () => setFramed(false));
    map.current = created;
    drawn.current = L.layerGroup().addTo(created);
    setZoom(created.getZoom());
    return () => {
      created.remove();
      map.current = null;
      drawn.current = null;
    };
  }, [holder]);

  // The attribution sits away from the stop card, and follows the reading side.
  useEffect(() => {
    const control = map.current?.attributionControl;
    if (control) control.setPosition(dir === "rtl" ? "bottomleft" : "bottomright");
  }, [dir]);

  // Markers and the route between them, redrawn whenever the stops change.
  useEffect(() => {
    const group = drawn.current;
    if (!group) return;
    group.clearLayers();
    if (stops.length > 1) {
      L.polyline(
        stops.map(({ lat, lng }) => [lat, lng] as L.LatLngTuple),
        { color: ROUTE_COLOR, weight: 3, opacity: 0.9, dashArray: "5 7", lineCap: "round" },
      ).addTo(group);
    }
    stops.forEach((spot, index) => {
      L.marker([spot.lat, spot.lng], {
        icon: markerIcon(index + 1, color, spot.id === selected.id, spot.name),
        zIndexOffset: spot.id === selected.id ? 1000 : 0,
        keyboard: true,
        alt: spot.name,
      })
        .on("click", () => onSelect(spot))
        .addTo(group);
    });
  }, [stops, selected, onSelect, color]);

  const changeZoom = useCallback((step: number) => {
    const current = map.current;
    if (!current) return;
    current.setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.getZoom() + step)));
  }, []);

  return {
    zoom,
    framed,
    frameStops,
    zoomIn: useCallback(() => changeZoom(1), [changeZoom]),
    zoomOut: useCallback(() => changeZoom(-1), [changeZoom]),
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
  };
}
