import { authFetch } from "./api";

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
}

export const uploadFile = async (file: File): Promise<UploadedFile> => {
  const form = new FormData();
  form.append("file", file);
  const response = await authFetch("/api/files/upload", {
    method: "POST",
    body: form as any,
    // content-type will be set automatically by browser for FormData
    headers: {},
  });
  if (!response.ok) throw new Error("Failed to upload file");
  return (await response.json()) as UploadedFile;
};

export const deleteFile = async (fileId: string): Promise<void> => {
  const response = await authFetch(`/api/files/${fileId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete file");
};

export const getFileViewUrl = (fileId: string): string => {
  return `${
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000"
  }/api/files/${fileId}/view`;
};

export const getFileDownloadUrl = (fileId: string): string => {
  return `${
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000"
  }/api/files/${fileId}/download`;
};
