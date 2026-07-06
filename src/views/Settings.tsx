import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Globe, Moon, Sun, User, ChevronRight } from "lucide-react";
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
    <button
      onClick={() => navigate(-1)}
      className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] font-bold text-[13px] hover:opacity-90 transition-all shadow-sm"
    >
      Done
    </button>
  );

  return (
    <FormSheet title="Settings" actions={actions}>
      <div className="p-8 md:p-10 space-y-10">
        {/* ── Appearance ── */}
        <section>
          <div className="flex items-center gap-2 mb-6 text-[12px] font-black text-slate-400 uppercase tracking-widest">
            {darkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            Appearance
          </div>

          <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 p-6 rounded-[6px] border border-slate-100 dark:border-slate-800">
            <FormGrid>
              <FormField label="Appearance Mode">
                <div className="flex items-center gap-3">
                  <MinimalToggle
                    label={darkMode ? t("Dark Mode") : t("Light Mode")}
                    checked={darkMode}
                    onChange={toggleDarkMode}
                  />
                </div>
              </FormField>
            </FormGrid>
          </div>
        </section>

        {/* ── Localisation ── */}
        <section className="pt-8 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 mb-6 text-[12px] font-black text-slate-400 uppercase tracking-widest">
            <Globe className="h-3.5 w-3.5" />
            Localisation
          </div>

          <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 p-6 rounded-[6px] border border-slate-100 dark:border-slate-800">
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
            </FormGrid>
          </div>
        </section>

        {/* ── Account & Profile ── */}
        <section className="pt-8 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 mb-6 text-[12px] font-black text-slate-400 uppercase tracking-widest">
            <User className="h-3.5 w-3.5" />
            Account & Profile
          </div>

          <div
            onClick={() => navigate("/profile")}
            className="flex items-center justify-between p-5 bg-[#FAF9F5]/50 dark:bg-slate-900/50 rounded-[6px] border border-slate-100 dark:border-slate-800 cursor-pointer hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/[0.02] transition-all group"
          >
            <div>
              <p className="text-[14px] font-bold text-slate-800 dark:text-white">
                Profile Information
              </p>
              <p className="text-[12px] text-slate-400 dark:text-slate-500 mt-1">
                Update your personal details, avatar, and password.
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-slate-300 dark:text-slate-600 group-hover:text-[var(--color-primary)] transition-colors" />
          </div>
        </section>
      </div>
    </FormSheet>
  );
};
