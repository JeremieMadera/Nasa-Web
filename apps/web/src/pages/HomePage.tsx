import { ModuleGrid } from "../components/ModuleGrid";
import { TonightView } from "../components/tonight/TonightView";
import { NearbyTeaser } from "../components/tonight/NearbyTeaser";

/** Home: what to see in the sky tonight, then what is passing near Earth, then the rest of the site. */
export function HomePage() {
  return (
    <div className="flex flex-col gap-16">
      <TonightView />
      <NearbyTeaser />
      <ModuleGrid title="Explorar más" />
    </div>
  );
}
