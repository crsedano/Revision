import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Save } from "lucide-react";
import { Modal } from "./ui/Modal";
import { Spinner } from "./ui/Spinner";
import { DateInput } from "./ui/DateInput";
import { useUpdateCertificate } from "../hooks/useCertificates";
import { useToast } from "./ui/Toast";
import type { Certificate } from "../hooks/useCertificates";

const compSchema = z.object({
  item: z.number(),
  componente: z.string().min(1),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  num_serie: z.string().optional(),
});

const schema = z.object({
  taller_nombre: z.string().optional(),
  taller_ruc: z.string().optional(),
  taller_direccion: z.string().optional(),
  combustible_original: z.string().optional(),
  peso_neto_original: z.string().optional(),
  carga_util_original: z.string().optional(),
  combustible_convertido: z.string().optional(),
  peso_neto_convertido: z.string().optional(),
  carga_util_convertido: z.string().optional(),
  fecha_expedicion: z.string().min(1, "Requerido"),
  fecha_vencimiento: z.string().optional(),
  nombre_gerente: z.string().optional(),
  cargo_gerente: z.string().optional(),
  nombre_ingeniero: z.string().optional(),
  cip_ingeniero: z.string().optional(),
  observaciones: z.string().optional(),
  components: z.array(compSchema).default([]),
});
type Form = z.infer<typeof schema>;

interface Props { open: boolean; onClose: () => void; cert: Certificate; }

