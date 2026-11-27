import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateVehicle, useUpdateVehicle, type Vehicle } from "../hooks/useVehicles";
import { useMarcas, useModelos, useVersiones } from "../hooks/useCatalog";
import { Combobox } from "./ui/Combobox";
import { Spinner } from "./ui/Spinner";

const schema = z.object({
  placa: z.string().min(1, "Requerido"),
  propietario: z.string().optional(),
  categoria: z.string().optional(),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  version: z.string().optional(),
  anio_fabricacion: z.string().optional(),
  vin: z.string().optional(),
  num_motor: z.string().optional(),
  num_cilindros: z.string().optional(),
  cilindrada: z.string().optional(),
  combustible_original: z.string().optional(),
  num_ejes: z.string().optional(),
  num_ruedas: z.string().optional(),
  num_asientos: z.string().optional(),
  num_pasajeros: z.string().optional(),
  largo: z.string().optional(),
  ancho: z.string().optional(),
  alto: z.string().optional(),
  peso_neto: z.string().optional(),
  peso_bruto: z.string().optional(),
  carga_util: z.string().optional(),
});
type Form = z.infer<typeof schema>;

interface Props {
  initialPlate?: string;
  vehicle?: Vehicle;
  onSuccess: (v: Vehicle) => void;
  onCancel: () => void;
}

