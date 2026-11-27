import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, ChevronRight, ChevronLeft, Check } from "lucide-react";
import { Modal } from "./ui/Modal";
import { Spinner } from "./ui/Spinner";
import { DateInput } from "./ui/DateInput";
import { Select } from "./ui/Select";
import { useCreateCertificate } from "../hooks/useCertificates";
import { useSedes } from "../hooks/useSedes";
import { useToast } from "./ui/Toast";
import { useAuth } from "../store/auth";
import type { Vehicle } from "../hooks/useVehicles";

const compSchema = z.object({
  item: z.number(),
  componente: z.string().min(1),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  num_serie: z.string().optional(),
});

const schema = z.object({
  tipo: z.enum(["conversion", "inspeccion"]).default("conversion"),
  sede_id: z.string().optional(),
  combustible_convertido: z.string().default("BI-COMBUSTIBLE GLP"),
  peso_neto_convertido: z.string().optional(),
  carga_util_convertido: z.string().optional(),
  fecha_expedicion: z.string().min(1, "Requerido"),
  fecha_vencimiento: z.string().optional(),
  observaciones: z.string().optional(),
  components: z.array(compSchema).default([]),
});
type Form = z.infer<typeof schema>;

const STEPS = ["Emisión", "Componentes GLP", "Fechas", "Resumen"];

interface Props { open: boolean; onClose: () => void; vehicle: Vehicle; }

