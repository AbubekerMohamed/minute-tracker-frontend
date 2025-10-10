import React from "react";
import { useTranslation } from "react-i18next";
import { FileQuestion, ArrowLeft } from "lucide-react";

interface NotFoundProps {
  onNavigate?: (view: string) => void;
}

export const NotFound: React.FC<NotFoundProps> = ({ onNavigate }) => {
  const handleBack = () => {
    if (onNavigate) {
      onNavigate("dashboard");
    } else {
      window.location.href = "/dashboard";
    }
  };
  const { t } = useTranslation();
  return (
    <div className="min-h-96 flex items-center justify-center">
      <div className="text-center">
        <FileQuestion className="h-24 w-24 text-gray-300 mx-auto mb-6 dark:text-gray-300" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {t("Page Not Found")}
        </h2>
        <p className="text-gray-600 mb-6 dark:text-gray-300">
          {t(
            "The page you're looking for doesn't exist or you don't have permission to access it."
          )}
        </p>
        <button
          onClick={handleBack}
          className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors mx-auto dark:bg-teal-900 dark:text-white dark:hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t("Back to Dashboard")}</span>
        </button>
      </div>
    </div>
  );
};
