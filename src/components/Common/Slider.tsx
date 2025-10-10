import React from "react";
import { getProgressColor } from "../../utils/extensionFuns";

interface SliderProps {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
  showPercent?: boolean;
  statusValue: string;
  color?: string; // semantic color name like 'green', 'teal', 'red', etc.
}

export const Slider: React.FC<SliderProps> = ({
  min,
  max,
  step,
  value,
  onChange,
  className = "",
  disabled = false,
  showPercent = false,
  color,
  statusValue,
}) => {
  const progressRaw = Number(value ?? 0);
  let progressPercent =
    progressRaw <= 1 ? Math.round(progressRaw * 100) : Math.round(progressRaw);
  if (progressPercent < 0) progressPercent = 0;
  if (progressPercent > 100) progressPercent = 100;

  const colorTextClass = (() => {
    switch (color) {
      case "teal":
        return "text-teal-700";
      case "green":
        return "text-green-700";
      case "red":
        return "text-red-700";
      case "orange":
        return "text-orange-700";
      case "blue":
        return "text-blue-700";
      default:
        return "text-gray-700";
    }
  })();

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative w-full">
        {/* Background track */}
        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>

        {/* Filled progress track */}
        <div
          className={`absolute top-0 ${getProgressColor(
            progressPercent,
            statusValue
          )} left-0 h-2 rounded-lg`}
          style={{ width: `${progressPercent}%` }}
        ></div>

        {/* Range input */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            if (disabled) return;
            onChange(Number(e.target.value));
          }}
          disabled={disabled}
          className={`absolute top-0 left-0 w-full h-2 opacity-0 cursor-pointer`}
        />

        {/* Custom thumb */}
        <div
          className={`absolute top-1/2 w-4 h-4  rounded-full ${getProgressColor(
            progressPercent,
            statusValue
          )} -translate-y-1/2`}
          style={{
            left: `${progressPercent}%`,
            transform: "translate(-50%, -50%)",
          }}
        ></div>
      </div>
      {showPercent && (
        <div
          className={`text-xs font-medium ${colorTextClass} w-12 text-right dark:text-gray-300`}
        >
          {progressPercent}%
        </div>
      )}
    </div>
  );
};
