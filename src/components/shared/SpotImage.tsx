import { useEffect, useState, type CSSProperties } from "react";
import { terhalAssets } from "@/assets/terhalAssets";
import { Icon } from "@/components/ui/Icon";
import { layerData } from "@/features/destinations/catalog";
import { useJourney } from "@/hooks/useJourney";
import { useLanguage } from "@/hooks/useLanguage";
import { loadSpotPhotos, photoWidth, spotPhotosAtHand, type SpotPhoto } from "@/services/photos";
import type { Spot } from "@/types/journey";

/**
 * The place itself where a photograph of it can be found, and the layer's
 * artwork where it cannot. The artwork is what is drawn while the lookup is in
 * the air, so a card never waits on a photograph to be readable.
 *
 * `box` says how much of the screen it fills, which is how wide a photograph
 * is asked for: the card is 132 pixels across and the page 1252, and they
 * should not be loading the same picture. A page opened from a card starts
 * from the card's smaller one and sharpens when its own arrives.
 *
 * `photos` is off where the picture is a thumbnail: both sources ask for the
 * photographer to be named beside their photograph, and a name no one can read
 * is not naming them. It also keeps a list of twelve stops from asking after
 * twelve photographs nobody is looking at.
 */
export function SpotImage(
  { spot, position, photos = true, box = "card" }: {
    spot: Spot;
    position?: string;
    photos?: boolean;
    box?: "card" | "hero";
  },
) {
  const { trip } = useJourney();
  const { language, text } = useLanguage();
  const [width] = useState(() => photoWidth(box));
  const [known, setKnown] = useState(() => (photos ? spotPhotosAtHand(spot, language, width) : undefined));
  const [second, setSecond] = useState(false);
  const [sampleBroken, setSampleBroken] = useState(false);
  // What is on the screen right now, which lags behind what is known while a
  // sharper photograph loads.
  const [shown, setShown] = useState<SpotPhoto | undefined>(() => known?.photo);
  // A photograph already at hand is drawn with the page and has nothing to
  // fade in from; one that arrives later replaces artwork, and a picture
  // appearing out of nowhere reads as a jolt.
  const [awaited] = useState(() => !known?.photo);

  useEffect(() => {
    if (!photos) return;
    let reading = true;
    const held = spotPhotosAtHand(spot, language, width);
    setKnown(held);
    setShown(held?.photo);
    setSecond(false);
    loadSpotPhotos(spot, trip.city, language, width).then((result) => {
      // What came back at this width, unless it is nothing and something
      // wider is already at hand.
      if (reading) setKnown(result.photo ? result : spotPhotosAtHand(spot, language, width) ?? result);
    });
    return () => {
      reading = false;
    };
  }, [spot, trip.city, language, photos, width]);

  // Google hands out addresses that are signed and can expire between being
  // found and being loaded. The other source's photograph came back with it,
  // so the card changes to that rather than falling all the way to artwork.
  const want = second ? known?.alternate : known?.photo ?? known?.alternate;

  useEffect(() => {
    if (!want) {
      setShown(undefined);
      return;
    }
    if (!shown) {
      // Nothing is on the screen but artwork: put it up and let it load.
      setShown(want);
      return;
    }
    if (shown.url === want.url) return;
    // Something is already being read. Changing the address of a picture that
    // is on the screen empties it until the new one has arrived, so the new
    // one is fetched first and swapped in whole.
    let reading = true;
    const ahead = new Image();
    ahead.onload = () => {
      if (reading) setShown(want);
    };
    ahead.onerror = () => {
      if (reading) setSecond(true);
    };
    ahead.src = want.url;
    return () => {
      reading = false;
    };
  }, [want, shown]);

  const style = position ? { objectPosition: position } : undefined;

  if (shown) {
    return (
      <>
        <img
          className={awaited ? "photo-in" : undefined}
          src={shown.url}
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
            {shown.creditUrl
              ? <a href={shown.creditUrl} target="_blank" rel="noreferrer">{shown.credit}</a>
              : shown.credit}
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
