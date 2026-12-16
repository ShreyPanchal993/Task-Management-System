import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import moment from "moment";
import { LuCalendarDays, LuChevronLeft, LuChevronRight } from "react-icons/lu";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = moment.months();

/**
 * Standalone Trackora-themed Calendar grid.
 * Accepts/emits YYYY-MM-DD strings.
 */
export const CustomCalendar = ({
  value = "",
  onChange,
  minDate = "",
  maxDate = "",
  onClose,
}) => {
  const initialMoment = useMemo(() => {
    const parsed = moment(value, "YYYY-MM-DD", true);
    return parsed.isValid() ? parsed : moment();
  }, [value]);

  const [viewMonth, setViewMonth] = useState(() => initialMoment.clone().startOf("month"));

  const minMoment = useMemo(
    () => (minDate && moment(minDate, "YYYY-MM-DD", true).isValid() ? moment(minDate, "YYYY-MM-DD").startOf("day") : null),
    [minDate]
  );
  const maxMoment = useMemo(
    () => (maxDate && moment(maxDate, "YYYY-MM-DD", true).isValid() ? moment(maxDate, "YYYY-MM-DD").startOf("day") : null),
    [maxDate]
  );

  const calendarDays = useMemo(() => {
    const startOfMonth = viewMonth.clone().startOf("month");
    const endOfMonth = viewMonth.clone().endOf("month");
    const gridStart = startOfMonth.clone().startOf("isoWeek");
    const gridEnd = endOfMonth.clone().endOf("isoWeek");

    const days = [];
    const cursor = gridStart.clone();
    while (cursor.isSameOrBefore(gridEnd, "day")) {
      days.push(cursor.clone());
      cursor.add(1, "day");
    }
    return days;
  }, [viewMonth]);

  const isDisabledDay = (day) => {
    if (minMoment && day.isBefore(minMoment, "day")) return true;
    if (maxMoment && day.isAfter(maxMoment, "day")) return true;
    return false;
  };

  const today = moment().startOf("day");
  const canSelectToday = !isDisabledDay(today);

  const currentYear = viewMonth.year();
  const yearOptions = useMemo(() => {
    const base = moment().year();
    const minY = Math.min(base - 3, currentYear - 1);
    const maxY = Math.max(base + 5, currentYear + 1);
    const list = [];
    for (let y = minY; y <= maxY; y += 1) list.push(y);
    return list;
  }, [currentYear]);

  return (
    <div
      className="w-[296px] rounded-[24px] border p-3.5 shadow-[0_20px_50px_rgba(15,23,42,0.22)] animate-scale-in select-none"
      style={{
        background: "var(--popover-bg)",
        borderColor: "var(--border-soft)",
        backdropFilter: "blur(18px)",
      }}
    >
      {/* Header: Month / Year controls */}
      <div className="flex items-center justify-between gap-1.5 pb-3 border-b soft-divider">
        <button
          type="button"
          onClick={() => setViewMonth((prev) => prev.clone().subtract(1, "month"))}
          className="w-8 h-8 rounded-full border flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer shrink-0"
          style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
          aria-label="Previous month"
        >
          <LuChevronLeft className="text-sm" />
        </button>

        <div className="flex items-center gap-1">
          <select
            value={viewMonth.month()}
            onChange={(e) => setViewMonth((prev) => prev.clone().month(Number(e.target.value)))}
            className="rounded-xl border px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none cursor-pointer"
            style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
            aria-label="Select month"
          >
            {MONTHS.map((m, idx) => (
              <option key={m} value={idx} className="bg-white dark:bg-slate-900">
                {m.slice(0, 3)}
              </option>
            ))}
          </select>

          <select
            value={viewMonth.year()}
            onChange={(e) => setViewMonth((prev) => prev.clone().year(Number(e.target.value)))}
            className="rounded-xl border px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100 outline-none cursor-pointer tabular-nums"
            style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
            aria-label="Select year"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y} className="bg-white dark:bg-slate-900">
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setViewMonth((prev) => prev.clone().add(1, "month"))}
          className="w-8 h-8 rounded-full border flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer shrink-0"
          style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
          aria-label="Next month"
        >
          <LuChevronRight className="text-sm" />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 mt-3 mb-1.5">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 py-1"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((day) => {
          const iso = day.format("YYYY-MM-DD");
          const isCurrentMonth = day.month() === viewMonth.month();
          const isSelected = Boolean(value && iso === value);
          const isToday = day.isSame(today, "day");
          const disabled = isDisabledDay(day);

          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => {
                onChange?.(iso);
                onClose?.();
              }}
              className={`h-8 w-full rounded-xl text-xs font-medium tabular-nums flex items-center justify-center transition-all duration-150 ${disabled
                  ? "opacity-25 cursor-not-allowed text-slate-400"
                  : isSelected
                    ? "text-white font-semibold shadow-sm cursor-pointer"
                    : isToday
                      ? "text-primary font-semibold ring-1 ring-primary/50 hover:bg-primary/10 cursor-pointer"
                      : isCurrentMonth
                        ? "text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                        : "text-slate-400 dark:text-slate-600 hover:bg-slate-100/60 dark:hover:bg-slate-800/40 cursor-pointer"
                }`}
              style={
                isSelected
                  ? { background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-strong) 100%)" }
                  : undefined
              }
            >
              {day.date()}
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t soft-divider">
        <button
          type="button"
          disabled={!canSelectToday}
          onClick={() => {
            const todayIso = today.format("YYYY-MM-DD");
            setViewMonth(today.clone().startOf("month"));
            onChange?.(todayIso);
            onClose?.();
          }}
          className="text-xs font-semibold text-primary hover:underline disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Today
        </button>

        <button
          type="button"
          onClick={() => onClose?.()}
          className="px-2.5 py-1 rounded-full text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};

