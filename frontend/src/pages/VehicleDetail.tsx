import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Edit2, Plus, Trash2, FileText, Database, Wifi } from "lucide-react";
import { useVehicle, useDeleteVehicle } from "../hooks/useVehicles";
import { useCertificates } from "../hooks/useCertificates";
import { Spinner } from "../components/ui/Spinner";
import { formatDate, statusClass, statusLabel } from "../lib/utils";
import { useToast } from "../components/ui/Toast";
import { Modal } from "../components/ui/Modal";
import { VehicleManualForm } from "../components/VehicleManualForm";
import { NewCertificateModal } from "../components/NewCertificateModal";

function VehicleField({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="py-2.5 px-4 grid grid-cols-5 gap-2 items-center border-b border-slate-50 last:border-0">
      <span className="col-span-2 text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</span>
      <span className="col-span-3 text-sm text-slate-800 font-medium">{value || <span className="text-slate-300 font-normal">S/V</span>}</span>
    </div>
  );
}

export function VehicleDetail() {
  const { plate } = useParams<{ plate: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showEdit, setShowEdit] = useState(false);
  const [showNewCert, setShowNewCert] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const { data: vehicle, isLoading } = useVehicle(plate!);
  const { data: certs } = useCertificates(1, plate!);
  const deleteMutation = useDeleteVehicle();

  const handleDelete = async () => {
    await deleteMutation.mutateAsync(plate!);
    toast("success", "Vehículo eliminado");
    navigate("/vehicles");
  };

  if (isLoading) return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;
  if (!vehicle) return <div className="text-center py-16 text-slate-500">Vehículo no encontrado</div>;

  return (
    <div className="max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/vehicles" className="btn-ghost p-1.5 rounded-lg"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono text-brand-700">{vehicle.placa}</h1>
            {vehicle.source === "scraper" ? (
              <span className="badge badge-blue"><Wifi size={10} className="mr-1" />SUNARP</span>
            ) : (
              <span className="badge badge-gray"><Database size={10} className="mr-1" />Manual</span>
            )}
          </div>
          <p className="text-slate-500 text-sm mt-0.5">{vehicle.propietario || "Sin propietario registrado"}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowEdit(true)} className="btn-secondary">
            <Edit2 size={15} /> Editar
          </button>
          <button onClick={() => setShowNewCert(true)} className="btn-primary">
            <Plus size={15} /> Nuevo certificado
          </button>
          <button onClick={() => setShowDelete(true)} className="btn-danger p-2.5 rounded-lg">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Identification */}
        <div className="card">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 rounded-t-xl">
            <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Identificación vehicular</h2>
          </div>
          <VehicleField label="Categoría" value={vehicle.categoria} />
          <VehicleField label="Marca" value={vehicle.marca} />
          <VehicleField label="Modelo" value={vehicle.modelo} />
          <VehicleField label="Versión" value={vehicle.version} />
          <VehicleField label="Año de Fabricación" value={vehicle.anio_fabricacion} />
          <VehicleField label="VIN / N° Serie" value={vehicle.vin} />
          <VehicleField label="N° de Motor" value={vehicle.num_motor} />
          <VehicleField label="Combustible" value={vehicle.combustible_original} />
        </div>

        {/* Technical specs */}
        <div className="card">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 rounded-t-xl">
            <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Especificaciones técnicas</h2>
          </div>
          <VehicleField label="N° Cilindros" value={vehicle.num_cilindros} />
          <VehicleField label="Cilindrada" value={vehicle.cilindrada ? `${vehicle.cilindrada} cm³` : undefined} />
          <VehicleField label="N° Ejes / Ruedas" value={[vehicle.num_ejes, vehicle.num_ruedas].filter(Boolean).join(" / ") || undefined} />
          <VehicleField label="N° Asientos / Pas." value={[vehicle.num_asientos, vehicle.num_pasajeros].filter(Boolean).join(" / ") || undefined} />
          <VehicleField label="Largo / Ancho / Alto" value={[vehicle.largo, vehicle.ancho, vehicle.alto].map(v => v ?? "—").join(" / ")} />
          <VehicleField label="Peso Neto (kg)" value={vehicle.peso_neto} />
          <VehicleField label="Peso Bruto (kg)" value={vehicle.peso_bruto} />
          <VehicleField label="Carga Útil (kg)" value={vehicle.carga_util} />
        </div>
      </div>

      {/* Certificates */}
      <div className="card">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-700">Certificados emitidos</h2>
          <button onClick={() => setShowNewCert(true)} className="btn-secondary text-xs py-1.5">
            <Plus size={13} /> Nuevo
          </button>
        </div>
        {(!certs?.items || certs.items.length === 0) ? (
          <div className="text-center py-10 text-slate-400">
            <FileText size={28} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">Sin certificados para este vehículo</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {certs.items.map((c) => (
              <Link key={c.id} to={`/certificates/${c.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors">
                <div>
                  <p className="text-sm font-medium text-slate-700">{c.numero}</p>
                  <p className="text-xs text-slate-400">{formatDate(c.fecha_expedicion)} · {c.taller_nombre || "—"}</p>
                </div>
                <span className={statusClass(c.status)}>{statusLabel(c.status)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Edit modal */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Editar vehículo" size="lg">
        <VehicleManualForm
          vehicle={vehicle}
          onSuccess={() => { setShowEdit(false); toast("success", "Datos actualizados"); }}
          onCancel={() => setShowEdit(false)}
        />
      </Modal>

      {/* New certificate modal */}
      <NewCertificateModal
        open={showNewCert}
        onClose={() => setShowNewCert(false)}
        vehicle={vehicle}
      />

      {/* Delete confirm */}
      <Modal open={showDelete} onClose={() => setShowDelete(false)} title="Confirmar eliminación" size="sm">
        <p className="text-slate-600 text-sm mb-6">
          ¿Eliminar el vehículo <strong>{vehicle.placa}</strong>? Esta acción no se puede deshacer.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setShowDelete(false)} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button onClick={handleDelete} disabled={deleteMutation.isPending} className="btn-danger flex-1 justify-center">
            {deleteMutation.isPending ? <Spinner className="h-4 w-4" /> : null}
            Eliminar
          </button>
        </div>
      </Modal>
    </div>
  );
}
