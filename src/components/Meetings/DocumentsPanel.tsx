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
      <div className="grid grid-cols-1 gap-6">
        {(fields || []).map((doc, i) => {
          const title = watch(`documents.${i}.title`) || "";
          const description = watch(`documents.${i}.description`) || "";
          const attachments = (watch(`documents.${i}.attachments`) as string[]) || [];

          return (
            <div
              key={doc.id}
              className="group bg-[var(--theme-surface)] dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-800 overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 flex flex-col min-h-[320px]"
            >
              <div className="p-6 flex-1 flex flex-col">

                <div className="space-y-3 mb-6 flex-1">
                  <Input
                    placeholder="Document Category Name..."
                    value={title}
                    onChange={(e) =>
                      isAdmin && setValue(`documents.${i}.title`, e.target.value)
                    }
                    variant="borderless"
                    className="text-lg font-bold"
                    readOnly={!isAdmin}
                    style={{ whiteSpace: 'normal', overflowWrap: 'break-word' }}
                  />
                  <Input.TextArea
                    placeholder="Add specific instructions or requirements for this document type..."
                    value={description}
                    onChange={(e) =>
                      isAdmin && setValue(`documents.${i}.description`, e.target.value)
                    }
                    variant="borderless"
                    className="text-sm font-medium resize-none"
                    autoSize={{ minRows: 2, maxRows: 4 }}
                    readOnly={!isAdmin}
                  />
                </div>

                <div className="space-y-3 mt-auto">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-1 h-2 bg-slate-300 dark:bg-slate-600 rounded-full"></div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      Linked Assets ({attachments.length})
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    {attachments.map((fid, idx) => (
                      <div
                        key={fid}
                        className="flex items-center justify-between p-2 bg-[#FAF9F5]/50 dark:bg-gray-800/40 rounded-lg border border-gray-100/50 dark:border-gray-700/30 group/file transition-all hover:bg-[var(--theme-surface)] dark:hover:bg-gray-800"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <FileIcon size={12} className="text-slate-500 flex-shrink-0" />
                          <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                            {fileNameById[fid] || `Attachment ${idx + 1}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover/file:opacity-100 transition-opacity flex-shrink-0">
                          <Button
                            type="text"
                            icon={<Download size={12} />}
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
                              icon={<Trash2 size={12} />}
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
                      icon={<Upload size={12} />}
                      className="mt-3 w-full"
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
                 <div className="flex items-end justify-end mt-2">
                  {isAdmin && remove && (
                    <Button
                      type="text"
                      icon={<Trash2 size={16} />}
                      onClick={() => remove(i)}
                      danger
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isAdmin && append && (
          <Button
            type="dashed"
            icon={<Upload className="w-8 h-8 text-slate-400" />}
            onClick={() => append({ title: "", description: "", attachments: [] })}
            className="min-h-[54px] rounded-lg flex items-center justify-center gap-2 border-dashed border-2"
          >
            <div className="text-center">
              <span className="text-sm font-bold text-gray-900 dark:text-white block ">Target New Document Requirement</span>
              <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wider">Formalize documentation process</span>
            </div>
          </Button>
        )}
      </div>
    </div>
  );
};

export default DocumentsPanel;
