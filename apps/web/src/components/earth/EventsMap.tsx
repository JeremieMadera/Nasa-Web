import { useEffect } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { EarthEvent } from "@nasa-explorer/shared";
import { categoryOf } from "./categories";
import { formatDate } from "../../lib/format";

interface Props {
  events: EarthEvent[];
  focus: string | null;
}

function FlyTo({ event }: { event?: EarthEvent }) {
  const map = useMap();
  useEffect(() => {
    if (!event?.coordinates) return;
    const [lon, lat] = event.coordinates;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo([lat, lon], Math.max(map.getZoom(), 5), { animate: !reduce, duration: 1.2 });
  }, [event, map]);
  return null;
}

export default function EventsMap({ events, focus }: Props) {
  const focused = events.find((e) => e.id === focus);
  return (
    <MapContainer center={[20, 0]} zoom={window.innerWidth < 700 ? 1 : 2} minZoom={1} maxZoom={8} worldCopyJump scrollWheelZoom={false} className="h-full w-full bg-ink" attributionControl>
      {/* NASA Blue Marble from GIBS: no API key, tiles up to zoom 8 */}
      <TileLayer
        url="https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"
        maxNativeZoom={8}
        maxZoom={8}
        attribution='Imágenes: <a href="https://earthdata.nasa.gov/gibs">NASA GIBS</a> · Blue Marble'
      />
      {events.map((e) => {
        if (!e.coordinates) return null;
        const [lon, lat] = e.coordinates;
        const c = categoryOf(e.category);
        const active = e.id === focus;
        return (
          <CircleMarker
            key={e.id}
            center={[lat, lon]}
            radius={active ? 11 : 7}
            pathOptions={{ color: "#FFFFFF", weight: active ? 3 : 2, fillColor: c.color, fillOpacity: 1 }}
          >
            <Popup>
              <strong>{e.title}</strong>
              <br />
              {c.label} · {formatDate(e.date)}
              {e.sourceUrl && (
                <>
                  <br />
                  <a href={e.sourceUrl} target="_blank" rel="noreferrer">Fuente ↗</a>
                </>
              )}
            </Popup>
          </CircleMarker>
        );
      })}
      <FlyTo event={focused} />
    </MapContainer>
  );
}
