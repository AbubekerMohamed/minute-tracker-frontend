import React from "react";
import { Upload, Download, Trash2, File as FileIcon, ArrowUpRight } from "lucide-react";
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  append?: (val: any) => void;
};

const DocumentsPanel: React.FC<Props> = ({
  fields,
  watch,
  setValue,
  isAdmin,
  remove,
  append,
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
          const attachments = (watch(`documents.${i}.attachments`) as string[]) || [];
          attachments.forEach((id) => allIds.add(id));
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
    <div className="space-y-10">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {(fields || []).map((doc, i) => {
          const title = watch(`documents.${i}.title`) || "";
          const description = watch(`documents.${i}.description`) || "";
          const attachments = (watch(`documents.${i}.attachments`) as string[]) || [];

          return (
            <div
              key={doc.id}
              className="group bg-[var(--theme-surface)] dark:bg-gray-900 rounded-[2.5rem] border border-gray-100 dark:border-gray-800 overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-amber-500/5 hover:-translate-y-1 flex flex-col h-full"
            >
              <div className="p-8 flex-1 flex flex-col">
                <div className="flex items-start justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500 dark:bg-amber-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/20">
                    <FileIcon size={24} />
                  </div>
                  {isAdmin && remove && (
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      className="p-3 text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all"
                      title="Remove category"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}
                </div>

                <div className="space-y-4 mb-8">
                  <input
                    type="text"
                    placeholder="Document Category Name..."
                    value={title}
                    onChange={(e) =>
                      isAdmin && setValue(`documents.${i}.title`, e.target.value)
                    }
                    className="w-full bg-transparent border-none focus:ring-0 text-xl font-black text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600 p-0"
                    readOnly={!isAdmin}
                  />
                  <textarea
                    placeholder="Add specific instructions or requirements for this document type..."
                    value={description}
                    onChange={(e) =>
                      isAdmin && setValue(`documents.${i}.description`, e.target.value)
                    }
                    className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold text-gray-400 dark:text-gray-500 placeholder-gray-200 dark:placeholder-gray-700 p-0 resize-none min-h-[60px]"
                    readOnly={!isAdmin}
                  />
                </div>

                <div className="space-y-3 mt-auto">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-1 h-3 bg-amber-500 rounded-full"></div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      Linked Assets ({attachments.length})
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    {attachments.map((fid, idx) => (
                      <div
                        key={fid}
                        className="flex items-center justify-between p-3 bg-[#FAF9F5]/50 dark:bg-gray-800/40 rounded-2xl border border-gray-100/50 dark:border-gray-700/30 group/file transition-all hover:bg-[var(--theme-surface)] dark:hover:bg-gray-800 hover:shadow-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileIcon size={14} className="text-amber-500 flex-shrink-0" />
                          <span className="text-xs font-bold text-gray-700 dark:text-gray-300 truncate">
                            {fileNameById[fid] || `Attachment ${idx + 1}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover/file:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const downloadUrl = getDocumentFileDownloadUrl(fid);
                                window.open(downloadUrl, "_blank");
                              } catch {
                                toast.error("Failed to download");
                              }
                            }}
                            className="p-1.5 text-gray-400 hover:text-amber-600"
                          >
                            <Download size={14} />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                const docId = watch(`documents.${i}.id`);
                                try {
                                  if (docId) {
                                    await authFetch(`/api/documents/${docId}/attachments/${fid}`, { method: "DELETE" });
                                  }
                                  const current = (attachments || []).filter(x => x !== fid);
                                  setValue(`documents.${i}.attachments`, current);
                                  toast.success("File detached");
                                } catch {
                                  toast.error("Failed to remove file");
                                }
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-500"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isAdmin && (
                    <label className="flex items-center justify-center p-4 border-2 border-dashed border-gray-200 dark:border-gray-700/50 rounded-[1.5rem] hover:border-amber-500/50 hover:bg-amber-50/10 dark:hover:bg-amber-900/10 transition-all cursor-pointer group mt-4">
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
                            const current = (watch(`documents.${i}.attachments`) as string[]) || [];
                            const next = Array.from(new Set([...current, ...uploadedIds]));
                            setValue(`documents.${i}.attachments`, next);
                            
                            // Re-fetch metadata
                            const metas = await getDocumentFilesMetadata(uploadedIds);
                            const map: Record<string, string> = {};
                            metas.forEach(m => map[m.id] = m.name);
                            setFileNameById(prev => ({ ...prev, ...map }));
                            
                            toast.success(`${uploadedIds.length} file(s) added`);
                          } catch {
                            toast.error("Upload failed");
                          }
                        }}
                      />
                      <div className="flex items-center gap-3 text-[10px] font-black text-gray-400 uppercase tracking-widest group-hover:text-amber-600">
                        <Upload size={14} className="group-hover:-translate-y-0.5 transition-transform" />
                        Link Digital Assets
                      </div>
                    </label>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isAdmin && append && (
          <button
            type="button"
            onClick={() => append({ title: "", description: "", attachments: [] })}
            className="group h-full min-h-[360px] rounded-[2.5rem] border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center gap-6 transition-all hover:border-amber-500/50 hover:bg-amber-50/10 dark:hover:bg-amber-900/10 hover:shadow-2xl hover:shadow-amber-500/5 active:scale-95"
          >
            <div className="w-20 h-20 rounded-[1.8rem] bg-[#FAF9F5] dark:bg-gray-800 text-gray-400 flex items-center justify-center transition-all group-hover:bg-amber-500 group-hover:text-white group-hover:shadow-2xl group-hover:shadow-amber-500/30">
              <Upload className="w-10 h-10" />
            </div>
            <div className="text-center">
              <span className="text-sm font-black text-gray-900 dark:text-white block mb-1">Target New Document Requirement</span>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Formalize documentation process</span>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};

export default DocumentsPanel;
