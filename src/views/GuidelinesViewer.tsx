import React from "react";
import { useTranslation } from "react-i18next";
import MarkdownViewer from "../components/Common/MarkdownViewer";
const MarkdownViewerPage: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-[var(--theme-surface)] rounded-lg shadow-md overflow-hidden">
        <div className="bg-[#FAF9F5] px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-semibold text-gray-800">
            {t("User Guidelines")}
          </h1>
        </div>
        <div className="max-h-screen overflow-y-auto">
          <MarkdownViewer filePath="/guidlines.md" />
        </div>
      </div>
    </div>
  );
};

export default MarkdownViewerPage;
