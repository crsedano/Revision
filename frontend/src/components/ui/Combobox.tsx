import { useState, useRef, useEffect } from "react";
import { ChevronDown, X, Check } from "lucide-react";
import { cn } from "../../lib/utils";

export interface ComboOption { label: string; value: string; meta?: string; }

interface Props {
  options: ComboOption[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  allowFreeText?: boolean;  // permite escribir un valor no listado
  className?: string;
}

export function Combobox({ options, value, onChange, placeholder = "Seleccionar...", disabled, allowFreeText, className }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const display = value
    ? (options.find((o) => o.value === value)?.label ?? value)
    : "";

  const filtered = query
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleOpen = () => {
    if (disabled) return;
    setOpen(true);
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSelect = (opt: ComboOption) => {
    onChange(opt.value);
    setOpen(false);
    setQuery("");
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); setQuery(""); }
    if (e.key === "Enter" && allowFreeText && query) {
      onChange(query.toUpperCase());
      setOpen(false);
      setQuery("");
    }
    if (e.key === "Enter" && !allowFreeText && filtered.length === 1) {
      handleSelect(filtered[0]);
    }
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      {/* Trigger */}
      <div
        onClick={handleOpen}
        className={cn(
          "input flex items-center gap-2 cursor-pointer select-none",
          disabled && "opacity-50 cursor-not-allowed bg-slate-50",
          open && "ring-2 ring-brand-400 border-transparent"
        )}
      >
        {open ? (
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="flex-1 outline-none bg-transparent text-sm placeholder:text-slate-400 min-w-0"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className={cn("flex-1 text-sm truncate", !display && "text-slate-400")}>
            {display || placeholder}
          </span>
        )}
        <div className="flex items-center gap-1 flex-shrink-0">
          {value && !disabled && (
            <button type="button" onClick={handleClear} className="text-slate-400 hover:text-slate-600 p-0.5 rounded">
              <X size={12} />
            </button>
          )}
          <ChevronDown size={14} className={cn("text-slate-400 transition-transform", open && "rotate-180")} />
        </div>
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-auto animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 duration-150 ease-out origin-top">
          {allowFreeText && query && !options.find(o => o.label.toLowerCase() === query.toLowerCase()) && (
            <button
              type="button"
              onClick={() => { onChange(query.toUpperCase()); setOpen(false); setQuery(""); }}
              className="w-full text-left px-3 py-2.5 text-sm text-brand-600 hover:bg-brand-50 border-b border-slate-100 font-medium"
            >
              Usar «{query.toUpperCase()}»
            </button>
          )}
          {filtered.length === 0 ? (
            <p className="text-center py-4 text-sm text-slate-400">Sin resultados</p>
          ) : (
            filtered.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => handleSelect(opt)}
                className={cn(
                  "w-full text-left px-3 py-2.5 text-sm flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors",
                  opt.value === value && "bg-brand-50 text-brand-700"
                )}
              >
                <span className="font-medium">{opt.label}</span>
                <div className="flex items-center gap-2">
                  {opt.meta && <span className="text-xs text-slate-400">{opt.meta}</span>}
                  {opt.value === value && <Check size={13} className="text-brand-600" />}
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
