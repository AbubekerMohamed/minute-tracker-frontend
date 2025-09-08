import React from 'react';
import { DivideIcon as LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color: 'blue' | 'teal' | 'orange' | 'red' | 'green';
}

const colorClasses = {
  blue: 'bg-blue-500 text-blue-600 bg-blue-50',
  teal: 'bg-teal-500 text-teal-600 bg-teal-50',
  orange: 'bg-orange-500 text-orange-600 bg-orange-50',
  red: 'bg-red-500 text-red-600 bg-red-50',
  green: 'bg-green-500 text-green-600 bg-green-50'
};

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, trend, color }) => {
  const colors = colorClasses[color].split(' ');
  
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
          {trend && (
            <div className="flex items-center mt-2">
              <span className={`text-sm font-medium ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {trend.isPositive ? '+' : '-'}{Math.abs(trend.value)}%
              </span>
              <span className="text-sm text-gray-500 ml-2">vs last month</span>
            </div>
          )}
        </div>
        <div className={`${colors[2]} p-3 rounded-lg`}>
          <Icon className={`h-6 w-6 ${colors[1]}`} />
        </div>
      </div>
    </div>
  );
};