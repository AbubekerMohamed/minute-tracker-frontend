/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import { Input, Button } from "antd";
import {
  Control,
  UseFormWatch,
  UseFormSetValue,
  FieldArrayWithId,
} from "react-hook-form";
import ReactQuill from "react-quill-new";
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
  const [expandedIdx, setExpandedIdx] = React.useState<number | null>(null);
  const [showMore, setShowMore] = React.useState<Record<number, boolean>>({});

  const quillModules = {
    toolbar: isAdmin
      ? [
          ["bold", "italic", "underline", "strike"],
          [{ list: "ordered" }, { list: "bullet" }],
          ["link"],
        ]
      : false,
  };

  const quillFormats = [
    "bold",
    "italic",
    "underline",
    "strike",
    "list",
    "bullet",
    "link",
  ];

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-[4px] overflow-hidden bg-[var(--theme-surface)] dark:bg-slate-900">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-100 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <th className="px-4 py-2 w-10"></th>
            <th className="px-4 py-2">Agenda Item</th>
            <th className="px-4 py-2 w-20">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {(fields || []).map((ag, i) => {
            const key = (ag as any).id || String(i);
            const isExpanded = expandedIdx === i;
            const title = (watch(`agendas.${i}.title`) as string) || "";

            return (
              <React.Fragment key={key}>
                <tr
                  className={`group hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${isExpanded ? "bg-slate-50/80 dark:bg-slate-800/80" : ""}`}
                  onClick={() => setExpandedIdx(isExpanded ? null : i)}
                >
                  <td className="px-4 py-3">
                    {isExpanded ? (
                      <ChevronDown
                        size={14}
                        className="text-slate-600 dark:text-slate-300"
                      />
                    ) : (
                      <ChevronRight
                        size={14}
                        className="text-slate-600 dark:text-slate-300"
                      />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {isAdmin ? (
                      <Input
                        value={title}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setValue(
                            `agendas.${i}.title` as Path<MeetingFormInput>,
                            e.target.value,
                          )
                        }
                        placeholder="New Agenda Item..."
                        variant="borderless"
                        className="text-[16px] font-semibold"
                      />
                    ) : (
                      <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200">
                        {title || "Untitled Agenda Item"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isOwner && remove && (
                      <Button
                        type="text"
                        icon={<Trash2 size={14} />}
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(i);
                        }}
                        danger
                      />
                    )}
                  </td>
                </tr>
                {isExpanded && (
                  <tr>
                    <td
                      colSpan={3}
                      className="p-1 bg-slate-50/30 dark:bg-slate-900/30"
                    >
                      <div className="space-y-2">
                        {/* Toggle Button */}
                        <button
                          type="button"
                          onClick={() =>
                            setShowMore((prev) => ({ ...prev, [i]: !prev[i] }))
                          }
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                        >
                          {showMore[i] ? "Show Less" : "Show More"}
                        </button>

                        {showMore[i] ? (
                          /* Show all 4 fields in 2-column layout */
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div className="space-y-6">
                              <AgendaField
                                label="Context / Comments"
                                name={`agendas.${i}.comments`}
                                control={control}
                                isAdmin={isAdmin}
                                modules={quillModules}
                                formats={quillFormats}
                              />
                              <AgendaField
                                label="Discussion"
                                name={`agendas.${i}.discussion`}
                                control={control}
                                isAdmin={isAdmin}
                                modules={quillModules}
                                formats={quillFormats}
                              />
                            </div>
                            <div className="space-y-6">
                              <AgendaField
                                label="Stakeholder Responses"
                                name={`agendas.${i}.responses`}
                                control={control}
                                isAdmin={isAdmin}
                                modules={quillModules}
                                formats={quillFormats}
                              />
                              <AgendaField
                                label="Final Resolution"
                                name={`agendas.${i}.resolution`}
                                control={control}
                                isAdmin={isAdmin}
                                modules={quillModules}
                                formats={quillFormats}
                                isResolution
                              />
                            </div>
                          </div>
                        ) : (
                          /* Show only Final Resolution in full width */
                          <AgendaField
                            label="Final Resolution"
                            name={`agendas.${i}.resolution`}
                            control={control}
                            isAdmin={isAdmin}
                            modules={quillModules}
                            formats={quillFormats}
                            isResolution
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const AgendaField: React.FC<{
  label: string;
  name: string;
  control: any;
  isAdmin: boolean;
  modules: any;
  formats: any;
  isResolution?: boolean;
}> = ({ label, name, control, isAdmin, modules, formats, isResolution }) => (
  <div className="flex flex-col gap-2">
    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
      {label}
    </label>
    <Controller
      control={control}
      name={name as any}
      defaultValue=""
      render={({ field }) => (
        <div
          className={`rounded-[4px] border ${isResolution ? "border-emerald-100 dark:border-emerald-900/30 bg-emerald-50/10" : "border-slate-200 dark:border-slate-700 bg-[var(--theme-surface)] dark:bg-slate-900"} overflow-hidden shadow-sm`}
        >
          <ReactQuill
            value={field.value || ""}
            onChange={(v: string) => isAdmin && field.onChange(v)}
            modules={modules}
            formats={formats}
            readOnly={!isAdmin}
            className={`text-[13px] ${isResolution ? "font-bold text-slate-800 dark:text-slate-100" : "text-slate-600 dark:text-slate-300"} min-h-[100px] [&_.ql-toolbar]:bg-slate-50/50 dark:[&_.ql-toolbar]:bg-slate-800/50 [&_.ql-toolbar]:border-0 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-100 dark:[&_.ql-toolbar]:border-slate-800 [&_.ql-container]:border-none [&_.ql-editor]:min-h-[100px]`}
          />
        </div>
      )}
    />
  </div>
);

export default AgendasPanel;
