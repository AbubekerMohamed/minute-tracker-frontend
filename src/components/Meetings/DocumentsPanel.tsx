import React from "react";
import { Upload, Download, Trash2, File as FileIcon, ArrowUpRight } from "lucide-react";
import { Input, Button } from "antd";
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
              <div className="pr-8 pt-8 pb-8 flex-1 flex flex-col">
                <div className="flex items-start justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500 dark:bg-amber-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/20">
                    <FileIcon size={24} />
                  </div>
                  {isAdmin && remove && (
                    <Button
                      type="text"
                      icon={<Trash2 size={20} />}
                      onClick={() => remove(i)}
                      danger
                    />
                  )}
                </div>

                <div className="space-y-4 mb-8">
                  <Input
                    placeholder="Document Category Name..."
                    value={title}
                    onChange={(e) =>
                      isAdmin && setValue(`documents.${i}.title`, e.target.value)
                    }
                    variant="borderless"
                    className="text-xl font-black"
                    readOnly={!isAdmin}
                  />
                  <Input.TextArea
                    placeholder="Add specific instructions or requirements for this document type..."
                    value={description}
                    onChange={(e) =>
                      isAdmin && setValue(`documents.${i}.description`, e.target.value)
                    }
                    variant="borderless"
                    className="text-sm font-bold resize-none"
                    autoSize={{ minRows: 2 }}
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
                          <Button
                            type="text"
                            icon={<Download size={14} />}
                            onClick={async () => {
                              try {
                                const downloadUrl = getDocumentFileDownloadUrl(fid);
                                window.open(downloadUrl, "_blank");
                              } catch {
                                toast.error("Failed to download");
                              }
                            }}
                          />
                          {isAdmin && (
                            <Button
                              type="text"
                              icon={<Trash2 size={14} />}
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
                              danger
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isAdmin && (
                    <Button
                      type="dashed"
                      icon={<Upload size={14} />}
                      className="mt-4 w-full"
                      onClick={() => {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.multiple = true;
                        input.onchange = async (e) => {
                          const files = Array.from((e.target as HTMLInputElement).files || []);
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
                            
                            const metas = await getDocumentFilesMetadata(uploadedIds);
                            const map: Record<string, string> = {};
                            metas.forEach(m => map[m.id] = m.name);
                            setFileNameById(prev => ({ ...prev, ...map }));
                            
                            toast.success(`${uploadedIds.length} file(s) added`);
                          } catch {
                            toast.error("Upload failed");
                          }
                        };
                        input.click();
                      }}
                    >
                      Link Digital Assets
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isAdmin && append && (
          <Button
            type="dashed"
            icon={<Upload className="w-10 h-10" />}
            onClick={() => append({ title: "", description: "", attachments: [] })}
            className="h-full min-h-[360px] rounded-[2.5rem] flex flex-col items-center justify-center gap-6"
          >
            <div className="text-center">
              <span className="text-sm font-black text-gray-900 dark:text-white block mb-1">Target New Document Requirement</span>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Formalize documentation process</span>
            </div>
          </Button>
        )}
      </div>
    </div>
  );
};

export default DocumentsPanel;
