import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { AstronomyPage } from "./pages/AstronomyPage";
import { SolarSystemPage } from "./pages/SolarSystemPage";
import { MarsPage } from "./pages/MarsPage";
import { AsteroidsPage } from "./pages/AsteroidsPage";
import { EarthPage } from "./pages/EarthPage";
import { NotFoundPage } from "./pages/ComingSoonPage";
import { AuthPage } from "./pages/AuthPage";
import { AccountPage } from "./pages/AccountPage";
import { RequireAuth } from "./auth/RequireAuth";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="astronomia" element={<AstronomyPage />} />
        <Route path="sistema-solar" element={<SolarSystemPage />} />
        <Route path="marte" element={<MarsPage />} />
        <Route path="asteroides" element={<AsteroidsPage />} />
        <Route path="tierra" element={<EarthPage />} />
        <Route path="entrar" element={<AuthPage key="login" mode="login" />} />
        <Route path="registro" element={<AuthPage key="register" mode="register" />} />
        <Route path="cuenta" element={<RequireAuth><AccountPage /></RequireAuth>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
