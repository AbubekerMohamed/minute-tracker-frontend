import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">
            {t("Customize your preferences and manage account settings.")}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden transition-all duration-300 hover:shadow-2xl">
          <div className="p-1 bg-gradient-to-r from-teal-500 to-teal-600"></div>

          <div className="p-6 sm:p-8">
            <div className="space-y-8">
              {/* Profile Section */}
              <section className="border-b border-gray-200 dark:border-gray-700 pb-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-1">
                      {t("Profile")}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      {t("Update your name, email, and avatar.")}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("/profile")}
                    className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium transition-all duration-300 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-opacity-50"
                  >
                    {t("Edit Profile")}
                  </button>
                </div>
              </section>

              {/* Language Selection */}
              <section className="border-b border-gray-200 dark:border-gray-700 pb-6">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-3">
                  {t("Language")}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  {t("Choose the language for the application interface.")}
                </p>
                <div className="relative max-w-md">
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 rounded-xl py-3 pl-4 pr-10 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent appearance-none transition-all duration-300"
                  >
                    <option
                      value="en"
                      className="dark:bg-gray-700 dark:text-gray-100"
                    >
                      {t("English")}
                    </option>
                    <option
                      value="am"
                      className="dark:bg-gray-700 dark:text-gray-100"
                    >
                      {t("Amharic")}
                    </option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
                    <svg
                      className="h-5 w-5"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
              </section>

              {/* Theme Toggle */}
              <section className="pb-2">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-3">
                  {t("Appearance")}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-5">
                  {t("Switch between light and dark themes.")}
                </p>

                <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                  <div className="flex items-center">
                    <div className="p-2 bg-teal-100 dark:bg-teal-900/30 rounded-lg mr-4">
                      {darkMode ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-6 w-6 text-teal-600 dark:text-teal-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                          />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-6 w-6 text-yellow-500"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                          />
                        </svg>
                      )}
                    </div>
                    <div>
                      <span className="block font-medium text-gray-800 dark:text-gray-100">
                        {darkMode ? t("Dark Mode") : t("Light Mode")}
                      </span>
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {darkMode
                          ? t("Currently using dark theme")
                          : t("Currently using light theme")}
                      </span>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={darkMode}
                      onChange={toggleDarkMode}
                      className="sr-only peer"
                    />
                    <div className="w-14 h-8 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-300 dark:peer-focus:ring-teal-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-7 after:w-7 after:transition-all peer-checked:bg-teal-600"></div>
                  </label>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
