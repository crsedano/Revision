import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, User, RefreshCw, Filter, X } from "lucide-react";
import { api } from "../lib/api";
import { Spinner } from "../components/ui/Spinner";
import { DateInput } from "../components/ui/DateInput";
import { Select } from "../components/ui/Select";
import { useSedes } from "../hooks/useSedes";

interface SedeStat {
  sede_id: number | null;
  sede_nombre: string;
  ciudad: string;
  total: number;
  conversion: number;
  inspeccion: number;
  issued: number;
  draft: number;
  revoked: number;
}

interface UserStat {
  user_id: number;
  username: string;
  full_name: string;
  total: number;
  conversion: number;
  inspeccion: number;
  issued: number;
}

interface Report {
  por_sede: SedeStat[];
  por_usuario: UserStat[];
}

interface Filters {
  fecha_desde: string;
  fecha_hasta: string;
  tipo: string;
  status: string;
  sede_id: string;
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-semibold text-slate-600 w-6 text-right">{value}</span>
    </div>
  );
}

const EMPTY: Filters = { fecha_desde: "", fecha_hasta: "", tipo: "", status: "", sede_id: "" };

export function Reports() {
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [errors, setErrors] = useState<Partial<Filters>>({});
  const { data: sedes = [] } = useSedes(true);

  const params = Object.fromEntries(
    Object.entries(applied).filter(([, v]) => v !== "")
  );

  const { data, isLoading, isFetching } = useQuery<Report>({
    queryKey: ["report", applied],
    queryFn: () => api.get("/dashboard/report", { params }).then((r) => r.data),
  });

  const validate = (): boolean => {
    const e: Partial<Filters> = {};
    if (draft.fecha_desde && draft.fecha_hasta && draft.fecha_desde > draft.fecha_hasta) {
      e.fecha_hasta = "La fecha fin debe ser posterior a la fecha inicio";
    }
    if (draft.fecha_desde && !/^\d{4}-\d{2}-\d{2}$/.test(draft.fecha_desde)) {
      e.fecha_desde = "Formato inválido";
    }
    if (draft.fecha_hasta && !/^\d{4}-\d{2}-\d{2}$/.test(draft.fecha_hasta)) {
      e.fecha_hasta = "Formato inválido";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const apply = () => {
    if (validate()) setApplied({ ...draft });
  };

  const clear = () => {
    setDraft(EMPTY);
    setApplied(EMPTY);
    setErrors({});
  };

  const hasFilters = Object.values(applied).some((v) => v !== "");
  const maxSede = Math.max(...(data?.por_sede.map((s) => s.total) ?? [1]), 1);
  const maxUser = Math.max(...(data?.por_usuario.map((u) => u.total) ?? [1]), 1);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reportes</h1>
          <p className="text-sm text-slate-500 mt-1">Estadísticas de certificados por sede y operador</p>
        </div>
      </div>

      {/* ── Filtros ─────────────────────────────────────────────────────────── */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Filter size={15} className="text-brand-600" />
          <span className="font-semibold text-slate-700 text-sm">Filtros</span>
          {hasFilters && (
            <button onClick={clear} className="ml-auto text-xs text-slate-400 hover:text-red-500 flex items-center gap-1">
              <X size={12} /> Limpiar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Fecha desde */}
          <div>
            <label className="label">Fecha desde</label>
            <DateInput
              value={draft.fecha_desde}
              max={draft.fecha_hasta || undefined}
              error={errors.fecha_desde}
              onChange={(v) => { setDraft((d) => ({ ...d, fecha_desde: v })); setErrors((er) => ({ ...er, fecha_desde: undefined })); }}
            />
          </div>

          {/* Fecha hasta */}
          <div>
            <label className="label">Fecha hasta</label>
            <DateInput
              value={draft.fecha_hasta}
              min={draft.fecha_desde || undefined}
              error={errors.fecha_hasta}
              onChange={(v) => { setDraft((d) => ({ ...d, fecha_hasta: v })); setErrors((er) => ({ ...er, fecha_hasta: undefined })); }}
            />
          </div>

          {/* Tipo */}
          <div>
            <label className="label">Tipo</label>
            <Select
              value={draft.tipo}
              onChange={(v) => setDraft((d) => ({ ...d, tipo: v }))}
              options={[
                { value: "", label: "Todos" },
                { value: "conversion", label: "Conversión" },
                { value: "inspeccion", label: "Inspección" },
              ]}
            />
          </div>

          {/* Estado */}
          <div>
            <label className="label">Estado</label>
            <Select
              value={draft.status}
              onChange={(v) => setDraft((d) => ({ ...d, status: v }))}
              options={[
                { value: "", label: "Todos" },
                { value: "issued", label: "Emitidos" },
                { value: "draft", label: "Borradores" },
                { value: "revoked", label: "Revocados" },
              ]}
            />
          </div>

          {/* Sede */}
          <div>
            <label className="label">Sede</label>
            <Select
              value={draft.sede_id}
              onChange={(v) => setDraft((d) => ({ ...d, sede_id: v }))}
              options={[
                { value: "", label: "Todas" },
                ...sedes.map((s) => ({ value: String(s.id), label: s.nombre })),
              ]}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <button onClick={apply} disabled={isFetching} className="btn-primary">
            {isFetching ? <Spinner className="h-4 w-4" /> : <RefreshCw size={14} />}
            Aplicar
          </button>
        </div>
      </div>

      {/* Badges de filtros activos */}
      {hasFilters && (
        <div className="flex flex-wrap gap-2 text-xs">
          {applied.fecha_desde && <span className="badge badge-blue">Desde: {applied.fecha_desde}</span>}
          {applied.fecha_hasta && <span className="badge badge-blue">Hasta: {applied.fecha_hasta}</span>}
          {applied.tipo && <span className="badge badge-blue">{applied.tipo === "conversion" ? "Conversión" : "Inspección"}</span>}
          {applied.status && <span className="badge badge-blue">{{ issued: "Emitidos", draft: "Borradores", revoked: "Revocados" }[applied.status]}</span>}
          {applied.sede_id && <span className="badge badge-blue">Sede: {sedes.find((s) => String(s.id) === applied.sede_id)?.nombre}</span>}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-24"><Spinner className="h-8 w-8" /></div>
      ) : (
        <>
          {/* ── Por sede ───────────────────────────────────────────────────── */}
          <div className="card">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
              <MapPin size={16} className="text-brand-600" />
              <h2 className="font-semibold text-slate-700">Certificados por sede</h2>
              <span className="ml-auto text-xs text-slate-400">{data?.por_sede.length} sedes</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left">
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Sede</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide w-40">Total</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Conversión</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Inspección</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Emitidos</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Borradores</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Revocados</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data?.por_sede.length === 0 && (
                    <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-400">Sin resultados</td></tr>
                  )}
                  {data?.por_sede.map((s) => (
                    <tr key={s.sede_id ?? "none"} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-700">{s.sede_nombre}</p>
                        {s.ciudad && <p className="text-xs text-slate-400">{s.ciudad}</p>}
                      </td>
                      <td className="px-5 py-3.5 w-40">
                        <Bar value={s.total} max={maxSede} color="bg-brand-500" />
                      </td>
                      <td className="px-5 py-3.5"><span className="badge badge-blue">{s.conversion}</span></td>
                      <td className="px-5 py-3.5"><span className="badge badge-gray">{s.inspeccion}</span></td>
                      <td className="px-5 py-3.5"><span className="badge badge-green">{s.issued}</span></td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">{s.draft}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">{s.revoked}</td>
                    </tr>
                  ))}
                </tbody>
                {(data?.por_sede.length ?? 0) > 1 && (
                  <tfoot>
                    <tr className="bg-slate-50 font-semibold text-slate-700">
                      <td className="px-5 py-3">TOTAL</td>
                      <td className="px-5 py-3">{data?.por_sede.reduce((a, s) => a + s.total, 0)}</td>
                      <td className="px-5 py-3">{data?.por_sede.reduce((a, s) => a + s.conversion, 0)}</td>
                      <td className="px-5 py-3">{data?.por_sede.reduce((a, s) => a + s.inspeccion, 0)}</td>
                      <td className="px-5 py-3">{data?.por_sede.reduce((a, s) => a + s.issued, 0)}</td>
                      <td className="px-5 py-3">{data?.por_sede.reduce((a, s) => a + s.draft, 0)}</td>
                      <td className="px-5 py-3">{data?.por_sede.reduce((a, s) => a + s.revoked, 0)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* ── Por usuario ────────────────────────────────────────────────── */}
          <div className="card">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
              <User size={16} className="text-brand-600" />
              <h2 className="font-semibold text-slate-700">Certificados por operador</h2>
              <span className="ml-auto text-xs text-slate-400">{data?.por_usuario.length} usuarios</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left">
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Operador</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide w-40">Total</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Conversión</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Inspección</th>
                    <th className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Emitidos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data?.por_usuario.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">Sin resultados</td></tr>
                  )}
                  {data?.por_usuario.map((u) => (
                    <tr key={u.user_id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-700">{u.full_name}</p>
                        <p className="text-xs text-slate-400">@{u.username}</p>
                      </td>
                      <td className="px-5 py-3.5 w-40">
                        <Bar value={u.total} max={maxUser} color="bg-emerald-500" />
                      </td>
                      <td className="px-5 py-3.5"><span className="badge badge-blue">{u.conversion}</span></td>
                      <td className="px-5 py-3.5"><span className="badge badge-gray">{u.inspeccion}</span></td>
                      <td className="px-5 py-3.5"><span className="badge badge-green">{u.issued}</span></td>
                    </tr>
                  ))}
                </tbody>
                {(data?.por_usuario.length ?? 0) > 1 && (
                  <tfoot>
                    <tr className="bg-slate-50 font-semibold text-slate-700">
                      <td className="px-5 py-3">TOTAL</td>
                      <td className="px-5 py-3">{data?.por_usuario.reduce((a, u) => a + u.total, 0)}</td>
                      <td className="px-5 py-3">{data?.por_usuario.reduce((a, u) => a + u.conversion, 0)}</td>
                      <td className="px-5 py-3">{data?.por_usuario.reduce((a, u) => a + u.inspeccion, 0)}</td>
                      <td className="px-5 py-3">{data?.por_usuario.reduce((a, u) => a + u.issued, 0)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
