import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
// Quill CSS for ReactQuill
import "react-quill-new/dist/quill.snow.css";
import { AuthProvider } from "./hooks/useAuth";
import Router from "./Router";
import { Toaster } from "react-hot-toast";
import "./i18n";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import { TourProvider } from "./contexts/TourContext";
import { ViewModeProvider } from "./contexts/ViewModeContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <AuthProvider>
        <ViewModeProvider>
          <TourProvider>
            <Router />
            <Toaster />
          </TourProvider>
        </ViewModeProvider>
      </AuthProvider>
    </I18nextProvider>
  </StrictMode>,
);
