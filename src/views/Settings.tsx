import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [language, setLanguage] = useState(
    localStorage.getItem("language") || i18n.language || "en"
  );
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    i18n.changeLanguage(language);
    localStorage.setItem("language", language);
  }, [language, i18n]);

  return (
    <div className="max-w-5xl mx-auto  rounded-xl shadow-lg p-6 md:p-8 mt-10 border ">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        {t("Settings")}
      </h2>
      <p className="text-gray-600 dark:text-gray-300 mb-6">
        {t("Customize your preferences and manage account settings.")}
      </p>

      <div className="space-y-6">
        {/* Profile Section */}
        <section className="border-b flex items-center justify-between border-gray-200 dark:border-gray-700 pb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-1">
              {t("Profile")}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {t("Update your name, email, and avatar.")}
            </p>
          </div>
          <button
            onClick={() => navigate("/profile")}
            className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-opacity-50"
          >
            {t("Edit Profile")}
          </button>
        </section>

        {/* Language Selection */}
        <section className="border-b border-gray-200 dark:border-gray-700 pb-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-1">
            {t("Language")}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            {t("Choose the language for the application interface.")}
          </p>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full md:w-1/2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="en">{t("English")}</option>
            <option value="am">{t("Amharic")}</option>
          </select>
        </section>

        {/* Theme Toggle */}
        <section className="pb-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-1">
            {t("Appearance")}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {t("Switch between light and dark themes.")}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-gray-700 dark:text-gray-300">
              {t("Dark Mode")}
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={darkMode}
                onChange={() => setDarkMode(!darkMode)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-300 dark:peer-focus:ring-teal-800 rounded-full transition-colors peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>
        </section>
      </div>
    </div>
  );
};
