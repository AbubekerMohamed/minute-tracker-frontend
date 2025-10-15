import { useState, useEffect } from "react";

export const useTheme = () => {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    if (saved !== null) return JSON.parse(saved);
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const updateTheme = () => {
      const saved = localStorage.getItem("darkMode");
      if (saved !== null) {
        setIsDark(JSON.parse(saved));
      } else {
        setIsDark(mediaQuery.matches);
      }
    };

    // Listen for changes to the media query
    mediaQuery.addEventListener("change", updateTheme);

    // Listen for changes to localStorage (cross-tab)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "darkMode" && e.newValue !== null) {
        setIsDark(JSON.parse(e.newValue));
      }
    };

    window.addEventListener("storage", handleStorageChange);

    // Listen for DOM changes (same-tab theme changes)
    const observer = new MutationObserver(() => {
      updateTheme();
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      mediaQuery.removeEventListener("change", updateTheme);
      window.removeEventListener("storage", handleStorageChange);
      observer.disconnect();
    };
  }, []);

  return isDark;
};
