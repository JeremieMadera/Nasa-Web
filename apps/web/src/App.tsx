import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { AstronomyPage } from "./pages/AstronomyPage";
import { SolarSystemPage } from "./pages/SolarSystemPage";
import { MarsPage } from "./pages/MarsPage";
import { AsteroidsPage } from "./pages/AsteroidsPage";
import { ComingSoonPage, NotFoundPage } from "./pages/ComingSoonPage";
import { MODULES } from "./lib/modules";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="astronomia" element={<AstronomyPage />} />
        <Route path="sistema-solar" element={<SolarSystemPage />} />
        <Route path="marte" element={<MarsPage />} />
        <Route path="asteroides" element={<AsteroidsPage />} />
        {MODULES.filter((m) => !["/astronomia", "/sistema-solar", "/marte", "/asteroides"].includes(m.path)).map((m) => (
          <Route key={m.path} path={m.path.slice(1)} element={<ComingSoonPage module={m} />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