/**
 * Reusable portal-anchored DatePickerInput.
 * Supports either read-only button mode or editable text mode (e.g. DD/MM/YYYY in CreateTask).
 */
const DatePickerInput = ({
  value = "",
  onChange,
  minDate = "",
  maxDate = "",
  placeholder = "Select date",
  editable = false,
  displayValue,
  onTextChange,
  maxLength = 10,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const calendarHeight = 350;
    const calendarWidth = 296;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < calendarHeight && rect.top > spaceBelow;

    const top = openUpward
      ? Math.max(8, rect.top - calendarHeight - 8)
      : Math.min(window.innerHeight - calendarHeight - 8, rect.bottom + 8);
    const left = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - calendarWidth - 8)
    );

    setCoords({ top, left });
  };

  const toggleOpen = () => {
    if (!isOpen) {
      updatePosition();
    }
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
    };
  }, [isOpen]);

  const formattedLabel = useMemo(() => {
    if (displayValue !== undefined) return displayValue;
    if (!value) return "";
    const parsed = moment(value, "YYYY-MM-DD", true);
    return parsed.isValid() ? parsed.format("DD MMM YYYY") : value;
  }, [value, displayValue]);

  return (
    <div ref={triggerRef} className={`relative w-full ${className}`}>
      {editable ? (
        <div className="relative w-full">
          <input
            type="text"
            inputMode="numeric"
            maxLength={maxLength}
            placeholder={placeholder}
            value={formattedLabel}
            onChange={(e) => onTextChange?.(e.target.value)}
            className="form-input !mt-0 h-[50px] pr-11 tabular-nums"
          />
          <button
            type="button"
            onClick={toggleOpen}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors cursor-pointer"
            aria-label="Open calendar"
          >
            <LuCalendarDays className="text-lg" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={toggleOpen}
          className={`form-input !mt-0 h-[48px] flex items-center justify-between gap-2 text-left cursor-pointer transition-all ${isOpen ? "ring-2 ring-primary/20 border-primary" : ""
            }`}
        >
          <span className={`text-sm tabular-nums ${formattedLabel ? "text-slate-800 dark:text-slate-100" : "text-slate-400"}`}>
            {formattedLabel || placeholder}
          </span>
          <LuCalendarDays className={`text-base shrink-0 ${isOpen ? "text-primary" : "text-slate-400"}`} />
        </button>
      )}

      {isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            className="fixed z-[220]"
            style={{ top: coords.top, left: coords.left }}
          >
            <CustomCalendar
              value={value}
              minDate={minDate}
              maxDate={maxDate}
              onChange={onChange}
              onClose={() => setIsOpen(false)}
            />
          </div>,
          document.body
        )}
    </div>
  );
};

export default DatePickerInput;
