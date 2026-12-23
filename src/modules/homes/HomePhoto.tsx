import { useState } from 'react';
import { HouseArt, TreeArt } from '../../components/LandscapeArt';
import { useSkyScene } from '../../core/skyScene';
import type { HomeListing } from '../../core/types';

interface HomePhotoProps {
  home: HomeListing;
  index?: number;
  /** Nur die oberste Karte lädt alle Bilder */
  eager?: boolean;
}

/** Foto aus dem Inserat; ohne Foto (oder wenn es nicht lädt) ein gezeichnetes Porträt */
export function HomePhoto({ home, index = 0, eager = false }: HomePhotoProps) {
  const { resolved } = useSkyScene();
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const source = home.images[index];
  if (source && !broken.has(source)) {
    return (
      <img
        key={source}
        className="home-photo"
        src={source}
        alt={`Bild ${index + 1} von ${home.title}`}
        loading={eager ? 'eager' : 'lazy'}
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setBroken((prev) => new Set(prev).add(source))}
      />
    );
  }
  return (
    <div className="home-photo home-portrait" role="img" aria-label="Kein Foto vorhanden, gezeichnetes Haus">
      <span className="home-portrait-tree"><TreeArt scene={resolved} variant={home.id.length} /></span>
      <span className="home-portrait-house"><HouseArt scene={resolved} open={0} /></span>
      <span className="home-portrait-tree home-portrait-tree-2"><TreeArt scene={resolved} variant={home.id.length + 1} /></span>
      <span className="home-portrait-note">Fotoscheu</span>
    </div>
  );
}
