import { useEffect, useState, type CSSProperties } from "react";
import { terhalAssets } from "@/assets/terhalAssets";
import { Icon } from "@/components/ui/Icon";
import { layerData } from "@/features/destinations/catalog";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { loadSpotPhotos, spotPhotosAtHand, type SpotPhoto } from "@/services/photos";
import type { Spot } from "@/types/journey";

/**
 * The place itself where a photograph of it can be found, and the layer's
 * artwork where it cannot. The artwork is what is drawn while the lookup is in
 * the air, so a card never waits on a photograph to be readable.
 *
 * `photos` is off where the picture is a thumbnail: both sources ask for the
 * photographer to be named beside their photograph, and a name no one can read
 * is not naming them. It also keeps a list of twelve stops from asking after
 * twelve photographs nobody is looking at.
 */
export function SpotImage(
  { spot, position, photos = true }: { spot: Spot; position?: string; photos?: boolean },
) {
  const { trip } = useJourney();
  const { language, text } = useLanguage();
  // What is already known is drawn on the first frame, with nothing awaited:
  // a trip opened again puts its photographs up with the page.
  const [known, setKnown] = useState(() => (photos ? spotPhotosAtHand(spot, language) : undefined));
  const [second, setSecond] = useState(false);
  const [sampleBroken, setSampleBroken] = useState(false);

  useEffect(() => {
    if (!photos) return;
    let reading = true;
    setKnown(spotPhotosAtHand(spot, language));
    setSecond(false);
    loadSpotPhotos(spot, trip.city, language).then((result) => {
      if (reading) setKnown(result);
    });
    return () => {
      reading = false;
    };
  }, [spot, trip.city, language, photos]);

  // Google hands out addresses that are signed and can expire between being
  // found and being loaded. The other source's photograph came back with it,
  // so the card changes to it rather than falling all the way to artwork.
  const photo: SpotPhoto | undefined = second ? known?.alternate : known?.photo ?? known?.alternate;
  const style = position ? { objectPosition: position } : undefined;

  if (photo) {
    return (
      <>
        <img
          key={photo.url}
          src={photo.url}
          alt={text.workspace.photoOf(spot.name)}
          decoding="async"
          fetchPriority="high"
          onError={() => setSecond(true)}
          style={style}
        />
        {/* The box sits on the reading side of the page, and the name inside it
            reads in its own direction, which is rarely the page's. */}
        <small className="photo-credit">
          <span dir="auto">
            {photo.creditUrl
              ? <a href={photo.creditUrl} target="_blank" rel="noreferrer">{photo.credit}</a>
              : photo.credit}
          </span>
        </small>
      </>
    );
  }
  // The sample trip carries its own picture of Paris, for a first visit with
  // no key configured and nothing yet looked up.
  if (trip.source === "sample" && !sampleBroken) {
    return <img src={terhalAssets.paris} alt="" onError={() => setSampleBroken(true)} style={style} />;
  }
  return (
    <div className="spot-art" style={{ "--art": layerData[spot.layer].color } as CSSProperties} aria-hidden="true">
      <Icon name={layerData[spot.layer].icon} size={34} />
    </div>
  );
}
