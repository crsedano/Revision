import { useState } from "react";
import { Building2, MapPin, Plus, Pencil, Trash2, Save, ShieldCheck } from "lucide-react";
import { useEmpresa, useUpdateEmpresa } from "../hooks/useEmpresa";
import { useSedes, useCreateSede, useUpdateSede, useDeleteSede } from "../hooks/useSedes";
import type { Sede } from "../hooks/useSedes";
import { Spinner } from "../components/ui/Spinner";
import { Modal } from "../components/ui/Modal";
import { useToast } from "../components/ui/Toast";
import { api } from "../lib/api";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function EmpresaTab() {
  const { data: emp, isLoading } = useEmpresa();
  const update = useUpdateEmpresa();
  const { toast } = useToast();
  const [form, setForm] = useState<Record<string, string> | null>(null);

  const values = form ?? {
    razon_social: emp?.razon_social ?? "",
    ruc: emp?.ruc ?? "",
    direccion: emp?.direccion ?? "",
    telefono: emp?.telefono ?? "",
    email: emp?.email ?? "",
    website: emp?.website ?? "",
    resolucion_directorial: emp?.resolucion_directorial ?? "",
  };

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...(prev ?? values), [k]: e.target.value }));

  if (isLoading) return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;

  const handleSave = async () => {
    if (!form) return;
    await update.mutateAsync(form as any);
    toast("success", "Configuración guardada");
    setForm(null);
  };

  const inp = (k: string, placeholder?: string) => (
    <input value={values[k]} onChange={set(k)} placeholder={placeholder} className="input" />
  );

  return (
    <div className="max-w-2xl space-y-5">
      <div className="card p-6 space-y-4">
        <h3 className="font-semibold text-slate-700">Datos de la empresa</h3>
        <Field label="Razón social *">{inp("razon_social", "RTV CENTRO PERU S.A.C.")}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="RUC">{inp("ruc", "20XXXXXXXXX")}</Field>
          <Field label="Teléfono">{inp("telefono", "(01) 123-4567")}</Field>
        </div>
        <Field label="Dirección">{inp("direccion", "Av. Ejemplo 123, Lima")}</Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Correo electrónico">{inp("email", "info@empresa.pe")}</Field>
          <Field label="Sitio web">{inp("website", "www.empresa.pe")}</Field>
        </div>
        <Field label="N° Resolución Directorial">{inp("resolucion_directorial", "RD-001-2024")}</Field>
      </div>

      {update.isError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
          {(update.error as any)?.response?.data?.detail || "Error al guardar"}
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={!form || update.isPending}
          className="btn-primary"
        >
          {update.isPending ? <Spinner className="h-4 w-4" /> : <Save size={15} />}
          Guardar cambios
        </button>
      </div>
    </div>
  );
}

interface SedeModalProps {
  open: boolean;
  onClose: () => void;
  sede?: Sede | null;
}

function SedeModal({ open, onClose, sede }: SedeModalProps) {
  const { toast } = useToast();
  const create = useCreateSede();
  const update = useUpdateSede(sede?.id ?? 0);

  const [form, setForm] = useState({
    nombre: sede?.nombre ?? "",
    direccion: sede?.direccion ?? "",
    ciudad: sede?.ciudad ?? "",
    telefono: sede?.telefono ?? "",
    activo: sede?.activo ?? true,
  });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.nombre.trim()) return;
    if (sede) {
      await update.mutateAsync(form);
      toast("success", "Sede actualizada");
    } else {
      await create.mutateAsync(form);
      toast("success", "Sede creada");
    }
    onClose();
  };

  const isLoading = create.isPending || update.isPending;
  const inp = (k: string, placeholder?: string) => (
    <input value={(form as any)[k]} onChange={set(k)} placeholder={placeholder} className="input" />
  );

  return (
    <Modal open={open} onClose={onClose} title={sede ? "Editar sede" : "Nueva sede"} size="sm">
      <div className="space-y-4">
        <div>
          <label className="label">Nombre de la sede *</label>
          {inp("nombre", "Sede Principal")}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Ciudad</label>{inp("ciudad", "Lima")}</div>
          <div><label className="label">Teléfono</label>{inp("telefono")}</div>
        </div>
        <div><label className="label">Dirección</label>{inp("direccion")}</div>
      </div>
      <div className="flex gap-3 mt-6 pt-4 border-t border-slate-100">
        <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancelar</button>
        <button onClick={handleSubmit} disabled={isLoading || !form.nombre.trim()} className="btn-primary flex-1 justify-center">
          {isLoading ? <Spinner className="h-4 w-4" /> : <Save size={15} />}
          {sede ? "Guardar" : "Crear"}
        </button>
      </div>
    </Modal>
  );
}

