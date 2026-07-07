import React, { useState } from "react";
import { Clock, MoreVertical, Plus } from "lucide-react";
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

export const KanbanView = <T extends { id: string }>({
  columns,
  renderCard,
  onMove,
  onAddClick,
}: KanbanViewProps<T>) => {
  const [draggedItem, setDraggedItem] = useState<{ id: string; colId: string } | null>(null);
  const [foldedCols, setFoldedCols] = useState<Record<string, boolean>>({});

  const handleDragStart = (id: string, colId: string) => {
    setDraggedItem({ id, colId });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (toColId: string) => {
    if (draggedItem && draggedItem.colId !== toColId) {
      onMove?.(draggedItem.id, draggedItem.colId, toColId);
    }
    setDraggedItem(null);
  };

  const toggleFold = (colId: string) => {
    setFoldedCols(prev => ({ ...prev, [colId]: !prev[colId] }));
  };

  return (
    <div className="flex gap-4 p-4 overflow-x-auto min-h-[calc(100vh-180px)] bg-[var(--form-bg)]  custom-scrollbar pb-8">
      {columns.map((col) => {
        const isFolded = foldedCols[col.id] !== undefined ? foldedCols[col.id] : col.items.length === 0;
        return (
          <div 
            key={col.id} 
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(col.id)}
            className={`flex-shrink-0 transition-all duration-300 ease-in-out flex flex-col gap-3 group ${isFolded ? "w-12" : "w-80"}`}
          >
            {/* Column Header */}
            <div className={`flex items-center justify-between px-2 py-1 ${isFolded ? "flex-col gap-4 py-4" : ""}`}>
              <div className={`flex items-center gap-2 ${isFolded ? "flex-col" : ""}`}>
                {isFolded && (
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-[4px]">
                    {col.items.length}
                  </span>
                )}
                <h3 className={`text-[12px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap ${isFolded ? "[writing-mode:vertical-lr] rotate-180" : ""}`}>
                  {col.title}
                </h3>
                {!isFolded && (
                  <span className="text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded-full">
                    {col.items.length}
                  </span>
                )}
              </div>
              <div className={`flex items-center transition-opacity ${isFolded ? "flex-col" : "opacity-0 group-hover:opacity-100"}`}>
                <button 
                  onClick={() => toggleFold(col.id)}
                  title={isFolded ? "Unfold" : "Fold"}
                  className="p-1 hover:bg-slate-200 dark:hover:bg-slate-600 rounded text-slate-500 mb-1"
                >
                  <MoreVertical className={`h-4 w-4 transition-transform duration-300 ${isFolded ? "rotate-90" : ""}`} />
                </button>
                {!isFolded && (
                  <>
                    <button 
                      onClick={() => onAddClick?.(col.id)}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-600 rounded text-slate-500"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Cards Container */}
            <div className={`flex flex-col gap-2.5 min-h-[100px] ${isFolded ? "hidden" : "animate-in fade-in slide-in-from-left-2"}`}>
              {col.items.map((item) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => handleDragStart(item.id, col.id)}
                  className={`
                    bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-3 shadow-sm 
                    hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-grab active:cursor-grabbing
                    ${draggedItem?.id === item.id ? "opacity-50 border-dashed border-[var(--color-primary)]" : ""}
                  `}
                >
                  {renderCard(item)}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const KanbanCardFooter: React.FC<{ avatarUrl?: string; userName?: string }> = ({ 
  avatarUrl, 
  userName 
}) => (
  <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50 dark:border-slate-700/50">
    <button className="p-1 text-slate-400 hover:text-[var(--color-primary)] transition-colors">
      <Clock className="h-4 w-4" />
    </button>
    <UserAvatar 
      name={userName} 
      avatar={avatarUrl} 
      size="xs" 
      className="ring-2 ring-white dark:ring-slate-800"
    />
  </div>
);
