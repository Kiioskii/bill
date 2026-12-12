import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { BrowserRouter } from "react-router-dom";
import "./i18n.ts";
import { missingEnv } from "./config/env";

const root = createRoot(document.getElementById("root")!);

if (missingEnv.length > 0) {
  // Bez tych zmiennych klient Supabase rzuca wyjątek przy imporcie (biały ekran),
  // dlatego App ładujemy dopiero po sprawdzeniu konfiguracji.
  root.render(
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Błąd konfiguracji</h1>
      <p>Brak zmiennych środowiskowych: {missingEnv.join(", ")}.</p>
      <p>Ustaw je w pliku frontend/.env albo w środowisku i uruchom ponownie.</p>
    </div>
  );
} else {
  import("./App.tsx").then(({ default: App }) => {
    root.render(
      <StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </StrictMode>
    );
  });
}