function SedesTab() {
  const { data: sedes = [], isLoading } = useSedes(true);
  const deleteSede = useDeleteSede();
  const { toast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Sede | null>(null);

  const handleDelete = async (s: Sede) => {
    if (!confirm(`¿Desactivar la sede "${s.nombre}"?`)) return;
    await deleteSede.mutateAsync(s.id);
    toast("info", `Sede "${s.nombre}" desactivada`);
  };

  if (isLoading) return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">
          Todas las sedes comparten el mismo correlativo global de certificados.
        </p>
        <button onClick={() => { setEditing(null); setShowModal(true); }} className="btn-primary">
          <Plus size={15} /> Nueva sede
        </button>
      </div>

      <div className="card divide-y divide-slate-100">
        {sedes.length === 0 ? (
          <p className="text-center py-8 text-slate-400 text-sm">Sin sedes registradas</p>
        ) : (
          sedes.map((s) => (
            <div key={s.id} className="flex items-center gap-4 px-5 py-4">
              <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${s.activo ? "bg-emerald-400" : "bg-slate-300"}`} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 text-sm">{s.nombre}</p>
                <p className="text-xs text-slate-400">
                  {[s.ciudad, s.direccion].filter(Boolean).join(" · ") || "Sin dirección"}
                </p>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => { setEditing(s); setShowModal(true); }}
                  className="btn-ghost p-1.5 rounded-lg"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => handleDelete(s)}
                  disabled={deleteSede.isPending}
                  className="btn-ghost p-1.5 rounded-lg text-red-400 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <SedeModal
        key={editing?.id ?? "new"}
        open={showModal}
        onClose={() => { setShowModal(false); setEditing(null); }}
        sede={editing}
      />
    </div>
  );
}

function AuditTab() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    try {
      const res = await api.get("/certificates/sequence-audit");
      setResult(res.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-4">
      <p className="text-sm text-slate-500">
        Verifica la integridad del correlativo: detecta saltos o duplicados en la secuencia de certificados.
      </p>
      <button onClick={run} disabled={loading} className="btn-primary">
        {loading ? <Spinner className="h-4 w-4" /> : <ShieldCheck size={15} />}
        Ejecutar auditoría
      </button>

      {result && (
        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-slate-800">{result.total}</p>
              <p className="text-xs text-slate-500 mt-1">Certificados</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{result.last_correlativo ?? "—"}</p>
              <p className="text-xs text-slate-500 mt-1">Último correlativo</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{result.sequence_current ?? "—"}</p>
              <p className="text-xs text-slate-500 mt-1">Secuencia actual (DB)</p>
            </div>
          </div>

          <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium ${
            result.is_valid ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
          }`}>
            <ShieldCheck size={16} />
            {result.is_valid ? "Secuencia íntegra — sin saltos ni duplicados" : "Se detectaron problemas en la secuencia"}
          </div>

          {result.gaps.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Saltos detectados</p>
              {result.gaps.map((g: any, i: number) => (
                <p key={i} className="text-sm text-red-600">Correlativo {g.start} — {g.end} sin registros</p>
              ))}
            </div>
          )}

          {result.duplicates.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Duplicados</p>
              {result.duplicates.map((d: any, i: number) => (
                <p key={i} className="text-sm text-red-600">Correlativo {d.correlativo} — {d.count} registros</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const TABS = [
  { id: "empresa", label: "Empresa", icon: Building2 },
  { id: "sedes", label: "Sedes", icon: MapPin },
  { id: "auditoria", label: "Auditoría", icon: ShieldCheck },
];

export function Settings() {
  const [tab, setTab] = useState("empresa");

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Configuración</h1>
        <p className="text-sm text-slate-500 mt-1">Empresa, sedes y herramientas de administración</p>
      </div>

      <div className="flex gap-1 border-b border-slate-200">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === id
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      <div>
        {tab === "empresa" && <EmpresaTab />}
        {tab === "sedes" && <SedesTab />}
        {tab === "auditoria" && <AuditTab />}
      </div>
    </div>
  );
}
