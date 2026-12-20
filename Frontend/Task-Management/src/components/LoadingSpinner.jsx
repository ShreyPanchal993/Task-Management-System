import React from 'react';

const LoadingSpinner = ({
  className = "min-h-[60vh]",
  fullScreen = false,
  variant = "section",
  label = "",
}) => {
  const isFullLoader = fullScreen || variant === "full";

  if (isFullLoader) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label || "Loading Trackora"}
        className={`flex flex-col items-center justify-center gap-3.5 ${className}`}
      >
        <div className="relative flex items-center justify-center w-[72px] h-[72px]">
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 72 72" fill="none">
            <rect
              x="4"
              y="4"
              width="64"
              height="64"
              rx="20"
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="3"
            />
            <rect
              x="4"
              y="4"
              width="64"
              height="64"
              rx="20"
              strokeWidth="3"
              strokeLinecap="round"
              className="trackora-border-runner"
            />
          </svg>

          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center border shadow-sm"
            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
              <path
                className="trackora-t-top"
                d="M6 6.5H18"
                stroke="#3b82f6"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                className="trackora-t-stem"
                d="M12 6.5V18"
                stroke="#3b82f6"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <span className="text-xs tracking-[0.24em] uppercase font-semibold text-slate-700 dark:text-slate-200">
          {label || "Trackora"}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label || "Loading data"}
      className={`flex flex-col items-center justify-center gap-2.5 ${className}`}
    >
      <svg className="w-14 h-14 text-slate-400" viewBox="0 0 48 48" fill="none">
        <circle
          cx="24"
          cy="24"
          r="17"
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeWidth="2.6"
        />
        <circle
          cx="24"
          cy="24"
          r="17"
          strokeWidth="2.8"
          strokeLinecap="round"
          className="trackora-morph-circle"
        />
        <g className="trackora-morph-t">
          <path
            className="trackora-morph-t-stroke"
            d="M17 17.5H31"
            stroke="#3b82f6"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            className="trackora-morph-t-stroke"
            d="M24 17.5V31.5"
            stroke="#3b82f6"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {label && (
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      )}
    </div>
  );
};

export default LoadingSpinner;
