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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
  return `/api/files/${fileId}/view`;
};

export const getFileDownloadUrl = (fileId: string): string => {
  return `/api/files/${fileId}/download`;
};

export const getAvatarUrl = (
  avatar: string | undefined | null
): string | undefined => {
  if (!avatar) return undefined;
  if (avatar.startsWith("http")) return avatar;
  const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT as string | undefined;
  const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID as
    | string
    | undefined;
  const bucketId =
    (import.meta.env.VITE_APPWRITE_BUCKET_ID as string | undefined) ||
    "action-item-attachments";
  if (!endpoint || !projectId) return avatar;
  return `${endpoint}/storage/buckets/${bucketId}/files/${avatar}/view?project=${projectId}`;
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
};

// Document-specific helpers (separate bucket endpoints)
export const uploadDocumentFile = async (file: File): Promise<UploadedFile> => {
  const form = new FormData();
  form.append("file", file);
  const response = await authFetch("/api/files/documents/upload", {
    method: "POST",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body: form as any,
    headers: {},
  });
  if (!response.ok) throw new Error("Failed to upload document file");
  return (await response.json()) as UploadedFile;
};

export const deleteDocumentFile = async (fileId: string): Promise<void> => {
  const response = await authFetch(`/api/files/documents/${fileId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete document file");
};

export const getDocumentFileDownloadUrl = (fileId: string): string => {
  return `/api/files/documents/${fileId}/download`;
};

export const getDocumentFileViewUrl = (fileId: string): string => {
  return `/api/files/documents/${fileId}/view`;
};

export const getDocumentFilesMetadata = async (
  fileIds: string[]
): Promise<UploadedFile[]> => {
  const results = await Promise.allSettled(
    fileIds.map((id) =>
      authFetch(`/api/files/documents/${id}`, { method: "GET" }).then((r) =>
        r.ok ? r.json() : Promise.reject()
      )
    )
  );
  return results
    .filter(
      (r): r is PromiseFulfilledResult<UploadedFile> => r.status === "fulfilled"
    )
    .map((r) => r.value);
};
