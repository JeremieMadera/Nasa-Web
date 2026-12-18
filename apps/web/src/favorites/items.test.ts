import { describe, expect, it } from "vitest";
import type { Apod, Asteroid, EpicImage, MarsPhoto, Planet } from "@nasa-explorer/shared";
import { apodFavorite, asteroidFavorite, epicFavorite, marsFavorite, planetFavorite } from "./items";

// Same rule the API applies (apps/api/src/routes/favorites.ts): a favorite may only link to our own pages.
const API_HREF = /^\/(astronomia|marte|asteroides|sistema-solar|tierra)(\?[A-Za-z0-9=&%._:-]*)?$/;

const apod: Apod = { date: "2026-12-01", title: "M31", explanation: "", mediaType: "video", url: "https://youtube.com/embed/x", thumbnailUrl: "http://img.youtube.com/t.jpg" };
const photo: MarsPhoto = { id: "NLF_1000", sol: 1000, takenAt: "2023-12-13T09:18:00Z", camera: "NAVCAM_LEFT", cameraName: "Navcam izquierda", imgSrc: "https://mars.nasa.gov/a.png", fullSrc: "https://mars.nasa.gov/a.png", rover: "perseverance" };
const asteroid: Asteroid = { id: "3", name: "2004 LY5", jplUrl: "", hazardous: true, diameterMinM: 1, diameterMaxM: 2, approachAt: "2026-12-17T03:18:00Z", velocityKmS: 1, missDistanceKm: 1, missDistanceLunar: 171.24 };
const planet = { slug: "saturn", name: "Saturno", order: 6 } as Planet;
const epic: EpicImage = { id: "epic_1b_20261215003634", caption: "", date: "2026-12-15T00:31:45Z", imageUrl: "https://epic.gsfc.nasa.gov/a.jpg", thumbUrl: "https://epic.gsfc.nasa.gov/t.jpg", lat: 0, lon: 0 };

describe("favorite builders", () => {
  const all = [apodFavorite(apod), marsFavorite(photo), asteroidFavorite(asteroid), planetFavorite(planet), epicFavorite(epic)];

  it("every link is one the API accepts", () => {
    for (const f of all) expect(f.href).toMatch(API_HREF);
  });

  it("only https images are kept", () => {
    expect(apodFavorite(apod).imageUrl).toBeUndefined(); // the http thumbnail is dropped
    expect(marsFavorite(photo).imageUrl).toBe("https://mars.nasa.gov/a.png");
  });

  it("ids identify the item in its source", () => {
    expect(all.map((f) => [f.type, f.externalId])).toEqual([
      ["APOD", "2026-12-01"],
      ["MARS_PHOTO", "perseverance-NLF_1000"],
      ["ASTEROID", "3"],
      ["PLANET", "saturn"],
      ["EARTH_IMAGE", "epic_1b_20261215003634"],
    ]);
  });

  it("links reopen the same view", () => {
    expect(marsFavorite(photo).href).toBe("/marte?rover=perseverance&sol=1000&camara=NAVCAM_LEFT");
    expect(asteroidFavorite(asteroid).href).toBe("/asteroides?desde=2026-12-17");
    expect(epicFavorite(epic).href).toBe("/tierra?fecha=2026-12-15");
  });
});
