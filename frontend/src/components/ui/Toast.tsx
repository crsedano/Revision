import { createContext, type ReactNode, useCallback, useContext, useState } from "react";
import { CheckCircle, XCircle, AlertCircle, X } from "lucide-react";
import { cn } from "../../lib/utils";

type ToastType = "success" | "error" | "info";
interface Toast { id: number; type: ToastType; message: string; hiding: boolean; }

interface ToastCtx { toast: (type: ToastType, message: string) => void; }
const Ctx = createContext<ToastCtx>({ toast: () => {} });

const DURATION = 4000;
const EXIT_MS  = 300;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const startExit = useCallback((id: number) => {
    setToasts(p => p.map(t => t.id === id ? { ...t, hiding: true } : t));
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), EXIT_MS);
  }, []);

  const toast = useCallback((type: ToastType, message: string) => {
    const id = Date.now();
    setToasts(p => [...p, { id, type, message, hiding: false }]);
    setTimeout(() => startExit(id), DURATION - EXIT_MS);
  }, [startExit]);

  const icons      = { success: CheckCircle, error: XCircle, info: AlertCircle };
  const styles     = {
    success: "bg-white border-emerald-200 shadow-emerald-100/60",
    error:   "bg-white border-red-200 shadow-red-100/60",
    info:    "bg-white border-blue-200 shadow-blue-100/60",
  };
  const iconColors = { success: "text-emerald-500", error: "text-red-500", info: "text-blue-500" };
  const textColors = { success: "text-emerald-900", error: "text-red-900", info: "text-blue-900" };
  const bars       = { success: "bg-emerald-400", error: "bg-red-400", info: "bg-blue-400" };

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 w-80 pointer-events-none">
        {toasts.map((t) => {
          const Icon = icons[t.type];
          return (
            <div
              key={t.id}
              data-state={t.hiding ? "closed" : "open"}
              className={cn(
                "relative flex items-start gap-3 px-4 py-3.5 rounded-xl border shadow-lg overflow-hidden pointer-events-auto",
                styles[t.type],
                // enter — fires once on initial mount (new DOM node each time)
                "animate-in slide-in-from-right-5 fade-in",
                // exit — fires when data-state switches to closed
                "data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right-5 data-[state=closed]:fade-out",
                "duration-300 fill-mode-both"
              )}
            >
              <Icon size={17} className={cn("flex-shrink-0 mt-0.5", iconColors[t.type])} />
              <span className={cn("flex-1 text-sm font-medium leading-snug", textColors[t.type])}>
                {t.message}
              </span>
              <button
                onClick={() => startExit(t.id)}
                className="flex-shrink-0 opacity-40 hover:opacity-80 transition-opacity"
              >
                <X size={14} />
              </button>
              {/* Drain bar */}
              <span
                className={cn("absolute bottom-0 left-0 h-[2px]", bars[t.type])}
                style={{
                  animation: t.hiding ? "none" : `shrink ${DURATION - EXIT_MS}ms linear forwards`,
                  width: "100%",
                }}
              />
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
