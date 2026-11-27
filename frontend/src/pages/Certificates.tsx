import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, FileText, ChevronRight, Filter, FileSpreadsheet } from "lucide-react";
import { useCertificates } from "../hooks/useCertificates";
import { Pagination } from "../components/ui/Pagination";
import { Spinner } from "../components/ui/Spinner";
import { formatDate, statusClass, statusLabel } from "../lib/utils";
import { api } from "../lib/api";

const STATUS_OPTIONS = ["", "draft", "issued", "revoked"];
const STATUS_LABELS: Record<string, string> = {
  "": "Todos", draft: "Borradores", issued: "Emitidos", revoked: "Revocados",
};

export function Certificates() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [exporting, setExporting] = useState(false);
  const { data, isLoading } = useCertificates(page, query, status);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(search);
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      if (query)  params.search = query;
      const res = await api.get("/certificates/export/excel", {
        params,
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a   = document.createElement("a");
      a.href     = url;
      a.download = `informe_glp_${new Date().toISOString().slice(0,10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Certificados GLP</h1>
          <p className="text-sm text-slate-500 mt-1">Gestiona los certificados de conformidad de conversión</p>
        </div>
        <button onClick={handleExport} disabled={exporting} className="btn-secondary">
          {exporting ? <Spinner className="h-4 w-4" /> : <FileSpreadsheet size={15} />}
          Exportar Excel
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-0">
          <div className="relative flex-1 max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por número o placa..."
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn-secondary">Buscar</button>
        </form>
        <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-200 p-1">
          <Filter size={14} className="text-slate-400 ml-1" />
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => { setStatus(s); setPage(1); }}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                status === s ? "bg-brand-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner className="h-7 w-7" /></div>
        ) : data?.items.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <FileText size={36} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">Sin certificados</p>
            <p className="text-sm mt-1">Crea uno desde el detalle de un vehículo</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left">
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">N° Certificado</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Tipo</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Placa</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Propietario</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Expedición</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Vence</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Estado</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data?.items.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs text-brand-700 font-semibold">{c.numero}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`badge ${c.tipo === "inspeccion" ? "badge-gray" : "badge-blue"} text-xs`}>
                          {c.tipo === "inspeccion" ? "Inspección" : "Conversión"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="badge badge-blue font-mono">{c.vehicle?.placa || "—"}</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 max-w-[160px] truncate">
                        {c.vehicle?.propietario || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">{formatDate(c.fecha_expedicion)}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">{formatDate(c.fecha_vencimiento)}</td>
                      <td className="px-5 py-3.5">
                        <span className={statusClass(c.status)}>{statusLabel(c.status)}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Link to={`/certificates/${c.id}`} className="btn-ghost p-1.5 rounded-lg">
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
    </div>
  );
}
