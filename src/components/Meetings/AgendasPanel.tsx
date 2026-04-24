/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { ChevronDown, Trash2 } from "lucide-react";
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
  const [expandedMap, setExpandedMap] = React.useState<Record<string, boolean>>({});
  const [visibleSections, setVisibleSections] = React.useState<Record<string, Record<string, boolean>>>({});

  const toggleSectionVisibility = (agendaIdx: number, section: string) => {
    setVisibleSections(prev => ({
      ...prev,
      [agendaIdx]: {
        ...(prev[agendaIdx] || {}),
        [section]: !prev[agendaIdx]?.[section]
      }
    }));
  };

  const isSectionVisible = (agendaIdx: number, section: string) => {
    const val = watch(`agendas.${agendaIdx}.${section}` as any);
    const hasContent = val && val !== "<p><br></p>" && val !== "";
    return visibleSections[agendaIdx]?.[section] ?? hasContent;
  };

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
    <div className="space-y-6">
      {(fields || []).map((ag, i) => {
        const key = (ag as any).id || String(i);
        const isExpanded = expandedMap[key] ?? true;
        const title = (watch(`agendas.${i}.title`) as string) || "Untitled Agenda Item";
        
        const showComments = isSectionVisible(i, 'comments');
        const showDiscussion = isSectionVisible(i, 'discussion');
        const showResponses = isSectionVisible(i, 'responses');
        const isAnyOptionalVisible = showComments || showDiscussion || showResponses;

        return (
          <div
            key={key}
            className="group bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-100 dark:border-gray-800 overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-teal-500/5 hover:-translate-y-1"
          >
            <div className={`flex items-center justify-between p-6 transition-colors ${isExpanded ? 'bg-gray-50/50 dark:bg-gray-800/40 border-b border-gray-100 dark:border-gray-800' : ''}`}>
              <div className="flex items-center gap-5 flex-1 min-w-0">
                <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-teal-500 dark:bg-teal-600 text-white flex items-center justify-center text-lg font-black shadow-lg shadow-teal-500/20">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  {isExpanded ? (
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        placeholder="Enter agenda title..."
                        value={title === "Untitled Agenda Item" ? "" : title}
                        onChange={(e) =>
                          isAdmin &&
                          setValue(
                            `agendas.${i}.title` as Path<MeetingFormInput>,
                            e.target.value
                          )
                        }
                        className="w-full bg-transparent border-none focus:ring-0 focus:outline-none focus:border-none outline-none text-xl font-black text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600 p-0"
                        readOnly={!isAdmin}
                      />
                      <div className="flex items-center gap-3">
                        {[
                          { id: 'comments', label: 'Comments', color: 'teal' },
                          { id: 'discussion', label: 'Discussion', color: 'blue' },
                          { id: 'responses', label: 'Responses', color: 'amber' }
                        ].map(section => {
                          const isVisible = isSectionVisible(i, section.id);
                          const colorClass = 
                            section.color === 'teal' ? (isVisible ? 'bg-teal-500 text-white' : 'bg-gray-100 text-gray-400 dark:bg-gray-800 hover:bg-teal-100 dark:hover:bg-teal-900/30 hover:text-teal-600') :
                            section.color === 'blue' ? (isVisible ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-400 dark:bg-gray-800 hover:bg-blue-100 dark:hover:bg-blue-900/30 hover:text-blue-600') :
                            (isVisible ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-400 dark:bg-gray-800 hover:bg-amber-100 dark:hover:bg-amber-900/30 hover:text-amber-600');
                          
                          const dotColor = 
                            section.color === 'teal' ? (isVisible ? 'bg-white' : 'bg-teal-500') :
                            section.color === 'blue' ? (isVisible ? 'bg-white' : 'bg-blue-500') :
                            (isVisible ? 'bg-white' : 'bg-amber-500');

                          return (
                            <button
                              key={section.id}
                              type="button"
                              onClick={() => toggleSectionVisibility(i, section.id)}
                              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${colorClass}`}
                            >
                              <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                              {section.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xl font-black text-gray-900 dark:text-white truncate">
                      {title}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {isOwner && remove && (
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="p-3 text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all"
                    title="Remove item"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedMap((s) => ({ ...s, [key]: !isExpanded }))
                  }
                  className={`p-3 rounded-2xl transition-all ${isExpanded ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                  aria-expanded={isExpanded}
                >
                  <ChevronDown
                    size={22}
                    className={`transition-transform duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className={`transition-all duration-500 ease-in-out ${isExpanded ? "p-8 opacity-100" : "h-0 opacity-0 invisible overflow-hidden"}`}>
              <div className={`flex flex-col ${isAnyOptionalVisible ? 'lg:flex-row' : ''} gap-10`}>
                {isAnyOptionalVisible && (
                  <div className="flex-1 space-y-8 animate-in fade-in slide-in-from-left-4 duration-500">
                    {showComments && (
                      <div className="group/field relative">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-1 h-4 bg-teal-500 rounded-full"></div>
                          <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] block">
                            Context & Pre-meeting Comments
                          </label>
                        </div>
                        <Controller
                          control={control}
                          name={`agendas.${i}.comments` as Path<MeetingFormInput>}
                          defaultValue={""}
                          render={({ field }) => (
                            <div className="rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden shadow-sm transition-all focus-within:ring-4 focus-within:ring-teal-500/5 focus-within:border-teal-500/20">
                              <ReactQuill
                                value={field.value || ""}
                                onChange={(v: string) => isAdmin && field.onChange(v)}
                                modules={quillModules}
                                formats={quillFormats}
                                readOnly={!isAdmin}
                                placeholder="Add initial thoughts..."
                                className="text-gray-900 dark:text-gray-100 min-h-[140px] [&_.ql-toolbar]:bg-gray-50/50 dark:[&_.ql-toolbar]:bg-gray-800/50 [&_.ql-toolbar]:border-0 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-gray-50 dark:[&_.ql-toolbar]:border-gray-800 [&_.ql-container]:border-none [&_.ql-editor]:min-h-[140px] [&_.ql-editor]:text-base [&_.ql-editor]:font-medium"
                              />
                            </div>
                          )}
                        />
                      </div>
                    )}

                    {showDiscussion && (
                      <div className="group/field relative">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                          <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] block">
                            Live Discussion Points
                          </label>
                        </div>
                        <Controller
                          control={control}
                          name={`agendas.${i}.discussion` as Path<MeetingFormInput>}
                          defaultValue={""}
                          render={({ field }) => (
                            <div className="rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden shadow-sm transition-all focus-within:ring-4 focus-within:ring-blue-500/5 focus-within:border-blue-500/20">
                              <ReactQuill
                                value={field.value || ""}
                                onChange={(v: string) => isAdmin && field.onChange(v)}
                                modules={quillModules}
                                formats={quillFormats}
                                readOnly={!isAdmin}
                                placeholder="Record key arguments..."
                                className="text-gray-900 dark:text-gray-100 min-h-[140px] [&_.ql-toolbar]:bg-gray-50/50 dark:[&_.ql-toolbar]:bg-gray-800/50 [&_.ql-toolbar]:border-0 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-gray-50 dark:[&_.ql-toolbar]:border-gray-800 [&_.ql-container]:border-none [&_.ql-editor]:min-h-[140px] [&_.ql-editor]:text-base [&_.ql-editor]:font-medium"
                              />
                            </div>
                          )}
                        />
                      </div>
                    )}

                    {showResponses && (
                      <div className="group/field relative">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-1 h-4 bg-amber-500 rounded-full"></div>
                          <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] block">
                            Stakeholder Feedback
                          </label>
                        </div>
                        <Controller
                          control={control}
                          name={`agendas.${i}.responses` as Path<MeetingFormInput>}
                          defaultValue={""}
                          render={({ field }) => (
                            <div className="rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden shadow-sm transition-all focus-within:ring-4 focus-within:ring-amber-500/5 focus-within:border-amber-500/20">
                              <ReactQuill
                                value={field.value || ""}
                                onChange={(v: string) => isAdmin && field.onChange(v)}
                                modules={quillModules}
                                formats={quillFormats}
                                readOnly={!isAdmin}
                                placeholder="Document feedback..."
                                className="text-gray-900 dark:text-gray-100 min-h-[140px] [&_.ql-toolbar]:bg-gray-50/50 dark:[&_.ql-toolbar]:bg-gray-800/50 [&_.ql-toolbar]:border-0 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-gray-50 dark:[&_.ql-toolbar]:border-gray-800 [&_.ql-container]:border-none [&_.ql-editor]:min-h-[140px] [&_.ql-editor]:text-base [&_.ql-editor]:font-medium"
                              />
                            </div>
                          )}
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className={`${isAnyOptionalVisible ? 'flex-[1.8]' : 'w-full'} space-y-8 animate-in fade-in slide-in-from-right-4 duration-500`}>
                  <div className="group/field relative h-full flex flex-col">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                      <label className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.2em] block">
                        Final Resolution & Agreed Action
                      </label>
                    </div>
                    <Controller
                      control={control}
                      name={`agendas.${i}.resolution` as Path<MeetingFormInput>}
                      defaultValue={""}
                      render={({ field }) => (
                        <div className="flex-1 rounded-3xl border-2 border-emerald-100 dark:border-emerald-900/30 bg-emerald-50/10 dark:bg-emerald-900/5 overflow-hidden shadow-sm transition-all focus-within:ring-4 focus-within:ring-emerald-500/10 focus-within:border-emerald-500/30 min-h-[180px]">
                          <ReactQuill
                            value={field.value || ""}
                            onChange={(v: string) => isAdmin && field.onChange(v)}
                            modules={quillModules}
                            formats={quillFormats}
                            readOnly={!isAdmin}
                            placeholder="State the final decision clearly..."
                            className="h-full text-gray-900 dark:text-gray-100 [&_.ql-toolbar]:bg-emerald-50/30 dark:[&_.ql-toolbar]:bg-emerald-900/20 [&_.ql-toolbar]:border-0 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-emerald-100 dark:[&_.ql-toolbar]:border-emerald-900/30 [&_.ql-container]:border-none [&_.ql-editor]:min-h-[180px] [&_.ql-editor]:text-base [&_.ql-editor]:font-bold"
                          />
                        </div>
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AgendasPanel;
