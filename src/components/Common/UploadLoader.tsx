import { Loader } from "lucide-react";

interface UploadLoaderProps {
  progress?: number;
  message?: string;
}

export const UploadLoader: React.FC<UploadLoaderProps> = ({
  progress = 0,
  message = "Uploading...",
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-2xl flex flex-col items-center gap-4 min-w-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {message}
        </p>
        {progress > 0 && (
          <>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {progress}% complete
            </p>
          </>
        )}
      </div>
    </div>
  );
};
