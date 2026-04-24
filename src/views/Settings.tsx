import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FormSheet } from "../components/Common/FormSheet";
import {
  FormGrid,
  FormField,
  MinimalSelect,
  MinimalToggle,
} from "../components/Common/FormFields";

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  // Language state
  const [language, setLanguage] = useState(
    localStorage.getItem("language") || i18n.language || "en"
  );

  // Dark mode state
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    if (saved !== null) return JSON.parse(saved);
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Apply language change
  useEffect(() => {
    i18n.changeLanguage(language);
    localStorage.setItem("language", language);
  }, [language, i18n]);

  // Apply dark mode to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const actions = (
    <>
      <button
        onClick={() => navigate(-1)}
        className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded font-medium hover:opacity-90 transition-opacity text-sm"
      >
        Done
      </button>
    </>
  );

  return (
    <FormSheet title="Settings" actions={actions}>
      <FormGrid>
        <FormField label="Application Language">
          <MinimalSelect
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="en">{t("English")}</option>
            <option value="am">{t("Amharic")}</option>
          </MinimalSelect>
        </FormField>

        <FormField label="Appearance Mode">
          <div className="flex items-center space-x-4">
            <MinimalToggle
              label={darkMode ? t("Dark Mode") : t("Light Mode")}
              checked={darkMode}
              onChange={toggleDarkMode}
            />
          </div>
        </FormField>
      </FormGrid>

      <div className="mt-12 pt-8 border-t border-[var(--border-input)]">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
          Account & Profile
        </h3>
        <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-[var(--border-input)]">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              Profile Information
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Update your personal details and avatar.
            </p>
          </div>
          <button
            onClick={() => navigate("/profile")}
            className="px-4 py-2 text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            {t("Edit Profile")}
          </button>
        </div>
      </div>
    </FormSheet>
  );
};
