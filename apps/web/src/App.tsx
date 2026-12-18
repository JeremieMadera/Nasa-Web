import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { AstronomyPage } from "./pages/AstronomyPage";
import { SolarSystemPage } from "./pages/SolarSystemPage";
import { ComingSoonPage, NotFoundPage } from "./pages/ComingSoonPage";
import { MODULES } from "./lib/modules";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="astronomia" element={<AstronomyPage />} />
        <Route path="sistema-solar" element={<SolarSystemPage />} />
        {MODULES.filter((m) => !["/astronomia", "/sistema-solar"].includes(m.path)).map((m) => (
          <Route key={m.path} path={m.path.slice(1)} element={<ComingSoonPage module={m} />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
