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
<<<<<<< HEAD
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
=======
>>>>>>> ebe13de79b57675e00e7864a406f136c833d7501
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
<<<<<<< HEAD
  return `/api/files/${fileId}/view`;
};

export const getFileDownloadUrl = (fileId: string): string => {
  return `/api/files/${fileId}/download`;
};

export const getFileMetadata = async (
  fileId: string
): Promise<UploadedFile> => {
  const response = await authFetch(`/api/files/${fileId}`, { method: "GET" });
  if (!response.ok) throw new Error("Failed to load file metadata");
  return (await response.json()) as UploadedFile;
};

export const getFilesMetadata = async (
  fileIds: string[]
): Promise<UploadedFile[]> => {
  const results = await Promise.allSettled(
    fileIds.map((id) => getFileMetadata(id))
  );
  return results
    .filter(
      (r): r is PromiseFulfilledResult<UploadedFile> => r.status === "fulfilled"
    )
    .map((r) => r.value);
=======
  return `${
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000"
  }/api/files/${fileId}/view`;
};

export const getFileDownloadUrl = (fileId: string): string => {
  return `${
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000"
  }/api/files/${fileId}/download`;
>>>>>>> ebe13de79b57675e00e7864a406f136c833d7501
};
