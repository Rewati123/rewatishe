"use client";

import { useState, useRef, useEffect } from "react";

const RANGES = [
  { label: "Today",         days: 1,   group: "short"  },
  { label: "Last 2 days",   days: 2,   group: "short"  },
  { label: "Last 3 days",   days: 3,   group: "short"  },
  { label: "Last 5 days",   days: 5,   group: "short"  },
  { label: "Last 7 days",   days: 7,   group: "medium" },
  { label: "Last 15 days",  days: 15,  group: "medium" },
  { label: "Last 1 month",  days: 30,  group: "long"   },
  { label: "Last 3 months", days: 90,  group: "long"   },
  { label: "Last 1 year",   days: 365, group: "long"   },
];

function fmt(d) {
  return d.toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="opacity-50">
      <rect x="1" y="3" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5 1v4M11 1v4M1 7h14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg
      width="12" height="12" viewBox="0 0 12 12" fill="none"
      className={`opacity-50 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
      <path d="M1 4l2 2 4-4" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function DateRangeDropdown({ onChange, defaultIndex = 0 }) {
  const [active, setActive] = useState(defaultIndex);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    function handle(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  function select(i) {
    setActive(i);
    setOpen(false);
    const r = RANGES[i];
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - r.days + 1);
    onChange?.({ label: r.label, days: r.days, start, end });
  }

  const r = RANGES[active];
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - r.days + 1);

  const rangeText =
    r.days === 1
      ? `Showing data for today — ${fmt(now)}`
      : `Showing data from ${fmt(start)} to ${fmt(now)}`;
  const badge = r.days === 1 ? "1 day" : `${r.days} days`;

  const groups = RANGES.map((range, i) => ({
    range,
    index: i,
    showDivider: i > 0 && range.group !== RANGES[i - 1].group,
  }));

  return (
    <div className="flex flex-col items-start gap-3 w-full">
      {/* Dropdown trigger */}
      <div className="relative" ref={wrapRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          className={[
            "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium",
            "border transition-all duration-150 cursor-pointer select-none",
            "bg-white dark:bg-gray-900",
            open
              ? "border-gray-400 dark:border-gray-500"
              : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600",
            "text-gray-800 dark:text-gray-100",
          ].join(" ")}
        >
          <CalendarIcon />
          <span>{r.label}</span>
          <ChevronIcon open={open} />
        </button>

        {/* Dropdown menu */}
        {open && (
          <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[175px] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg p-1 flex flex-col">
            {groups.map(({ range, index, showDivider }) => (
              <div key={range.label}>
                {showDivider && (
                  <div className="h-px bg-gray-100 dark:bg-gray-800 my-1 mx-1" />
                )}
                <button
                  onClick={() => select(index)}
                  className={[
                    "flex items-center justify-between w-full px-2.5 py-2 rounded-md text-[13px]",
                    "transition-colors duration-100 cursor-pointer text-left",
                    active === index
                      ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50 font-medium"
                      : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-gray-200",
                  ].join(" ")}
                >
                  <span>{range.label}</span>
                  {active === index && (
                    <span className="w-4 h-4 rounded-full bg-gray-900 dark:bg-white flex items-center justify-center flex-shrink-0">
                      <CheckIcon />
                    </span>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Result row */}
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-[13px] w-full max-w-sm">
        <span className="w-2 h-2 rounded-full bg-gray-900 dark:bg-gray-100 flex-shrink-0" />
        <span className="text-gray-500 dark:text-gray-400 flex-1">{rangeText}</span>
        <span className="ml-auto px-2.5 py-0.5 rounded-full border border-gray-200 dark:border-gray-700 text-[12px] font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 whitespace-nowrap">
          {badge}
        </span>
      </div>
    </div>
  );
}