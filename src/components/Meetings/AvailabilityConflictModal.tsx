import React from "react";
import { AlertTriangle, X, Clock, Calendar } from "lucide-react";

interface Conflict {
  meetingId: string;
  title: string;
  startTime: string;
  endTime: string;
}

interface UserConflict {
  userId: string;
  userName: string;
  userEmail: string;
  conflicts: Conflict[];
}

interface AvailabilityConflictModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  conflicts: UserConflict[];
}

export const AvailabilityConflictModal: React.FC<AvailabilityConflictModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  conflicts,
}) => {
  if (!isOpen) return null;

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[var(--theme-surface)] dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-100 dark:border-gray-800 animate-in zoom-in-95 duration-200">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <AlertTriangle size={24} />
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
            Scheduling Conflicts Detected
          </h3>
          <p className="text-sm font-bold text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
            The following attendees have scheduling conflicts during the selected meeting time (including 10-minute buffer).
          </p>

          <div className="space-y-4 max-h-[400px] overflow-y-auto">
            {conflicts.map((userConflict) => (
              <div
                key={userConflict.userId}
                className="bg-[#FAF9F5] dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white">
                      {userConflict.userName}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {userConflict.userEmail}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded-full">
                    {userConflict.conflicts.length} conflict{userConflict.conflicts.length > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="space-y-2">
                  {userConflict.conflicts.map((conflict) => (
                    <div
                      key={conflict.meetingId}
                      className="flex items-start gap-3 text-sm bg-white dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-700"
                    >
                      <Calendar size={16} className="text-gray-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">
                          {conflict.title}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-1">
                          <Clock size={12} />
                          <span>
                            {formatDate(conflict.startTime)} • {formatTime(conflict.startTime)} - {formatTime(conflict.endTime)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 bg-[#FAF9F5]/50 dark:bg-gray-800/50 flex flex-col sm:flex-row gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-[var(--theme-surface)] dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-2xl text-sm font-black hover:bg-[#FAF9F5] dark:hover:bg-gray-700 transition-all shadow-sm"
          >
            Don't Add
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl text-sm font-black transition-all shadow-lg shadow-amber-200 dark:shadow-none active:scale-95"
          >
            Continue Anyway
          </button>
        </div>
      </div>
    </div>
  );
};
