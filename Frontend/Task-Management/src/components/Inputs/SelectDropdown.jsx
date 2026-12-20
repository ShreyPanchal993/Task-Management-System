import React, { useEffect, useMemo, useRef, useState } from "react";
import { LuCheck, LuChevronDown } from "react-icons/lu";

const VARIANT_STYLES = {
    default: {
        wrapper: "relative w-full mt-2",
        button: "w-full h-[50px] text-sm px-4 py-3.5 rounded-2xl",
        menu: "w-full mt-2 rounded-2xl",
    },
    form: {
        wrapper: "relative w-full",
        button: "w-full h-[46px] text-sm px-3.5 py-2.5 rounded-2xl",
        menu: "w-full mt-1.5 rounded-2xl",
    },
    compact: {
        wrapper: "relative inline-block",
        button: "text-xs font-medium px-3 py-2 rounded-xl gap-2",
        menu: "min-w-[150px] mt-1.5 rounded-xl",
    },
    pill: {
        wrapper: "relative inline-block",
        button: "text-xs font-medium pl-3.5 pr-3 py-2 rounded-full gap-2",
        menu: "min-w-[170px] mt-1.5 rounded-2xl",
    },
    badge: {
        wrapper: "relative inline-block",
        button: "text-[11px] font-semibold px-3 py-1 rounded-full gap-1.5",
        menu: "min-w-[140px] mt-1.5 rounded-xl",
    },
};

const SelectDropdown = ({
    options = [],
    value,
    onChange,
    placeholder = "Select...",
    variant = "default",
    disabled = false,
    ariaLabel,
    className = "",
    buttonClassName = "",
    menuClassName = "",
    align = "left",
    stopPropagation = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    const normalizedOptions = useMemo(
        () =>
            options.map((opt) =>
                typeof opt === "object" && opt !== null
                    ? opt
                    : { label: String(opt), value: opt }
            ),
        [options]
    );

    const selectedOption = normalizedOptions.find((opt) => opt.value === value);
    const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.default;

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleOutsideClick = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const handleSelect = (optionValue, event) => {
        if (stopPropagation) {
            event.stopPropagation();
        }
        onChange(optionValue);
        setIsOpen(false);
    };

    return (
        <div
            ref={containerRef}
            className={`${styles.wrapper} ${className}`}
            onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
            onKeyDown={stopPropagation ? (e) => e.stopPropagation() : undefined}
        >
            <button
                type="button"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                onClick={(e) => {
                    if (stopPropagation) e.stopPropagation();
                    if (!disabled) setIsOpen((prev) => !prev);
                }}
                className={`outline-none flex justify-between items-center border cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed ${styles.button} ${buttonClassName}`}
                style={
                    variant === "badge"
                        ? { borderColor: isOpen ? "var(--primary)" : "transparent" }
                        : {
                              color: "var(--text-strong)",
                              background: variant === "default" ? "var(--surface-1)" : "var(--surface-2)",
                              borderColor: isOpen ? "var(--primary)" : "var(--border-soft)",
                          }
                }
            >
                <span className="truncate">
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <LuChevronDown
                    className={`w-3.5 h-3.5 shrink-0 opacity-75 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-primary" : ""
                    }`}
                />
            </button>

            {isOpen && (
                <div
                    role="listbox"
                    className={`absolute z-40 shadow-xl border overflow-hidden backdrop-blur-xl max-h-60 overflow-y-auto py-1 ${
                        align === "right" ? "right-0" : "left-0"
                    } ${styles.menu} ${menuClassName}`}
                    style={{ background: "var(--popover-bg)", borderColor: "var(--border-soft)" }}
                >
                    {normalizedOptions.map((option) => {
                        const isSelected = option.value === value;
                        return (
                            <button
                                key={String(option.value)}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={(e) => handleSelect(option.value, e)}
                                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                                    isSelected
                                        ? "bg-primary/10 text-primary font-semibold"
                                        : "text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5"
                                }`}
                            >
                                <span className="truncate">{option.label}</span>
                                {isSelected && <LuCheck className="w-3.5 h-3.5 shrink-0 text-primary" />}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default SelectDropdown;
