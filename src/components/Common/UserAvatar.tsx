import React from "react";

interface UserAvatarProps {
  name?: string;
  avatar?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const COLORS = [
  "#1abc9c", "#2ecc71", "#3498db", "#9b59b6", "#34495e",
  "#16a085", "#27ae60", "#2980b9", "#8e44ad", "#2c3e50",
  "#f1c40f", "#e67e22", "#e74c3c", "#95a5a6", "#f39c12",
  "#d35400", "#c0392b", "#bdc3c7", "#7f8c8d"
];

export const UserAvatar: React.FC<UserAvatarProps> = ({ 
  name = "User", 
  avatar, 
  size = "md",
  className = "" 
}) => {
  const getInitials = (n: string) => {
    return n.split(" ").map(part => part[0]).join("").toUpperCase().substring(0, 2);
  };

  const getColor = (n: string) => {
    let hash = 0;
    for (let i = 0; i < n.length; i++) {
      hash = n.charCodeAt(i) + ((hash << 5) - hash);
    }
    return COLORS[Math.abs(hash) % COLORS.length];
  };

  const sizeClasses = {
    xs: "h-5 w-5 text-[8px]",
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-[13px]",
    lg: "h-16 w-16 text-[20px]"
  };

  if (avatar && avatar !== "undefined") {
    return (
      <img 
        src={avatar} 
        alt={name} 
        className={`${sizeClasses[size]} rounded-full object-cover border border-slate-200 dark:border-slate-700 ${className}`} 
      />
    );
  }

  return (
    <div 
      className={`${sizeClasses[size]} rounded-full flex items-center justify-center font-bold text-white shadow-sm ring-1 ring-white/20 ${className}`}
      style={{ backgroundColor: getColor(name) }}
    >
      {getInitials(name)}
    </div>
  );
};
