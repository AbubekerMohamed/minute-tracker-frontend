/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { ChevronDown } from "lucide-react";
import {
  Control,
  UseFormWatch,
  UseFormSetValue,
  FieldArrayWithId,
} from "react-hook-form";
import ReactQuill from "react-quill";
import { Controller } from "react-hook-form";
import { MeetingFormInput } from "./MeetingFormBase";
import { Path } from "react-hook-form";

type Props = {
  fields: FieldArrayWithId<any, "agendas", "id">[];
  control: Control<any>;
  watch: UseFormWatch<any>;
  setValue: UseFormSetValue<any>;
  isAdmin: boolean;
  remove?: (idx: number) => void;
  isOwner: boolean;
};

const AgendasPanel: React.FC<Props> = ({
  fields,
  control,
  watch,
  setValue,
  isAdmin,
  remove,
  isOwner,
}) => {
  const [expandedMap, setExpandedMap] = React.useState<Record<string, boolean>>(
    {}
  );
  const quillModules = {
    toolbar: isAdmin
      ? [
          ["bold", "italic", "underline", "strike"],
          [{ header: 1 }, { header: 2 }],
          ["blockquote", "code-block"],
          [{ list: "ordered" }, { list: "bullet" }],
          ["link"],
        ]
      : false,
  };
  const quillFormats = [
    "header",
    "bold",
    "italic",
    "underline",
    "strike",
    "blockquote",
    "code-block",
    "list",
    "bullet",
    "link",
  ];
  return (
    <div>
      {(fields || []).map((ag, i) => {
        const key = (ag as any).id || String(i);
        const isExpanded = expandedMap[key] ?? true;
        const title = (watch(`agendas.${i}.title`) as string) || "Untitled";
        return (
          <div
            key={key}
            className="bg-white dark:bg-gray-800 p-3 border rounded mb-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                {isExpanded ? (
                  <input
                    type="text"
                    placeholder="Agenda title"
                    value={title}
                    onChange={(e) =>
                      isAdmin &&
                      setValue(
                        `agendas.${i}.title` as Path<MeetingFormInput>,
                        e.target.value
                      )
                    }
                    className="w-full border rounded px-2 py-1 bg-gray-50 dark:bg-gray-800 text-black dark:text-gray-300"
                    readOnly={!isAdmin}
                  />
                ) : (
                  <div className="text-sm font-medium dark:text-white">
                    {i + 1}. {title}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setExpandedMap((s) => ({ ...s, [key]: !isExpanded }))
                }
                className="p-2 hover:bg-teal-400 bg-teal-200 rounded-full"
                aria-expanded={isExpanded}
              >
                <ChevronDown
                  size={18}
                  className={`transition-transform ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {isExpanded && (
              <div className="mt-2 pb-2 space-y-4">
                <div>
                  <label className="text-xs block mb-1 dark:text-gray-300">
                    Comments{" "}
                  </label>
                  <Controller
                    control={control}
                    name={`agendas.${i}.comments` as Path<MeetingFormInput>}
                    defaultValue={""}
                    render={({ field }) => (
                      <ReactQuill
                        value={field.value || ""}
                        onChange={(v: string) => isAdmin && field.onChange(v)}
                        modules={quillModules}
                        formats={quillFormats}
                        readOnly={!isAdmin}
                        className="text-black dark:text-gray-300 max-h-[50vh] overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 pb-2 [&_.ql-editor]:pr-2 mb-4"
                      />
                    )}
                  />
                </div>
                <div>
                  <label className="text-xs block mb-1 dark:text-gray-300">
                    Discussion
                  </label>
                  <Controller
                    control={control}
                    name={`agendas.${i}.discussion` as Path<MeetingFormInput>}
                    defaultValue={""}
                    render={({ field }) => (
                      <ReactQuill
                        value={field.value || ""}
                        onChange={(v: string) => isAdmin && field.onChange(v)}
                        modules={quillModules}
                        formats={quillFormats}
                        readOnly={!isAdmin}
                        className="text-black dark:text-gray-300 pb-2 max-h-[50vh] overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2 mb-4"
                      />
                    )}
                  />
                </div>
                <div>
                  <label className="text-xs block mb-1 dark:text-gray-300">
                    Responses{" "}
                  </label>
                  <Controller
                    control={control}
                    name={`agendas.${i}.responses` as Path<MeetingFormInput>}
                    defaultValue={""}
                    render={({ field }) => (
                      <ReactQuill
                        value={field.value || ""}
                        onChange={(v: string) => isAdmin && field.onChange(v)}
                        modules={quillModules}
                        formats={quillFormats}
                        readOnly={!isAdmin}
                        className="text-black dark:text-gray-300 pb-2 max-h-[50vh] overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2 mb-4"
                      />
                    )}
                  />
                </div>
                <div>
                  <label className="text-xs block mb-1 dark:text-gray-300">
                    Resolution
                  </label>
                  <Controller
                    control={control}
                    name={`agendas.${i}.resolution` as Path<MeetingFormInput>}
                    defaultValue={""}
                    render={({ field }) => (
                      <ReactQuill
                        value={field.value || ""}
                        onChange={(v: string) => isAdmin && field.onChange(v)}
                        modules={quillModules}
                        formats={quillFormats}
                        readOnly={!isAdmin}
                        className="text-black dark:text-gray-300 pb-2 max-h-[50vh] overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2 mb-4"
                      />
                    )}
                  />
                </div>
              </div>
            )}
            {isOwner && remove && (
              <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="text-red-500 hover:underline text-sm"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default AgendasPanel;
