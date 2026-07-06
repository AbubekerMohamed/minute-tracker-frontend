import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval 
} from "date-fns";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end?: Date;
  color?: string;
}

interface CalendarViewProps {
  events: CalendarEvent[];
  onEventClick?: (event: CalendarEvent) => void;
  onSlotClick?: (date: Date) => void;
  onEventMove?: (eventId: string, newDate: Date) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  onEventClick,
  onSlotClick,
  onEventMove,
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const renderHeader = () => (
    <div className="flex items-center justify-between px-4 py-3 bg-[var(--theme-surface)] dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
      <div className="flex items-center gap-4">
        <h2 className="text-[18px] font-bold text-slate-800 dark:text-white">
          {format(currentMonth, "MMMM yyyy")}
        </h2>
        <div className="flex bg-slate-100 dark:bg-slate-700 p-0.5 rounded-[4px]">
          <button 
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-1 hover:bg-[var(--theme-surface)] dark:hover:bg-slate-600 rounded shadow-sm text-slate-600 dark:text-slate-300"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button 
            onClick={() => setCurrentMonth(new Date())}
            className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Today
          </button>
          <button 
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-1 hover:bg-[var(--theme-surface)] dark:hover:bg-slate-600 rounded shadow-sm text-slate-600 dark:text-slate-300"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="flex gap-2">
        <button className="px-3 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[12px] font-bold text-slate-600 dark:text-slate-300 shadow-sm">Month</button>
        <button className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[12px] font-bold text-slate-400">Week</button>
      </div>
    </div>
  );

  const renderDays = () => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return (
      <div className="grid grid-cols-7 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
        {days.map((day) => (
          <div key={day} className="py-2 text-center text-[11px] font-bold text-slate-400 uppercase tracking-widest">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDate;

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const formattedDate = format(day, "d");
        const cloneDay = day;
        const dayEvents = events.filter((e) => isSameDay(e.start, cloneDay));

        days.push(
          <div
            key={day.toString()}
            className={`min-h-[120px] border-r border-b border-slate-100 dark:border-slate-700/50 p-1 group relative transition-colors ${
              !isSameMonth(day, monthStart) ? "bg-slate-50/50 dark:bg-slate-900/30" : "bg-[var(--theme-surface)] dark:bg-slate-800"
            } hover:bg-slate-50 dark:hover:bg-slate-700/20`}
            onClick={() => onSlotClick?.(cloneDay)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const eventId = e.dataTransfer.getData("eventId");
              if (eventId) onEventMove?.(eventId, cloneDay);
            }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[12px] font-bold px-1.5 py-0.5 rounded-full ${
                isSameDay(day, new Date()) 
                  ? "bg-[var(--color-primary)] text-white" 
                  : "text-slate-500"
              }`}>
                {formattedDate}
              </span>
              <Plus className="h-3 w-3 text-slate-200 opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity" />
            </div>
            <div className="space-y-1 overflow-y-auto max-h-[80px] custom-scrollbar">
              {dayEvents.map((event) => (
                <div
                  key={event.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("eventId", event.id)}
                  onClick={(e) => { e.stopPropagation(); onEventClick?.(event); }}
                  className="px-2 py-1 rounded-[3px] text-[11px] font-bold truncate text-white shadow-sm cursor-pointer hover:brightness-95 transition-all"
                  style={{ backgroundColor: event.color || "var(--color-primary)" }}
                >
                  {event.title}
                </div>
              ))}
            </div>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="grid grid-cols-7" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }
    return <div className="bg-[var(--theme-surface)] dark:bg-slate-800">{rows}</div>;
  };

  return (
    <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      {renderHeader()}
      {renderDays()}
      {renderCells()}
    </div>
  );
};
