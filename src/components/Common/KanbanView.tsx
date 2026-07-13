import React, { useState } from "react";
import { MoreVertical, Plus } from "lucide-react";
import { UserAvatar } from "./UserAvatar";

export interface KanbanColumn<T> {
  id: string;
  title: string;
  items: T[];
}

interface KanbanViewProps<T> {
  columns: KanbanColumn<T>[];
  renderCard: (item: T) => React.ReactNode;
  onMove?: (itemId: string, fromCol: string, toCol: string) => void;
  onAddClick?: (columnId: string) => void;
}

/**
 * FEAT-7: Enhanced Kanban board with visual drag-over feedback.
 * Uses native HTML5 drag-and-drop (no extra dependency needed).
 * Highlights the target column while dragging and dims the dragged card.
 */
export const KanbanView = <T extends { id: string }>({
  columns,
  renderCard,
  onMove,
  onAddClick,
}: KanbanViewProps<T>) => {
  const [draggedItem, setDraggedItem] = useState<{
    id: string;
    colId: string;
  } | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);
  const [foldedCols, setFoldedCols] = useState<Record<string, boolean>>({});

  const handleDragStart = (e: React.DragEvent, id: string, colId: string) => {
    setDraggedItem({ id, colId });
    // ghost image opacity trick
    setTimeout(() => {
      (e.target as HTMLElement).style.opacity = "0.4";
    }, 0);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    (e.target as HTMLElement).style.opacity = "1";
    setDraggedItem(null);
    setDragOverColId(null);
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    if (dragOverColId !== colId) setDragOverColId(colId);
  };

  const handleDragLeave = (e: React.DragEvent, colId: string) => {
    // Only clear if leaving the column wrapper itself (not a child)
    if (
      e.currentTarget.contains(e.relatedTarget as Node) ||
      e.relatedTarget === null
    )
      return;
    if (dragOverColId === colId) setDragOverColId(null);
  };

  const handleDrop = (toColId: string) => {
    if (draggedItem && draggedItem.colId !== toColId) {
      onMove?.(draggedItem.id, draggedItem.colId, toColId);
    }
    setDraggedItem(null);
    setDragOverColId(null);
  };

  const toggleFold = (colId: string) => {
    setFoldedCols((prev) => ({ ...prev, [colId]: !prev[colId] }));
  };

  return (
    <div className="flex gap-4 p-4 overflow-x-auto min-h-[calc(100vh-180px)] bg-[var(--form-bg)] custom-scrollbar pb-8">
      {columns.map((col) => {
        const isFolded =
          foldedCols[col.id] !== undefined
            ? foldedCols[col.id]
            : col.items.length === 0;

        const isDropTarget =
          dragOverColId === col.id &&
          draggedItem !== null &&
          draggedItem.colId !== col.id;

        return (
          <div
            key={col.id}
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDragLeave={(e) => handleDragLeave(e, col.id)}
            onDrop={() => handleDrop(col.id)}
            className={`
              flex-shrink-0 transition-all duration-200 ease-in-out flex flex-col gap-3 group rounded-[6px] p-1
              ${isFolded ? "w-12" : "w-80"}
              ${
                isDropTarget
                  ? "ring-2 ring-[var(--color-primary)] ring-offset-1 bg-[var(--color-primary)]/5 shadow-lg"
                  : ""
              }
            `}
          >
            {/* Column Header */}
            <div
              className={`flex items-center justify-between px-2 py-1 ${
                isFolded ? "flex-col gap-4 py-4" : ""
              }`}
            >
              <div
                className={`flex items-center gap-2 ${
                  isFolded ? "flex-col" : ""
                }`}
              >
                {isFolded && (
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-[4px]">
                    {col.items.length}
                  </span>
                )}
                <h3
                  className={`text-[12px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap ${
                    isFolded ? "[writing-mode:vertical-lr] rotate-180" : ""
                  }`}
                >
                  {col.title}
                </h3>
                {!isFolded && (
                  <span className="text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded-full">
                    {col.items.length}
                  </span>
                )}
              </div>
              <div
                className={`flex items-center transition-opacity ${
                  isFolded ? "flex-col" : "opacity-0 group-hover:opacity-100"
                }`}
              >
                <button
                  onClick={() => toggleFold(col.id)}
                  title={isFolded ? "Unfold" : "Fold"}
                  className="p-1 hover:bg-slate-200 dark:hover:bg-slate-600 rounded text-slate-500 mb-1"
                >
                  <MoreVertical
                    className={`h-4 w-4 transition-transform duration-300 ${
                      isFolded ? "rotate-90" : ""
                    }`}
                  />
                </button>
                {!isFolded && (
                  <button
                    onClick={() => onAddClick?.(col.id)}
                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-600 rounded text-slate-500"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Drop-zone indicator when dragging over an empty / target column */}
            {isDropTarget && col.items.length === 0 && !isFolded && (
              <div className="flex-1 min-h-[80px] rounded-[6px] border-2 border-dashed border-[var(--color-primary)] flex items-center justify-center text-[11px] font-bold text-[var(--color-primary)] animate-pulse">
                Drop here
              </div>
            )}

            {/* Cards Container */}
            <div
              className={`flex flex-col gap-2.5 min-h-[100px] ${
                isFolded ? "hidden" : "animate-in fade-in slide-in-from-left-2"
              }`}
            >
              {col.items.map((item) => {
                const isBeingDragged = draggedItem?.id === item.id;
                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, item.id, col.id)}
                    onDragEnd={handleDragEnd}
                    className={`
                      bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border p-3 shadow-sm
                      hover:shadow-md hover:-translate-y-0.5 transition-all duration-200
                      cursor-grab active:cursor-grabbing select-none
                      ${
                        isBeingDragged
                          ? "opacity-40 border-dashed border-[var(--color-primary)] shadow-none"
                          : "border-slate-200 dark:border-slate-700"
                      }
                    `}
                  >
                    {renderCard(item)}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const KanbanCardFooter: React.FC<{
  avatarUrl?: string;
  userName?: string;
  attendees?: Array<{ name?: string; avatar?: string }>;
}> = ({ avatarUrl, userName, attendees = [] }) => {
  const displayAttendees = attendees.slice(0, 3);
  const remainingCount = Math.max(0, attendees.length - 3);

  return (
    <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50 dark:border-slate-700/50">
      <div className="flex items-center">
        {displayAttendees.length > 0 ? (
          <>
            {displayAttendees.map((attendee, index) => (
              <UserAvatar
                key={index}
                name={attendee.name}
                avatar={attendee.avatar}
                size="xs"
                className={`!border-0 ${index > 0 ? "-ml-2" : ""}`}
              />
            ))}
            {remainingCount > 0 && (
              <span className="ml-2 text-[10px] font-bold text-slate-500">
                +{remainingCount}
              </span>
            )}
          </>
        ) : (
          <UserAvatar
            name={userName}
            avatar={avatarUrl}
            size="xs"
            className="!border-0"
          />
        )}
      </div>
    </div>
  );
};
