import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Globe,
  Moon,
  Sun,
  User,
  ChevronRight,
  Tag as TagIcon,
  Mail,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import { Button, Select, Switch } from "antd";
import { FormSheet } from "../components/Common/FormSheet";
import { FormGrid, FormField } from "../components/Common/FormFields";
import { useFont } from "../contexts/FontContext";
import { TagManager } from "../components/Settings/TagManager";

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { fontFamily, fontSize, setFontFamily, setFontSize } = useFont();
  const { user } = useAuth();
  const [showDigestSection, setShowDigestSection] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);
      if (isSuperAdmin) {
        if (!cancelled) setShowDigestSection(true);
        return;
      }
      try {
        const res = await authFetch("/api/departments/accessible");
        const accessible = res.ok ? await res.json() : [];
        const ids: string[] = Array.isArray(accessible)
          ? accessible.map((d: any) => d.id).filter(Boolean)
          : [];
        const roles = await Promise.all(
          ids.map(async (id) => {
            const r = await authFetch(`/api/departments/${id}/my-role`);
            const body = r.ok ? await r.json().catch(() => null) : null;
            return body?.role as string | undefined;
          }),
        );
        if (!cancelled) setShowDigestSection(roles.some((r) => r === "owner"));
      } catch {
        if (!cancelled) setShowDigestSection(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Language state
  const [language, setLanguage] = useState(
    localStorage.getItem("language") || i18n.language || "en",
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
    <Button type="primary" onClick={() => navigate(-1)}>
      {t("Done")}
    </Button>
  );

  return (
    <FormSheet title={t("Settings")} actions={actions}>
      <div className="max-w-3xl mx-auto py-8">
        {/* ── Appearance ── */}
        <section className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
              {darkMode ? (
                <Moon className="h-5 w-5 text-[var(--color-primary)]" />
              ) : (
                <Sun className="h-5 w-5 text-[var(--color-primary)]" />
              )}
            </div>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
              {t("Appearance")}
            </h2>
          </div>

          <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 p-6 rounded-xl border border-slate-100 dark:border-slate-800">
            <FormGrid>
              <FormField label={t("Appearance Mode")}>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={darkMode}
                    onChange={toggleDarkMode}
                    checkedChildren={t("Dark Mode")}
                    unCheckedChildren={t("Light Mode")}
                  />
                </div>
              </FormField>
              <FormField label={t("Font Family")}>
                <Select
                  value={fontFamily}
                  onChange={(value) => setFontFamily(value as any)}
                  options={[
                    { value: "Inter", label: "Inter" },
                    { value: "Lato", label: "Lato" },
                    { value: "Merriweather", label: "Merriweather" },
                    ...(language === "am"
                      ? [
                          {
                            value: "Noto Serif Ethiopic",
                            label: "Ethiopic Serif",
                          },
                        ]
                      : []),
                  ]}
                />
              </FormField>
              <FormField label={t("Font Size")}>
                <Select
                  value={fontSize}
                  onChange={(value) => setFontSize(value as any)}
                  options={[
                    { value: "small", label: t("Small") },
                    { value: "medium", label: t("Medium") },
                    { value: "large", label: t("Large") },
                  ]}
                />
              </FormField>
            </FormGrid>
          </div>
        </section>

        {/* ── Localisation ── */}
        <section className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
              <Globe className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
              {t("Localisation")}
            </h2>
          </div>

          <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 p-6 rounded-xl border border-slate-100 dark:border-slate-800">
            <FormGrid>
              <FormField label={t("Application Language")}>
                <Select
                  value={language}
                  onChange={(value) => setLanguage(value)}
                  options={[
                    { value: "en", label: t("English") },
                    { value: "am", label: t("Amharic") },
                  ]}
                />
              </FormField>
            </FormGrid>
          </div>
        </section>

        {/* ── Account & Profile ── */}
        <section className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
              <User className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
              {t("Account & Profile")}
            </h2>
          </div>

          <div
            onClick={() => navigate("/profile")}
            className="flex items-center justify-between p-5 bg-[#FAF9F5]/50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800 cursor-pointer hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/[0.02] transition-all group"
          >
            <div>
              <p className="text-[15px] font-semibold text-slate-800 dark:text-white">
                {t("Profile Information")}
              </p>
              <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
                {t("Update your personal details, avatar, and password.")}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-slate-300 dark:text-slate-600 group-hover:text-[var(--color-primary)] transition-colors" />
          </div>
        </section>

        {/* ── Tag Management ── */}
        <section className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
              <TagIcon className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
              Tag Management
            </h2>
          </div>

          <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 p-6 rounded-xl border border-slate-100 dark:border-slate-800">
            <TagManager />
          </div>
        </section>

        {/* ── Digest Emails ── */}
        {showDigestSection && (
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
                <Mail className="h-5 w-5 text-[var(--color-primary)]" />
              </div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
                Digest Emails
              </h2>
            </div>
            <div
              onClick={() => navigate("/digest-emails")}
              className="flex items-center justify-between p-5 bg-[#FAF9F5]/50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800 cursor-pointer hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/[0.02] transition-all group"
            >
              <div>
                <p className="text-[15px] font-semibold text-slate-800 dark:text-white">
                  Configure Digest Emails
                </p>
                <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1">
                  Manage automated KPI email digests for your departments
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-300 dark:text-slate-600 group-hover:text-[var(--color-primary)] transition-colors" />
            </div>
          </section>
        )}
      </div>
    </FormSheet>
  );
};
