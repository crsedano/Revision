import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

interface Props {
  value: string; // YYYY-MM-DD
  onChange: (val: string) => void;
  min?: string;
  max?: string;
  error?: string;
  className?: string;
}

const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const DAYS   = ["Lu","Ma","Mi","Ju","Vi","Sá","Do"];

function toDisplay(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function toISO(display: string): string | null {
  const match = display.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, d, m, y] = match;
  const date = new Date(`${y}-${m}-${d}`);
  if (isNaN(date.getTime())) return null;
  return `${y}-${m}-${d}`;
}

export function DateInput({ value, onChange, min, max, error, className = "" }: Props) {
  const [open, setOpen]           = useState(false);
  const [text, setText]           = useState(toDisplay(value));
  const [viewYear, setViewYear]   = useState(() => value ? parseInt(value.slice(0,4)) : new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => value ? parseInt(value.slice(5,7)) - 1 : new Date().getMonth());
  const [dropPos, setDropPos]     = useState({ top: 0, left: 0, width: 0 });
  const wrapperRef  = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(toDisplay(value));
    if (value) {
      setViewYear(parseInt(value.slice(0,4)));
      setViewMonth(parseInt(value.slice(5,7)) - 1);
    }
  }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        wrapperRef.current  && !wrapperRef.current.contains(e.target as Node) &&
        calendarRef.current && !calendarRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", handler); document.removeEventListener("keydown", esc); };
  }, []);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value.replace(/[^\d/]/g, "");
    // auto-insert slashes at positions 2 and 5
    if (v.length === 2 && text.length === 1) v += "/";
    if (v.length === 5 && text.length === 4) v += "/";
    if (v.length > 10) v = v.slice(0, 10);
    setText(v);
    const iso = toISO(v);
    if (iso) {
      onChange(iso);
      setViewYear(parseInt(iso.slice(0,4)));
      setViewMonth(parseInt(iso.slice(5,7)) - 1);
    } else if (v === "") {
      onChange("");
    }
  };

  const selectDay = useCallback((day: number) => {
    const m = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    const iso = `${viewYear}-${m}-${d}`;
    onChange(iso);
    setText(`${d}/${m}/${viewYear}`);
    setOpen(false);
  }, [viewYear, viewMonth, onChange]);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };
  const goToday = () => {
    const t = new Date();
    const iso = t.toISOString().slice(0, 10);
    onChange(iso);
    setText(toDisplay(iso));
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setOpen(false);
  };

  const startOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const dayISO = (day: number) => {
    const m = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${viewYear}-${m}-${d}`;
  };
  const isDisabled = (day: number) => {
    const iso = dayISO(day);
    return (!!min && iso < min) || (!!max && iso > max);
  };
  const isSelected = (day: number) => value === dayISO(day);
  const isToday    = (day: number) => new Date().toISOString().slice(0,10) === dayISO(day);

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      {/* Text field */}
      <div className={`input flex items-center gap-2 px-3 ${error ? "border-red-400 focus-within:ring-red-400" : ""}`}>
        <CalendarDays
          size={15}
          className="text-slate-400 shrink-0 cursor-pointer hover:text-brand-600 transition-colors"
          onClick={() => {
            if (wrapperRef.current) {
              const r = wrapperRef.current.getBoundingClientRect();
              setDropPos({ top: r.bottom + window.scrollY + 4, left: r.left + window.scrollX, width: r.width });
            }
            setOpen(o => !o);
          }}
        />
        <input
          type="text"
          value={text}
          onChange={handleTextChange}
          onFocus={() => {
            if (wrapperRef.current) {
              const r = wrapperRef.current.getBoundingClientRect();
              setDropPos({ top: r.bottom + window.scrollY + 4, left: r.left + window.scrollX, width: r.width });
            }
            setOpen(true);
          }}
          placeholder="dd/mm/aaaa"
          maxLength={10}
          className="flex-1 outline-none bg-transparent text-sm min-w-0"
        />
        {value && (
          <button
            type="button"
            onClick={() => { onChange(""); setText(""); }}
            className="text-slate-300 hover:text-red-400 transition-colors shrink-0"
          >
            <X size={13} />
          </button>
        )}
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}

      {/* Calendar dropdown — portal so it escapes any overflow:hidden parent */}
      {open && createPortal(
        <div
          ref={calendarRef}
          className="bg-white border border-slate-200 rounded-2xl shadow-xl p-4 w-72 select-none"
          style={{ position: "fixed", top: dropPos.top, left: dropPos.left, zIndex: 9999 }}
        >
          {/* Month/year navigation */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-700 transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2">
              <select
                value={viewMonth}
                onChange={e => setViewMonth(Number(e.target.value))}
                className="text-sm font-semibold text-slate-700 bg-transparent border-none outline-none cursor-pointer appearance-none pr-1"
              >
                {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
              </select>
              <input
                type="number"
                value={viewYear}
                onChange={e => setViewYear(Number(e.target.value))}
                className="w-16 text-sm font-semibold text-slate-700 bg-transparent border-none outline-none text-center"
              />
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-700 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 mb-1">
            {DAYS.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-slate-400 py-1">{d}</div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-y-0.5">
            {Array.from({ length: startOffset }).map((_, i) => <div key={`gap-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => (
              <button
                key={day}
                type="button"
                disabled={isDisabled(day)}
                onClick={() => selectDay(day)}
                className={`relative text-xs rounded-lg py-1.5 w-full font-medium transition-colors ${
                  isSelected(day)
                    ? "bg-brand-700 text-white"
                    : isDisabled(day)
                    ? "text-slate-300 cursor-not-allowed"
                    : "hover:bg-brand-50 text-slate-700 hover:text-brand-700"
                }`}
              >
                {day}
                {isToday(day) && !isSelected(day) && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-500" />
                )}
              </button>
            ))}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setViewYear(y => y - 1)}
              className="text-xs text-slate-400 hover:text-slate-700 transition-colors"
            >
              ← {viewYear - 1}
            </button>
            <button
              type="button"
              onClick={goToday}
              className="text-xs font-semibold text-brand-600 hover:text-brand-800 transition-colors"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setViewYear(y => y + 1)}
              className="text-xs text-slate-400 hover:text-slate-700 transition-colors"
            >
              {viewYear + 1} →
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
