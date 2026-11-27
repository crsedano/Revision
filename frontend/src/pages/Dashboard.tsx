import { useQuery } from "@tanstack/react-query";
import { FileText, Car, CheckCircle, Clock, XCircle } from "lucide-react";
import { api } from "../lib/api";
import { formatDate, statusClass, statusLabel } from "../lib/utils";
import { Spinner } from "../components/ui/Spinner";
import { Link } from "react-router-dom";

interface Stats {
  total_vehicles: number;
  total_certificates: number;
  issued: number;
  drafts: number;
  revoked: number;
  recent: Array<{ id: number; numero: string; status: string; fecha_expedicion: string; placa: string }>;
}

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { data, isLoading } = useQuery<Stats>({
    queryKey: ["dashboard"],
    queryFn: () => api.get("/dashboard/stats").then((r) => r.data),
  });

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner className="h-8 w-8" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Resumen general del sistema</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Car} label="Vehículos" value={data?.total_vehicles ?? 0} color="bg-brand-600" />
        <StatCard icon={FileText} label="Certificados" value={data?.total_certificates ?? 0} color="bg-slate-600" />
        <StatCard icon={CheckCircle} label="Emitidos" value={data?.issued ?? 0} color="bg-emerald-600" />
        <StatCard icon={Clock} label="Borradores" value={data?.drafts ?? 0} color="bg-amber-500" />
        <StatCard icon={XCircle} label="Revocados" value={data?.revoked ?? 0} color="bg-red-500" />
      </div>

      {/* Recent */}
      <div className="card">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-700">Certificados recientes</h2>
          <Link to="/certificates" className="text-sm text-brand-600 hover:underline">Ver todos</Link>
        </div>
        <div className="divide-y divide-slate-50">
          {data?.recent?.length === 0 && (
            <p className="p-6 text-center text-slate-400 text-sm">Sin certificados aún</p>
          )}
          {data?.recent?.map((c) => (
            <Link
              key={c.id}
              to={`/certificates/${c.id}`}
              className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center">
                  <FileText size={14} className="text-brand-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">{c.numero}</p>
                  <p className="text-xs text-slate-400">{c.placa} · {formatDate(c.fecha_expedicion)}</p>
                </div>
              </div>
              <span className={statusClass(c.status)}>{statusLabel(c.status)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
