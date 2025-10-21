import React from "react";

// Core viewer
import { SpecialZoomLevel, Viewer, Worker } from "@react-pdf-viewer/core";

// Default layout plugin
import { defaultLayoutPlugin } from "@react-pdf-viewer/default-layout";

// Import styles
import "@react-pdf-viewer/core/lib/styles/index.css";
import "@react-pdf-viewer/default-layout/lib/styles/index.css";

const PdfViewerPage: React.FC = () => {
  // Create plugin instance
  const defaultLayoutPluginInstance = defaultLayoutPlugin();
  const fileUrl =
    "https://backend.zamzambank.local/v1/storage/buckets/attachments/files/68f78af8002fb4db70fb/view?project=minute-tracker&mode=admin";
  return (
    <div className="flex justify-center items-center w-full h-screen bg-gray-50 dark:bg-gray-800">
      <div className="w-full md:w-4/5 h-[90vh] -mt-4 shadow-lg border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
        <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js">
          <Viewer
            fileUrl={fileUrl}
            defaultScale={SpecialZoomLevel.PageFit}
            plugins={[defaultLayoutPluginInstance]}
          />
        </Worker>
      </div>
    </div>
  );
};

export default PdfViewerPage;
