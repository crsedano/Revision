import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, AlertCircle, CheckCircle, PenLine, Wifi } from "lucide-react";
import { Modal } from "./ui/Modal";
import { Spinner } from "./ui/Spinner";
import { useLookupVehicle, useScrapeTask } from "../hooks/useVehicles";
import { VehicleManualForm } from "./VehicleManualForm";

interface Props { open: boolean; onClose: () => void; }

const PHASES = [
  { label: "Cargando SUNARP", until: 20 },
  { label: "Resolviendo captcha", until: 70 },
  { label: "Extrayendo datos", until: Infinity },
];

function ScrapingProgress({ elapsed }: { elapsed: number }) {
  const phase = PHASES.findIndex((p) => elapsed < p.until);
  const current = phase === -1 ? PHASES.length - 1 : phase;
  return (
    <div className="bg-brand-50 border border-brand-100 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Wifi size={15} className="text-brand-600 animate-pulse" />
        <span className="text-sm font-medium text-brand-700">Consultando SUNARP...</span>
        <span className="ml-auto text-xs text-brand-400 tabular-nums">{elapsed}s</span>
      </div>
      <div className="space-y-1.5">
        {PHASES.map((p, i) => (
          <div key={p.label} className="flex items-center gap-2">
            <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
              i < current ? "bg-emerald-500" :
              i === current ? "bg-brand-600" : "bg-slate-200"
            }`}>
              {i < current ? (
                <CheckCircle size={10} className="text-white" />
              ) : i === current ? (
                <Spinner className="h-2.5 w-2.5 text-white" />
              ) : null}
            </div>
            <span className={`text-xs ${
              i < current ? "text-emerald-600 line-through" :
              i === current ? "text-brand-700 font-medium" : "text-slate-400"
            }`}>{p.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VehicleSearchModal({ open, onClose }: Props) {
  const navigate = useNavigate();
  const [plate, setPlate] = useState("");
  const [taskId, setTaskId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showManual, setShowManual] = useState(false);
  const [scrapeError, setScrapeError] = useState<string | null>(null);

  const lookup = useLookupVehicle();
  const task = useScrapeTask(taskId);

  // Elapsed counter while scraping
  useEffect(() => {
    if (!taskId || task.data?.status !== "pending") return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [taskId, task.data?.status]);

  // Navigate when task completes
  useEffect(() => {
    if (task.data?.status === "done" && task.data.vehicle) {
      navigate(`/vehicles/${task.data.vehicle.placa}`);
      handleClose();
    }
    if (task.data?.status === "error") {
      setScrapeError(task.data.detail ?? "Error desconocido");
      setTaskId(null);
    }
  }, [task.data?.status]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim()) return;
    setScrapeError(null);
    setElapsed(0);
    try {
      const result = await lookup.mutateAsync(plate.trim().toUpperCase());
      if ("vehicle" in result && result.vehicle) {
        // Cache hit — navigate directly
        navigate(`/vehicles/${result.vehicle.placa}`);
        handleClose();
      } else if ("task_id" in result && result.task_id) {
        // Async scrape started
        setTaskId(result.task_id as string);
      }
    } catch {
      // HTTP error — show manual form
    }
  };

  const handleClose = () => {
    setPlate("");
    setTaskId(null);
    setElapsed(0);
    setShowManual(false);
    setScrapeError(null);
    lookup.reset();
    onClose();
  };

  if (showManual) {
    return (
      <Modal open={open} onClose={handleClose} title="Registrar vehículo manualmente" size="lg">
        <VehicleManualForm
          initialPlate={plate}
          onSuccess={(vehicle) => { navigate(`/vehicles/${vehicle.placa}`); handleClose(); }}
          onCancel={() => setShowManual(false)}
        />
      </Modal>
    );
  }

  const isPolling = !!taskId && task.data?.status === "pending";

  return (
    <Modal open={open} onClose={handleClose} title="Buscar vehículo por placa" size="sm">
      <div className="space-y-5">
        <p className="text-sm text-slate-500">
          Ingresa la placa para consultar SUNARP automáticamente.
        </p>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            value={plate}
            onChange={(e) => setPlate(e.target.value.toUpperCase())}
            placeholder="Ej: ABC-123"
            className="input font-mono uppercase flex-1"
            maxLength={10}
            disabled={isPolling}
            autoFocus
          />
          <button type="submit" disabled={lookup.isPending || isPolling || !plate.trim()} className="btn-primary">
            {lookup.isPending ? <Spinner className="h-4 w-4" /> : <Search size={16} />}
          </button>
        </form>

        {/* Scraping in progress */}
        {isPolling && <ScrapingProgress elapsed={elapsed} />}

        {/* Error from scrape task */}
        {(lookup.isError || scrapeError) && (
          <div className="space-y-3">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-amber-800">No se pudo obtener los datos de SUNARP</p>
                <p className="text-amber-600 mt-0.5">Ingresa los datos manualmente para continuar.</p>
              </div>
            </div>
            <button onClick={() => setShowManual(true)} className="btn-secondary w-full justify-center">
              <PenLine size={15} /> Ingresar datos manualmente
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