export function EditCertificateModal({ open, onClose, cert }: Props) {
  const { toast } = useToast();
  const update = useUpdateCertificate(cert.id);

  const form = useForm<Form, any, Form>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      taller_nombre: cert.taller_nombre ?? "",
      taller_ruc: cert.taller_ruc ?? "",
      taller_direccion: cert.taller_direccion ?? "",
      combustible_original: cert.combustible_original ?? "",
      peso_neto_original: cert.peso_neto_original?.toString() ?? "",
      carga_util_original: cert.carga_util_original?.toString() ?? "",
      combustible_convertido: cert.combustible_convertido ?? "BI-COMBUSTIBLE GLP",
      peso_neto_convertido: cert.peso_neto_convertido?.toString() ?? "",
      carga_util_convertido: cert.carga_util_convertido?.toString() ?? "",
      fecha_expedicion: cert.fecha_expedicion ?? "",
      fecha_vencimiento: cert.fecha_vencimiento ?? "",
      nombre_gerente: cert.nombre_gerente ?? "",
      cargo_gerente: cert.cargo_gerente ?? "",
      nombre_ingeniero: cert.nombre_ingeniero ?? "",
      cip_ingeniero: cert.cip_ingeniero ?? "",
      observaciones: cert.observaciones ?? "",
      components: cert.components.map(c => ({
        item: c.item,
        componente: c.componente,
        marca: c.marca ?? "",
        modelo: c.modelo ?? "",
        num_serie: c.num_serie ?? "",
      })),
    },
  });

  // Re-populate when cert changes
  useEffect(() => {
    form.reset({
      taller_nombre: cert.taller_nombre ?? "",
      taller_ruc: cert.taller_ruc ?? "",
      taller_direccion: cert.taller_direccion ?? "",
      combustible_original: cert.combustible_original ?? "",
      peso_neto_original: cert.peso_neto_original?.toString() ?? "",
      carga_util_original: cert.carga_util_original?.toString() ?? "",
      combustible_convertido: cert.combustible_convertido ?? "BI-COMBUSTIBLE GLP",
      peso_neto_convertido: cert.peso_neto_convertido?.toString() ?? "",
      carga_util_convertido: cert.carga_util_convertido?.toString() ?? "",
      fecha_expedicion: cert.fecha_expedicion ?? "",
      fecha_vencimiento: cert.fecha_vencimiento ?? "",
      nombre_gerente: cert.nombre_gerente ?? "",
      cargo_gerente: cert.cargo_gerente ?? "",
      nombre_ingeniero: cert.nombre_ingeniero ?? "",
      cip_ingeniero: cert.cip_ingeniero ?? "",
      observaciones: cert.observaciones ?? "",
      components: cert.components.map(c => ({
        item: c.item,
        componente: c.componente,
        marca: c.marca ?? "",
        modelo: c.modelo ?? "",
        num_serie: c.num_serie ?? "",
      })),
    });
  }, [cert.id]);

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "components" });

  const handleSubmit = async (data: Form) => {
    const payload = {
      ...data,
      peso_neto_original: data.peso_neto_original ? parseFloat(data.peso_neto_original) : undefined,
      carga_util_original: data.carga_util_original ? parseFloat(data.carga_util_original) : undefined,
      peso_neto_convertido: data.peso_neto_convertido ? parseFloat(data.peso_neto_convertido) : undefined,
      carga_util_convertido: data.carga_util_convertido ? parseFloat(data.carga_util_convertido) : undefined,
      components: data.components.map((c, i) => ({ ...c, item: i + 1 })),
    };
    await update.mutateAsync(payload as any);
    toast("success", "Certificado actualizado");
    onClose();
  };

  const inp = (name: any, placeholder?: string, type = "text") => (
    <input {...form.register(name)} type={type} placeholder={placeholder} className="input" />
  );

  return (
    <Modal open={open} onClose={onClose} title={`Editar ${cert.numero}`} size="xl">
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">

        {/* Taller */}
        <section>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Taller de conversión</h3>
          <div className="space-y-3">
            <div>
              <label className="label">Nombre del taller</label>
              {inp("taller_nombre", "SERVICIO EXPERT E.I.R.L.")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">RUC</label>{inp("taller_ruc", "20...")}</div>
              <div><label className="label">Dirección</label>{inp("taller_direccion")}</div>
            </div>
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Pesos y combustible */}
        <section>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Pesos y combustible</h3>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="label">Combustible original</label>{inp("combustible_original", "GASOLINA")}</div>
            <div><label className="label">Peso neto original (kg)</label>{inp("peso_neto_original")}</div>
            <div><label className="label">Carga útil original (kg)</label>{inp("carga_util_original")}</div>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-3">
            <div><label className="label">Combustible convertido</label>{inp("combustible_convertido", "BI-COMBUSTIBLE GLP")}</div>
            <div><label className="label">Peso neto nuevo (kg)</label>{inp("peso_neto_convertido")}</div>
            <div><label className="label">Carga útil nueva (kg)</label>{inp("carga_util_convertido")}</div>
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Componentes */}
        <section>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Componentes GLP instalados</h3>
          <div className="space-y-2">
            {fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl">
                <span className="col-span-1 text-center text-xs font-bold text-slate-400">{i + 1}</span>
                <div className="col-span-3">
                  <input {...form.register(`components.${i}.componente`)} placeholder="Componente" className="input text-sm" />
                </div>
                <div className="col-span-2">
                  <input {...form.register(`components.${i}.marca`)} placeholder="Marca" className="input text-sm" />
                </div>
                <div className="col-span-4">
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
        </section>

        <hr className="border-slate-100" />

        {/* Fechas y firmas */}
        <section>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Fechas y firmas</h3>
          <div className="grid grid-cols-2 gap-4 mb-3">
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
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div><label className="label">Nombre del gerente</label>{inp("nombre_gerente", "Nombre completo")}</div>
            <div><label className="label">Cargo</label>{inp("cargo_gerente", "GERENTE GENERAL")}</div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div><label className="label">Nombre del ingeniero</label>{inp("nombre_ingeniero", "Nombre completo")}</div>
            <div><label className="label">CIP N°</label>{inp("cip_ingeniero", "123456")}</div>
          </div>
          <div>
            <label className="label">Observaciones adicionales</label>
            <textarea {...form.register("observaciones")} className="input resize-none" rows={3} />
          </div>
        </section>

        {update.isError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
            {(update.error as any)?.response?.data?.detail || "Error al guardar"}
          </div>
        )}

        <div className="flex gap-3 pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button type="submit" disabled={update.isPending} className="btn-primary flex-1 justify-center">
            {update.isPending ? <Spinner className="h-4 w-4" /> : <Save size={15} />}
            Guardar cambios
          </button>
        </div>
      </form>
    </Modal>
  );
}
