import React from "react";

interface SliderProps {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
  showPercent?: boolean;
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
}) => {
  const percent = Math.round(
    (((Number(value) || 0) - min) / (max - min)) * 100
  );

  // Calculate the progress percentage for the fill
  const progressPercentage = ((value - min) / (max - min)) * 100;

  // Color classes for the track and thumb
  const colorTrackClass = (() => {
    switch (color) {
      case "teal":
        return "bg-teal-600";
      case "green":
        return "bg-green-600";
      case "red":
        return "bg-red-600";
      case "orange":
        return "bg-orange-600";
      case "blue":
        return "bg-blue-600";
      default:
        return "bg-gray-600";
    }
  })();

  const colorThumbClass = (() => {
    switch (color) {
      case "teal":
        return "bg-teal-700";
      case "green":
        return "bg-green-700";
      case "red":
        return "bg-red-700";
      case "orange":
        return "bg-orange-700";
      case "blue":
        return "bg-blue-700";
      default:
        return "bg-gray-700";
    }
  })();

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
        <div className="w-full h-2 bg-gray-200 rounded-lg"></div>

        {/* Filled progress track */}
        <div
          className={`absolute top-0 bg-teal-600 left-0 h-2 rounded-lg ${colorTrackClass}`}
          style={{ width: `${progressPercentage}%` }}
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
          className={`absolute top-0 left-0 bg-teal-600 w-full h-2 opacity-0 cursor-pointer`}
        />

        {/* Custom thumb */}
        <div
          className={`absolute top-1/2 w-4 h-4 bg-teal-600 rounded-full ${colorThumbClass} -translate-y-1/2`}
          style={{
            left: `${progressPercentage}%`,
            transform: "translate(-50%, -50%)",
          }}
        ></div>
      </div>
      {showPercent && (
        <div
          className={`text-xs font-medium ${colorTextClass} w-12 text-right`}
        >
          {percent}%
        </div>
      )}
    </div>
  );
};
