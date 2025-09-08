<<<<<<< HEAD
import React, { useState, useRef, useEffect } from "react";
import { Upload, File, Download, Trash2 } from "lucide-react";
=======
import React, { useState, useRef } from "react";
import { Upload, X, File, Download, Trash2 } from "lucide-react";
>>>>>>> ebe13de79b57675e00e7864a406f136c833d7501
import {
  uploadFile,
  deleteFile,
  getFileDownloadUrl,
  UploadedFile,
} from "../../services/appwrite";
<<<<<<< HEAD
import { getFilesMetadata } from "../../services/appwrite";
import toast from "react-hot-toast";
import { authFetch } from "../../services/api";
=======
import toast from "react-hot-toast";
>>>>>>> ebe13de79b57675e00e7864a406f136c833d7501

interface FileUploadProps {
  files: string[]; // Array of Appwrite file IDs
  onFilesChange: (fileIds: string[]) => void;
  disabled?: boolean;
  maxFiles?: number;
  acceptedTypes?: string[];
  maxSizeInMB?: number;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  files,
  onFilesChange,
  disabled = false,
  maxFiles = 10,
  acceptedTypes = ["*"],
  maxSizeInMB = 10,
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

<<<<<<< HEAD
  useEffect(() => {
    // Load metadata for existing file IDs
    (async () => {
      if (!files || files.length === 0) return;
      try {
        const metas = await getFilesMetadata(files);
        setUploadedFiles(metas);
      } catch (e) {
        console.log("Error fetching file metadata:", e);
        // ignore metadata errors; UI will show generic names
      }
    })();
  }, [files]);

=======
>>>>>>> ebe13de79b57675e00e7864a406f136c833d7501
  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFiles = Array.from(event.target.files || []);

    if (selectedFiles.length === 0) return;

    // Validate file count
    if (files.length + selectedFiles.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed`);
      return;
    }

    // Validate file types and sizes
    for (const file of selectedFiles) {
      if (acceptedTypes[0] !== "*" && !acceptedTypes.includes(file.type)) {
        toast.error(`File type ${file.type} is not allowed`);
        return;
      }

      if (file.size > maxSizeInMB * 1024 * 1024) {
        toast.error(
          `File ${file.name} is too large. Maximum size is ${maxSizeInMB}MB`
        );
        return;
      }
    }

    setUploading(true);
    const newFileIds: string[] = [];

    try {
      for (const file of selectedFiles) {
        const uploadedFile = await uploadFile(file);
        newFileIds.push(uploadedFile.id);
        setUploadedFiles((prev) => [...prev, uploadedFile]);
      }

      onFilesChange([...files, ...newFileIds]);
      toast.success(`${selectedFiles.length} file(s) uploaded successfully`);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload files");
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemoveFile = async (fileId: string) => {
    try {
      await deleteFile(fileId);
      const newFiles = files.filter((id) => id !== fileId);
      onFilesChange(newFiles);
      setUploadedFiles((prev) => prev.filter((file) => file.id !== fileId));
      toast.success("File removed successfully");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to remove file");
    }
  };

<<<<<<< HEAD
  const handleDownloadFile = async (fileId: string, fileName: string) => {
    try {
      console.log("Downloading file:", fileId, fileName);
      const downloadUrl = getFileDownloadUrl(fileId);
      const resp = await authFetch(downloadUrl);
      console.log("Download response:", resp);
      if (!resp.ok) throw new Error("Download failed");
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
=======
  const handleDownloadFile = (fileId: string, fileName: string) => {
    try {
      const downloadUrl = getFileDownloadUrl(fileId);
      const link = document.createElement("a");
      link.href = downloadUrl;
>>>>>>> ebe13de79b57675e00e7864a406f136c833d7501
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
<<<<<<< HEAD
      window.URL.revokeObjectURL(url);
=======
>>>>>>> ebe13de79b57675e00e7864a406f136c833d7501
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download file");
    }
  };

  return (
    <div className="space-y-3">
      {/* Upload Area */}
      <div
        className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors ${
          disabled || uploading
            ? "border-gray-300 bg-gray-50 cursor-not-allowed"
            : "border-teal-300 bg-teal-50 hover:bg-teal-100 cursor-pointer"
        }`}
        onClick={() => !disabled && !uploading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(",")}
          onChange={handleFileSelect}
          disabled={disabled || uploading}
          className="hidden"
        />

        {uploading ? (
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mb-2"></div>
            <p className="text-sm text-gray-600">Uploading files...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <Upload className="h-8 w-8 text-teal-600 mb-2" />
            <p className="text-sm text-gray-600">
              Click to upload files or drag and drop
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Max {maxFiles} files, {maxSizeInMB}MB each
            </p>
          </div>
        )}
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">Attached Files</h4>
          <div className="space-y-2">
            {files.map((fileId, index) => {
              const file = uploadedFiles.find((f) => f.id === fileId);
              return (
                <div
                  key={fileId}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
                >
                  <div className="flex items-center space-x-3">
                    <File className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {file?.name || `File ${index + 1}`}
                      </p>
                      {file && (
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadFile(
                          fileId,
                          file?.name || `file-${index + 1}`
                        )
                      }
                      className="p-1 text-gray-500 hover:text-teal-600 transition-colors"
                      title="Download"
                    >
                      <Download className="h-4 w-4" />
                    </button>

                    {!disabled && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(fileId)}
                        className="p-1 text-gray-500 hover:text-red-600 transition-colors"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
