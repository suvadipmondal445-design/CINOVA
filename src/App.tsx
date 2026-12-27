import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { DecoderPage } from "./pages/DecoderPage";
import { IntelligencePage } from "./pages/IntelligencePage";
import { AboutPage } from "./pages/AboutPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ResearchProvider } from "./features/intelligence/ResearchContext";
import { RegistryProvider } from "./lib/registry/RegistryContext";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <RegistryProvider>
        <ResearchProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="decoder" element={<DecoderPage />} />
              <Route path="intelligence" element={<IntelligencePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ResearchProvider>
      </RegistryProvider>
    </BrowserRouter>
  );
}
