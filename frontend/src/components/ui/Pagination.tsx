import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";

interface Props {
  page: number;
  pages: number;
  total: number;
  onChange: (p: number) => void;
}

export function Pagination({ page, pages, total, onChange }: Props) {
  if (pages <= 1) return null;

  const range = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === pages || Math.abs(p - page) <= 2
  );

  return (
    <div className="flex items-center justify-between pt-4">
      <span className="text-sm text-slate-500">{total} registros</span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="btn-ghost p-1.5 rounded-lg disabled:opacity-30"
        >
          <ChevronLeft size={16} />
        </button>
        {range.map((p, i) => {
          const prev = range[i - 1];
          const showDots = prev && p - prev > 1;
          return (
            <span key={p} className="flex items-center gap-1">
              {showDots && <span className="text-slate-400 px-1">…</span>}
              <button
                onClick={() => onChange(p)}
                className={cn(
                  "w-8 h-8 rounded-lg text-sm font-medium transition-colors",
                  p === page ? "bg-brand-700 text-white" : "text-slate-600 hover:bg-slate-100"
                )}
              >
                {p}
              </button>
            </span>
          );
        })}
        <button
          onClick={() => onChange(page + 1)}
          disabled={page === pages}
          className="btn-ghost p-1.5 rounded-lg disabled:opacity-30"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
