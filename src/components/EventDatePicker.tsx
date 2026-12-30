"use client";

import { useState } from "react";
import { Calendar, Plus, X } from "lucide-react";

type DateMode = "single" | "range" | "multiple";

function formatDateLabel(isoDate: string): string {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function EventDatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextValue: string) => void;
}) {
  const [mode, setMode] = useState<DateMode>("single");
  const [singleDate, setSingleDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [multiPick, setMultiPick] = useState("");
  const [multiDates, setMultiDates] = useState<string[]>([]);

  function handleSingleChange(val: string) {
    setSingleDate(val);
    onChange(formatDateLabel(val));
  }

  function handleRangeChange(nextStart: string, nextEnd: string) {
    setStartDate(nextStart);
    setEndDate(nextEnd);
    if (nextStart && nextEnd) {
      onChange(`${formatDateLabel(nextStart)} – ${formatDateLabel(nextEnd)}`);
    } else if (nextStart) {
      onChange(formatDateLabel(nextStart));
    } else {
      onChange("");
    }
  }

  function handleAddMultiDate() {
    if (!multiPick) return;
    if (multiDates.includes(multiPick)) {
      setMultiPick("");
      return;
    }
    const next = [...multiDates, multiPick].sort();
    setMultiDates(next);
    setMultiPick("");
    onChange(next.map(formatDateLabel).join(", "));
  }

  function handleRemoveMultiDate(d: string) {
    const next = multiDates.filter((item) => item !== d);
    setMultiDates(next);
    onChange(next.map(formatDateLabel).join(", "));
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "single", label: "Single Day" },
            { id: "range", label: "Date Range" },
            { id: "multiple", label: "Multiple Days" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
              mode === m.id
                ? "bg-[#121110] text-white"
                : "border border-[#E5DEC9] bg-[#FAF8F5] text-[#57514A] hover:border-[#B8924A]"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === "single" && (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0 text-[#B8924A]" />
          <input
            type="date"
            value={singleDate}
            onChange={(e) => handleSingleChange(e.target.value)}
            className="w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2 text-sm"
          />
        </div>
      )}

      {mode === "range" && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[11px] text-[#6D675F]">From</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleRangeChange(e.target.value, endDate)}
              className="mt-0.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <span className="text-[11px] text-[#6D675F]">To</span>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => handleRangeChange(startDate, e.target.value)}
              className="mt-0.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3 py-2 text-xs"
            />
          </div>
        </div>
      )}

      {mode === "multiple" && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={multiPick}
              onChange={(e) => setMultiPick(e.target.value)}
              className="w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleAddMultiDate}
              disabled={!multiPick}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#121110] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#272420] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          {multiDates.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {multiDates.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E5DEC9] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-medium text-[#121110]"
                >
                  {formatDateLabel(d)}
                  <button
                    type="button"
                    onClick={() => handleRemoveMultiDate(d)}
                    className="text-[#6D675F] hover:text-red-600"
                    aria-label={`Remove ${d}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Editable / Required Display Value */}
      <input
        type="text"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Selected date(s) appear here"
        className="w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#57514A]"
      />
    </div>
  );
}
