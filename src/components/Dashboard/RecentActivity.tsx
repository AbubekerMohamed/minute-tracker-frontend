import React from 'react';
import { Clock, User, Calendar, CheckSquare } from 'lucide-react';
import { mockAuditLogs, mockUsers } from '../../data/mockData';
import { format } from 'date-fns';

export const RecentActivity: React.FC = () => {
  const getActivityIcon = (action: string) => {
    if (action.includes('meeting')) return Calendar;
    if (action.includes('action')) return CheckSquare;
    if (action.includes('user')) return User;
    return Clock;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
      <div className="space-y-4">
        {mockAuditLogs.slice(0, 5).map((log) => {
          const user = mockUsers.find(u => u.id === log.userId);
          const ActivityIcon = getActivityIcon(log.action);
          
          return (
            <div key={log.id} className="flex items-start space-x-3">
              <div className="bg-blue-50 p-2 rounded-lg">
                <ActivityIcon className="h-4 w-4 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900">
                  <span className="font-medium">{user?.name}</span> {log.action}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {format(new Date(log.timestamp), 'MMM d, yyyy at h:mm a')}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <button className="w-full mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium">
        View all activity
      </button>
    </div>
  );
};