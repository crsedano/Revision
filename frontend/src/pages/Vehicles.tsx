import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, Car, Database, Wifi, ChevronRight } from "lucide-react";
import { useVehicles } from "../hooks/useVehicles";
import { Pagination } from "../components/ui/Pagination";
import { Spinner } from "../components/ui/Spinner";
import { formatDate } from "../lib/utils";
import { VehicleSearchModal } from "../components/VehicleSearchModal";

export function Vehicles() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);

  const { data, isLoading } = useVehicles(page, query);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(search);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Vehículos</h1>
          <p className="text-sm text-slate-500 mt-1">Registro de vehículos consultados</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus size={16} /> Agregar vehículo
        </button>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por placa, propietario o marca..."
            className="input pl-9"
          />
        </div>
        <button type="submit" className="btn-secondary">Buscar</button>
      </form>

      {/* Table */}
      <div className="card">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner className="h-7 w-7" /></div>
        ) : data?.items.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Car size={36} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">Sin vehículos registrados</p>
            <p className="text-sm mt-1">Agrega uno mediante búsqueda de placa</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left">
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Placa</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Propietario</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Marca / Modelo</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Año</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Fuente</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Registrado</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data?.items.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded text-xs">
                          {v.placa}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 max-w-[180px] truncate">
                        {v.propietario || <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {[v.marca, v.modelo].filter(Boolean).join(" ") || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{v.anio_fabricacion || "—"}</td>
                      <td className="px-5 py-3.5">
                        {v.source === "scraper" ? (
                          <span className="badge badge-blue"><Wifi size={10} className="mr-1" />SUNARP</span>
                        ) : (
                          <span className="badge badge-gray"><Database size={10} className="mr-1" />Manual</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 text-xs">{formatDate(v.created_at)}</td>
                      <td className="px-5 py-3.5">
                        <Link to={`/vehicles/${v.placa}`} className="btn-ghost p-1.5 rounded-lg">
                          <ChevronRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 pb-4">
              <Pagination page={data!.page} pages={data!.pages} total={data!.total} onChange={setPage} />
            </div>
          </>
        )}
      </div>

      <VehicleSearchModal open={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
}