export function VehicleManualForm({ initialPlate = "", vehicle, onSuccess, onCancel }: Props) {
  const isEdit = !!vehicle;
  const create = useCreateVehicle();
  const update = useUpdateVehicle(vehicle?.placa ?? "");
  const { data: marcas = [] } = useMarcas();

  const { control, register, handleSubmit, setValue, watch, formState: { errors } } = useForm<Form, any, Form>({
    resolver: zodResolver(schema) as any,
    defaultValues: vehicle ? {
      placa: vehicle.placa,
      propietario: vehicle.propietario ?? "",
      categoria: vehicle.categoria ?? "",
      marca: vehicle.marca ?? "",
      modelo: vehicle.modelo ?? "",
      version: vehicle.version ?? "",
      anio_fabricacion: vehicle.anio_fabricacion ?? "",
      vin: vehicle.vin ?? "",
      num_motor: vehicle.num_motor ?? "",
      num_cilindros: vehicle.num_cilindros ?? "",
      cilindrada: vehicle.cilindrada ?? "",
      combustible_original: vehicle.combustible_original ?? "",
      num_ejes: vehicle.num_ejes ?? "",
      num_ruedas: vehicle.num_ruedas ?? "",
      num_asientos: vehicle.num_asientos ?? "",
      num_pasajeros: vehicle.num_pasajeros ?? "",
      largo: vehicle.largo != null ? String(vehicle.largo) : "",
      ancho: vehicle.ancho != null ? String(vehicle.ancho) : "",
      alto: vehicle.alto != null ? String(vehicle.alto) : "",
      peso_neto: vehicle.peso_neto != null ? String(vehicle.peso_neto) : "",
      peso_bruto: vehicle.peso_bruto != null ? String(vehicle.peso_bruto) : "",
      carga_util: vehicle.carga_util != null ? String(vehicle.carga_util) : "",
    } : { placa: initialPlate },
  });

  const marcaVal = watch("marca");
  const modeloVal = watch("modelo");

  // IDs for cascading
  const marcaId = marcas.find((m) => m.nombre === marcaVal)?.id ?? null;
  const { data: modelos = [] } = useModelos(marcaId);
  const modeloId = modelos.find((m) => m.nombre === modeloVal)?.id ?? null;
  const { data: versiones = [] } = useVersiones(modeloId);

  // Auto-fill categoria when modelo selected
  useEffect(() => {
    const mod = modelos.find((m) => m.nombre === modeloVal);
    if (mod?.categoria) setValue("categoria", mod.categoria);
  }, [modeloVal, modelos, setValue]);

  // Auto-fill specs when version selected
  const versionVal = watch("version");
  useEffect(() => {
    const ver = versiones.find((v) => v.nombre === versionVal);
    if (ver) {
      if (ver.num_cilindros) setValue("num_cilindros", ver.num_cilindros);
      if (ver.cilindrada) setValue("cilindrada", ver.cilindrada);
      if (ver.combustible) setValue("combustible_original", ver.combustible);
    }
  }, [versionVal, versiones, setValue]);

  const onSubmit = async (data: Form) => {
    const payload = {
      ...data,
      placa: data.placa.toUpperCase().trim(),
      largo: data.largo ? parseFloat(data.largo) : undefined,
      ancho: data.ancho ? parseFloat(data.ancho) : undefined,
      alto: data.alto ? parseFloat(data.alto) : undefined,
      peso_neto: data.peso_neto ? parseFloat(data.peso_neto) : undefined,
      peso_bruto: data.peso_bruto ? parseFloat(data.peso_bruto) : undefined,
      carga_util: data.carga_util ? parseFloat(data.carga_util) : undefined,
    };
    const v = isEdit
      ? await update.mutateAsync(payload)
      : await create.mutateAsync(payload);
    onSuccess(v as Vehicle);
  };

  const marcaOptions = marcas.filter((m) => m.activo).map((m) => ({
    label: m.nombre,
    value: m.nombre,
    meta: m.pais_origen ?? undefined,
  }));

  const modeloOptions = modelos.filter((m) => m.activo).map((m) => ({
    label: m.nombre,
    value: m.nombre,
    meta: m.categoria ?? undefined,
  }));

  const versionOptions = versiones.filter((v) => v.activo).map((v) => ({
    label: v.nombre,
    value: v.nombre,
    meta: v.combustible ?? undefined,
  }));

  const inp = (name: keyof Form, placeholder?: string, type = "text") => (
    <input {...register(name)} type={type} placeholder={placeholder} className="input" />
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Placa + Categoría */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Placa *</label>
          <input {...register("placa")} className="input font-mono uppercase" placeholder="ABC-123" readOnly={isEdit} />
          {errors.placa && <p className="text-red-500 text-xs mt-1">{errors.placa.message}</p>}
        </div>
        <div>
          <label className="label">Categoría</label>
          <Controller name="categoria" control={control} render={({ field }) => (
            <Combobox
              options={["M1","M2","M3","N1","N2","N3","L1","L2","L3","L4","L5"].map(c => ({ label: c, value: c }))}
              value={field.value ?? ""}
              onChange={field.onChange}
              placeholder="M1, N1..."
              allowFreeText
            />
          )} />
        </div>
      </div>

      {/* Propietario */}
      <div>
        <label className="label">Propietario(s)</label>
        {inp("propietario", "APELLIDOS, Nombre / APELLIDOS, Nombre")}
      </div>

      {/* Marca → Modelo → Versión en cascada */}
      <div className="bg-brand-50 rounded-xl p-4 space-y-3 border border-brand-100">
        <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide">Identificación vehicular</p>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Marca</label>
            <Controller name="marca" control={control} render={({ field }) => (
              <Combobox
                options={marcaOptions}
                value={field.value ?? ""}
                onChange={(val) => {
                  field.onChange(val);
                  setValue("modelo", "");
                  setValue("version", "");
                  setValue("num_cilindros", "");
                  setValue("cilindrada", "");
                  setValue("combustible_original", "");
                }}
                placeholder="KIA, NISSAN..."
                allowFreeText
              />
            )} />
          </div>
          <div>
            <label className="label">Modelo</label>
            <Controller name="modelo" control={control} render={({ field }) => (
              <Combobox
                options={modeloOptions}
                value={field.value ?? ""}
                onChange={(val) => {
                  field.onChange(val);
                  setValue("version", "");
                }}
                placeholder={marcaVal ? "Seleccionar..." : "Selecciona marca primero"}
                disabled={!marcaVal}
                allowFreeText
              />
            )} />
          </div>
          <div>
            <label className="label">Versión</label>
            <Controller name="version" control={control} render={({ field }) => (
              <Combobox
                options={versionOptions}
                value={field.value ?? ""}
                onChange={field.onChange}
                placeholder={modeloVal ? "Seleccionar..." : "Selecciona modelo primero"}
                disabled={!modeloVal}
                allowFreeText
              />
            )} />
          </div>
        </div>
      </div>

      {/* Año + Motor */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Año de Fabricación</label>
          {inp("anio_fabricacion", "2011")}
        </div>
        <div>
          <label className="label">VIN / N° Serie</label>
          {inp("vin")}
        </div>
        <div>
          <label className="label">N° de Motor</label>
          {inp("num_motor")}
        </div>
      </div>

      {/* Especificaciones técnicas — se auto-llenan al escoger versión */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Combustible</label>
          <Controller name="combustible_original" control={control} render={({ field }) => (
            <Combobox
              options={["GASOLINA","DIESEL","GLP","GNV","HIBRIDO","ELECTRICO","BI-COMBUSTIBLE"].map(c => ({ label: c, value: c }))}
              value={field.value ?? ""}
              onChange={field.onChange}
              allowFreeText
            />
          )} />
        </div>
        <div>
          <label className="label">N° Cilindros</label>
          {inp("num_cilindros", "4")}
        </div>
        <div>
          <label className="label">Cilindrada (cm³)</label>
          {inp("cilindrada", "1591")}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div>
          <label className="label">N° Ejes</label>
          {inp("num_ejes", "2")}
        </div>
        <div>
          <label className="label">N° Ruedas</label>
          {inp("num_ruedas", "4")}
        </div>
        <div>
          <label className="label">N° Asientos</label>
          {inp("num_asientos", "5")}
        </div>
        <div>
          <label className="label">N° Pasajeros</label>
          {inp("num_pasajeros", "4")}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Largo (m)</label>
          {inp("largo", "4.53")}
        </div>
        <div>
          <label className="label">Ancho (m)</label>
          {inp("ancho", "1.77")}
        </div>
        <div>
          <label className="label">Alto (m)</label>
          {inp("alto", "1.46")}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="label">Peso Neto (kg)</label>
          {inp("peso_neto")}
        </div>
        <div>
          <label className="label">Peso Bruto (kg)</label>
          {inp("peso_bruto")}
        </div>
        <div>
          <label className="label">Carga Útil (kg)</label>
          {inp("carga_util")}
        </div>
      </div>

      {(create.isError || update.isError) && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
          {((create.error || update.error) as any)?.response?.data?.detail || "Error al guardar"}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1 justify-center">Cancelar</button>
        <button type="submit" disabled={create.isPending || update.isPending} className="btn-primary flex-1 justify-center">
          {(create.isPending || update.isPending) ? <Spinner className="h-4 w-4" /> : null}
          {isEdit ? "Actualizar vehículo" : "Guardar vehículo"}
        </button>
      </div>
    </form>
  );
}
