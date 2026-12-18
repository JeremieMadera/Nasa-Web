import type { Apod, Asteroid, EpicImage, FavoriteType, MarsPhoto, NewFavorite, Planet } from "@nasa-explorer/shared";
import { fmt, formatDateTimeUtc, formatDate } from "../lib/format";

/** Turn each kind of thing into what gets saved, with a link back to it on this site. */
const https = (u?: string) => (u && u.startsWith("https://") ? u : undefined);

export const apodFavorite = (a: Apod): NewFavorite => ({
  type: "APOD",
  externalId: a.date,
  title: a.title,
  subtitle: `Imagen del día · ${formatDate(a.date)}`,
  imageUrl: https(a.thumbnailUrl ?? (a.mediaType === "image" ? a.url : undefined)),
  href: `/astronomia?fecha=${a.date}`,
});

export const marsFavorite = (p: MarsPhoto): NewFavorite => ({
  type: "MARS_PHOTO",
  externalId: `${p.rover}-${p.id}`,
  title: `${p.cameraName}, sol ${p.sol}`,
  subtitle: `${p.rover === "curiosity" ? "Curiosity" : "Perseverance"} · ${formatDateTimeUtc(p.takenAt)}`,
  imageUrl: https(p.imgSrc),
  href: `/marte?rover=${p.rover}&sol=${p.sol}&camara=${encodeURIComponent(p.camera)}`,
});

export const asteroidFavorite = (a: Asteroid): NewFavorite => ({
  type: "ASTEROID",
  externalId: a.id,
  title: a.name,
  subtitle: `${a.hazardous ? "Potencialmente peligroso" : "Asteroide"} · pasó a ${fmt(a.missDistanceLunar, 1)} × Luna el ${formatDate(a.approachAt.slice(0, 10))}`,
  href: `/asteroides?desde=${a.approachAt.slice(0, 10)}`,
});

export const planetFavorite = (p: Planet): NewFavorite => ({
  type: "PLANET",
  externalId: p.slug,
  title: p.name,
  subtitle: `Planeta ${String(p.order).padStart(2, "0")} del sistema solar`,
  href: `/sistema-solar?planeta=${p.slug}`,
});

export const epicFavorite = (e: EpicImage): NewFavorite => ({
  type: "EARTH_IMAGE",
  externalId: e.id,
  title: `La Tierra el ${formatDate(e.date.slice(0, 10))}`,
  subtitle: `EPIC · ${formatDateTimeUtc(e.date)}`,
  imageUrl: https(e.thumbUrl),
  href: `/tierra?fecha=${e.date.slice(0, 10)}`,
});

export const TYPE_LABEL: Record<FavoriteType, string> = {
  APOD: "Imagen del día",
  MARS_PHOTO: "Marte",
  ASTEROID: "Asteroides",
  PLANET: "Planetas",
  EARTH_IMAGE: "Tierra",
};
