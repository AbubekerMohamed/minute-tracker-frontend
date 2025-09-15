import React from "react";

interface ChipProps {
  color: string;
  children: React.ReactNode;
  className?: string;
}

const colorClasses = {
  gray: "bg-gray-100 text-gray-800",
  blue: "bg-blue-100 text-blue-800",
  green: "bg-green-100 text-green-800",
  red: "bg-red-100 text-red-800",
  orange: "bg-orange-100 text-orange-800",
};

export const Chip: React.FC<ChipProps> = ({
  color,
  children,
  className = "",
}) => {
  const baseClasses =
    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
  const colorClass =
    colorClasses[color as keyof typeof colorClasses] || colorClasses.gray;

  return (
    <span className={`${baseClasses} ${colorClass} ${className}`}>
      {children}
    </span>
  );
};
