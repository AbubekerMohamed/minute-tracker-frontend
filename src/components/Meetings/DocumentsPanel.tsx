import React from "react";
import { Upload, Download, Trash2, File as FileIcon } from "lucide-react";
import { authFetch } from "../../services/api";
import toast from "react-hot-toast";
import {
  uploadDocumentFile,
  deleteDocumentFile,
  getDocumentFileDownloadUrl,
  getDocumentFileViewUrl,
  getDocumentFilesMetadata,
} from "../../services/appwrite";
import {
  UseFormWatch,
  UseFormSetValue,
  FieldArrayWithId,
} from "react-hook-form";

type Props = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fields: FieldArrayWithId<any, "documents", "id">[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  watch: UseFormWatch<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setValue: UseFormSetValue<any>;
  isAdmin: boolean;
  remove?: (idx: number) => void;
};

const DocumentsPanel: React.FC<Props> = ({
  fields,
  watch,
  setValue,
  isAdmin,
  remove,
}) => {
  const [fileNameById, setFileNameById] = React.useState<
    Record<string, string>
  >({});

  // Prefetch metadata for all currently listed attachments to display original filenames
  React.useEffect(() => {
    (async () => {
      try {
        const allIds = new Set<string>();
        (fields || []).forEach((_, i) => {
          const att = (watch(`documents.${i}.attachments`) as string[]) || [];
          att.forEach((id) => allIds.add(id));
        });
        const toFetch = Array.from(allIds).filter((id) => !fileNameById[id]);
        if (toFetch.length === 0) return;
        const metas = await getDocumentFilesMetadata(toFetch);
        const map: Record<string, string> = {};
        metas.forEach((m) => (map[m.id] = m.name));
        setFileNameById((prev) => ({ ...prev, ...map }));
      } catch {
        // ignore
      }
    })();
  }, [fields, watch, fileNameById]);

  return (
    <div>
      {(fields || []).map((d, i) => (
        <div
          key={d.id || i}
          className="bg-white dark:bg-gray-800 p-3 border rounded"
        >
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Document title"
              value={(watch(`documents.${i}.title`) as string) || ""}
              onChange={(e) =>
                isAdmin && setValue(`documents.${i}.title`, e.target.value)
              }
              className="flex-1 border rounded px-2 py-1 dark:bg-gray-700 dark:text-gray-300"
              readOnly={!isAdmin}
            />
            {isAdmin ? (
              <button
                type="button"
                onClick={() => remove && remove(i)}
                className="text-red-500 dark:text-red-500"
              >
                Remove
              </button>
            ) : null}
          </div>
          <div className="mt-2">
            <textarea
              value={(watch(`documents.${i}.description`) as string) || ""}
              onChange={(e) =>
                isAdmin &&
                setValue(`documents.${i}.description`, e.target.value)
              }
              placeholder="Description"
              className="w-full border rounded px-2 py-1 dark:bg-gray-700 dark:text-gray-300"
              readOnly={!isAdmin}
            />
          </div>

          {/* Attachments (upload/delete in edit form) */}
          <div className="mt-3 space-y-2">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Attachments
            </div>
            {Array.isArray(watch(`documents.${i}.attachments`)) &&
              (watch(`documents.${i}.attachments`) as string[]).length > 0 && (
                <div className="space-y-2">
                  {(watch(`documents.${i}.attachments`) as string[]).map(
                    (fid: string, idx: number) => (
                      <div
                        key={fid}
                        className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded border"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileIcon className="h-4 w-4 text-gray-500" />
                          <div className="text-xs text-gray-700 dark:text-gray-200 truncate">
                            {fileNameById[fid] || `Attachment ${idx + 1}`}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const downloadUrl =
                                  getDocumentFileDownloadUrl(fid);
                                let resp = await authFetch(downloadUrl);
                                if (!resp.ok) {
                                  const viewUrl = getDocumentFileViewUrl(fid);
                                  resp = await authFetch(viewUrl);
                                }
                                if (!resp.ok)
                                  throw new Error("Download failed");
                                const blob = await resp.blob();
                                const blobUrl =
                                  window.URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = blobUrl;
                                try {
                                  const metas = await getDocumentFilesMetadata([
                                    fid,
                                  ]);
                                  const fname = metas && metas[0]?.name;
                                  a.download = fname || `attachment-${idx + 1}`;
                                } catch {
                                  a.download = `attachment-${idx + 1}`;
                                }
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                window.URL.revokeObjectURL(blobUrl);
                              } catch {
                                toast.error("Failed to download file");
                              }
                            }}
                            className="p-1 text-gray-600 hover:text-teal-700 dark:text-gray-300 dark:hover:text-teal-300"
                            title="Download"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          {isAdmin &&
                            (watch(`documents.${i}.id`) as string) && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const docId = watch(
                                    `documents.${i}.id`
                                  ) as string;
                                  try {
                                    const res = await authFetch(
                                      `/api/documents/${docId}/attachments/${fid}`,
                                      { method: "DELETE" }
                                    );
                                    if (!res.ok)
                                      throw new Error("Detach failed");
                                    const current = (
                                      (watch(
                                        `documents.${i}.attachments`
                                      ) as string[]) || []
                                    ).filter((x) => x !== fid);
                                    setValue(
                                      `documents.${i}.attachments`,
                                      current
                                    );
                                    toast.success("Attachment removed");
                                  } catch {
                                    // If backend detach failed, best-effort delete staged file
                                    try {
                                      await deleteDocumentFile(fid);
                                      const current = (
                                        (watch(
                                          `documents.${i}.attachments`
                                        ) as string[]) || []
                                      ).filter((x) => x !== fid);
                                      setValue(
                                        `documents.${i}.attachments`,
                                        current
                                      );
                                      toast.success("Attachment removed");
                                    } catch {
                                      toast.error(
                                        "Failed to remove attachment"
                                      );
                                    }
                                  }
                                }}
                                className="p-1 text-gray-600 hover:text-red-600 dark:text-gray-300 dark:hover:text-red-400"
                                title="Remove"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

            {isAdmin && (
              <label className="inline-flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 cursor-pointer">
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    if (!files.length) return;
                    try {
                      const uploadedIds: string[] = [];
                      for (const f of files) {
                        const up = await uploadDocumentFile(f);
                        uploadedIds.push(up.id);
                      }
                      const current =
                        (watch(`documents.${i}.attachments`) as string[]) || [];
                      setValue(
                        `documents.${i}.attachments`,
                        Array.from(
                          new Set([...(current || []), ...uploadedIds])
                        )
                      );
                      // Fetch and cache names for newly uploaded ids
                      try {
                        const metas = await getDocumentFilesMetadata(
                          uploadedIds
                        );
                        const map: Record<string, string> = {};
                        metas.forEach((m) => (map[m.id] = m.name));
                        setFileNameById((prev) => ({ ...prev, ...map }));
                      } catch {
                        // ignore
                      }
                      toast.success(
                        `${uploadedIds.length} attachment(s) added`
                      );
                      (e.target as HTMLInputElement).value = "";
                    } catch {
                      toast.error("Failed to add attachments");
                    }
                  }}
                />
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 hover:bg-amber-200">
                  <Upload className="h-3 w-3" /> Add attachment
                </span>
              </label>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default DocumentsPanel;