export function NewCertificateModal({ open, onClose, vehicle }: Props) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [sedeError, setSedeError] = useState("");
  const create = useCreateCertificate();
  const { user } = useAuth();
  const { data: allSedes = [] } = useSedes();
  const isAdmin = user?.role === "admin";
  const sedes = isAdmin
    ? allSedes
    : allSedes.filter((s) => user?.sede_ids?.includes(s.id));

  const autoSede = !isAdmin && sedes.length === 1 ? String(sedes[0].id) : undefined;
  const form = useForm<Form, any, Form>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      tipo: "conversion",
      sede_id: autoSede,
      combustible_convertido: "BI-COMBUSTIBLE GLP",
      components: [
        { item: 1, componente: "Cilindro", marca: "", modelo: "", num_serie: "" },
        { item: 2, componente: "Regulador", marca: "", modelo: "", num_serie: "" },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "components" });

  const handleSubmit = async (data: Form) => {
    const payload = {
      vehicle_id: vehicle.id,
      ...data,
      sede_id: data.sede_id ? parseInt(data.sede_id) : undefined,
      combustible_original: vehicle.combustible_original || "GASOLINA",
      peso_neto_original: vehicle.peso_neto,
      carga_util_original: vehicle.carga_util,
      peso_neto_convertido: data.peso_neto_convertido ? parseFloat(data.peso_neto_convertido) : undefined,
      carga_util_convertido: data.carga_util_convertido ? parseFloat(data.carga_util_convertido) : undefined,
      components: data.components.map((c, i) => ({ ...c, item: i + 1 })),
    };
    const cert = await create.mutateAsync(payload as any);
    toast("success", `Certificado ${(cert as any).numero} creado`);
    navigate(`/certificates/${(cert as any).id}`);
    onClose();
  };

  const handleClose = () => { setStep(0); form.reset(); setSedeError(""); onClose(); };

  const inp = (name: any, placeholder?: string, type = "text") => (
    <input {...form.register(name)} type={type} placeholder={placeholder} className="input" />
  );

  const vals = form.watch();
  const tipoValue = form.watch("tipo");

  return (
    <Modal open={open} onClose={handleClose} title={tipoValue === "inspeccion" ? "Nueva Inspección GLP" : "Nuevo Certificado de Conversión GLP"} size="xl">
      {/* Step indicator */}
      <div className="flex items-center gap-1 mb-6">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-1 flex-1">
            <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-colors ${
              i < step ? "bg-emerald-500 text-white" :
              i === step ? "bg-brand-700 text-white" :
              "bg-slate-200 text-slate-500"
            }`}>
              {i < step ? <Check size={12} /> : i + 1}
            </div>
            <span className={`text-xs font-medium hidden sm:block ${i === step ? "text-brand-700" : "text-slate-400"}`}>{s}</span>
            {i < STEPS.length - 1 && <div className={`flex-1 h-px mx-1 ${i < step ? "bg-emerald-400" : "bg-slate-200"}`} />}
          </div>
        ))}
      </div>

      <form onSubmit={form.handleSubmit(handleSubmit)}>
        {/* Vehículo header */}
        <div className="bg-brand-50 rounded-xl p-3 mb-5 flex items-center gap-3">
          <div className="bg-brand-700 text-white rounded-lg px-3 py-1.5 font-mono font-bold text-sm">{vehicle.placa}</div>
          <div className="text-sm text-brand-700">
            <span className="font-medium">{vehicle.marca} {vehicle.modelo}</span>
            {vehicle.propietario && <span className="text-brand-500 ml-2">· {vehicle.propietario}</span>}
          </div>
        </div>

        {/* Step 0 — Emisión */}
        {step === 0 && (
          <div className="space-y-4">
            {/* Tipo de certificado */}
            <div>
              <label className="label">Tipo de certificado <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: "conversion", label: "Conversión a GLP", desc: "Primera conversión del vehículo" },
                  { value: "inspeccion", label: "Inspección Anual GLP", desc: "Vehículo ya convertido" },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                      tipoValue === opt.value
                        ? "border-brand-600 bg-brand-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      value={opt.value}
                      {...form.register("tipo")}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-700">{opt.label}</p>
                      <p className="text-xs text-slate-400">{opt.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {sedes.length > 0 && (
              <div>
                <label className="label">
                  Sede que emite
                  {sedes.length > 1 && <span className="text-red-500 ml-1">*</span>}
                </label>
                <Select
                  value={form.watch("sede_id") ?? ""}
                  onChange={(v) => { form.setValue("sede_id", v); if (v) setSedeError(""); }}
                  error={sedeError}
                  options={[
                    ...(sedes.length > 1 ? [{ value: "", label: "— Seleccionar sede —" }] : []),
                    ...sedes.map((s) => ({ value: String(s.id), label: s.nombre + (s.ciudad ? ` (${s.ciudad})` : "") })),
                  ]}
                />
              </div>
            )}
            {tipoValue === "conversion" && (
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Combustible convertido</label>
                  {inp("combustible_convertido", "BI-COMBUSTIBLE GLP")}
                </div>
                <div>
                  <label className="label">Peso neto nuevo (kg)</label>
                  {inp("peso_neto_convertido", vehicle.peso_neto?.toString())}
                </div>
                <div>
                  <label className="label">Carga útil nueva (kg)</label>
                  {inp("carga_util_convertido", vehicle.carga_util?.toString())}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 1 — Components */}
        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Registra los componentes GLP instalados en el vehículo.</p>
            {fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-12 gap-2 items-start bg-slate-50 p-3 rounded-xl">
                <span className="col-span-1 text-center text-xs font-bold text-slate-500 pt-2.5">{i + 1}</span>
                <div className="col-span-3">
                  <input {...form.register(`components.${i}.componente`)} placeholder="Componente" className="input text-sm" />
                </div>
                <div className="col-span-3">
                  <input {...form.register(`components.${i}.marca`)} placeholder="Marca" className="input text-sm" />
                </div>
                <div className="col-span-3">
                  <input {...form.register(`components.${i}.modelo`)} placeholder="Modelo / Capacidad" className="input text-sm" />
                </div>
                <div className="col-span-1">
                  <input {...form.register(`components.${i}.num_serie`)} placeholder="N° Serie" className="input text-sm" />
                </div>
                <button type="button" onClick={() => remove(i)} className="col-span-1 btn-ghost p-1.5 rounded text-red-400">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => append({ item: fields.length + 1, componente: "", marca: "", modelo: "", num_serie: "" })}
              className="btn-secondary text-sm"
            >
              <Plus size={14} /> Agregar componente
            </button>
          </div>
        )}

        {/* Step 2 — Signatures & Date */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Fecha de expedición <span className="text-red-500">*</span></label>
                <DateInput
                  value={form.watch("fecha_expedicion") ?? ""}
                  max={form.watch("fecha_vencimiento") || undefined}
                  error={form.formState.errors.fecha_expedicion?.message}
                  onChange={(v) => form.setValue("fecha_expedicion", v, { shouldValidate: true })}
                />
              </div>
              <div>
                <label className="label">Fecha de vencimiento</label>
                <DateInput
                  value={form.watch("fecha_vencimiento") ?? ""}
                  min={form.watch("fecha_expedicion") || undefined}
                  onChange={(v) => form.setValue("fecha_vencimiento", v)}
                />
              </div>
            </div>
            <div>
              <label className="label">Observaciones adicionales</label>
              <textarea {...form.register("observaciones")} className="input resize-none" rows={3} placeholder="Observaciones adicionales..." />
            </div>
          </div>
        )}

        {/* Step 3 — Summary */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="card p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase">Taller</p>
                <p className="text-slate-400 text-xs italic">Se usarán los datos de Configuración general</p>
              </div>
              <div className="card p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase">Fechas</p>
                <p><span className="text-slate-500">Expedición:</span> <strong>{vals.fecha_expedicion}</strong></p>
                <p><span className="text-slate-500">Vence:</span> {vals.fecha_vencimiento || "No especificado"}</p>
              </div>
            </div>
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">Componentes GLP</p>
              {vals.components?.length === 0 ? (
                <p className="text-slate-400 text-sm">Sin componentes</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-xs text-slate-500">
                    <tr><th className="text-left pb-2">#</th><th className="text-left pb-2">Componente</th><th className="text-left pb-2">Marca</th><th className="text-left pb-2">Modelo</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {vals.components?.map((c, i) => (
                      <tr key={i}>
                        <td className="py-1.5 text-slate-400">{i + 1}</td>
                        <td className="py-1.5 font-medium">{c.componente}</td>
                        <td className="py-1.5 text-slate-600">{c.marca}</td>
                        <td className="py-1.5 text-slate-600">{c.modelo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {create.isError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                {(create.error as any)?.response?.data?.detail || "Error al crear"}
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3 mt-6 pt-4 border-t border-slate-100">
          {step > 0 && (
            <button type="button" onClick={() => setStep(s => s - 1)} className="btn-secondary">
              <ChevronLeft size={16} /> Anterior
            </button>
          )}
          <div className="flex-1" />
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={async () => {
                if (step === 0 && sedes.length > 1 && !form.getValues("sede_id")) {
                  setSedeError("Selecciona la sede que emite el certificado");
                  return;
                }
                const triggerFields: (keyof Form)[] = step === 2 ? ["fecha_expedicion"] : [];
                const ok = triggerFields.length === 0 || await form.trigger(triggerFields);
                if (ok) setStep(s => s + 1);
              }}
              className="btn-primary"
            >
              Siguiente <ChevronRight size={16} />
            </button>
          ) : (
            <button type="submit" disabled={create.isPending} className="btn-primary">
              {create.isPending ? <Spinner className="h-4 w-4" /> : <Check size={16} />}
              Crear certificado
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
