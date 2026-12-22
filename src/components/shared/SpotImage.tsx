import { useState, type CSSProperties } from "react";
import { terhalAssets } from "@/assets/terhalAssets";
import { Icon } from "@/components/ui/Icon";
import { layerData } from "@/features/destinations/catalog";
import { useJourney } from "@/hooks/useJourney";
import type { Layer } from "@/types/journey";

/** The Paris photo only fits the sample trip; otherwise show layer artwork. */
export function SpotImage({ layer, position }: { layer: Layer; position?: string }) {
  const { trip } = useJourney();
  const [failed, setFailed] = useState(false);
  if (trip.source === "sample" && !failed) {
    return <img src={terhalAssets.paris} alt="" onError={() => setFailed(true)} style={position ? { objectPosition: position } : undefined} />;
  }
  return (
    <div className="spot-art" style={{ "--art": layerData[layer].color } as CSSProperties} aria-hidden="true">
      <Icon name={layerData[layer].icon} size={34} />
    </div>
  );
}
