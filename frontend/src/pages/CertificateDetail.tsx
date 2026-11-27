import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download, CheckCircle, XCircle, FileText, Car, Pencil } from "lucide-react";
import { useCertificate, useIssueCertificate, useRevokeCertificate, useDownloadPdf } from "../hooks/useCertificates";
import { Spinner } from "../components/ui/Spinner";
import { formatDate, statusClass, statusLabel } from "../lib/utils";
import { useToast } from "../components/ui/Toast";
import { useState } from "react";
import { Modal } from "../components/ui/Modal";
import { EditCertificateModal } from "../components/EditCertificateModal";

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex justify-between py-2 border-b border-slate-50 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium text-slate-800 text-right max-w-[55%]">{value || "—"}</span>
    </div>
  );
}

export function CertificateDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [showIssue, setShowIssue] = useState(false);
  const [showRevoke, setShowRevoke] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const { data: cert, isLoading } = useCertificate(id ? parseInt(id) : null);
  const issue = useIssueCertificate();
  const revoke = useRevokeCertificate();
  const download = useDownloadPdf();

  if (isLoading) return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;
  if (!cert) return <div className="text-center py-16 text-slate-500">Certificado no encontrado</div>;

  const handleIssue = async () => {
    await issue.mutateAsync(cert.id);
    toast("success", "Certificado emitido exitosamente");
    setShowIssue(false);
  };

  const handleRevoke = async () => {
    await revoke.mutateAsync(cert.id);
    toast("info", "Certificado revocado");
    setShowRevoke(false);
  };

  return (
    <div className="max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link to="/certificates" className="btn-ghost p-1.5 rounded-lg mt-1"><ArrowLeft size={18} /></Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold font-mono text-brand-700">{cert.numero}</h1>
            <span className={statusClass(cert.status)}>{statusLabel(cert.status)}</span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Expedido el {formatDate(cert.fecha_expedicion)}
            {cert.fecha_vencimiento && ` · Vence el ${formatDate(cert.fecha_vencimiento)}`}
            {cert.sede && ` · ${cert.sede.nombre}`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {cert.status === "draft" && (
            <button onClick={() => setShowEdit(true)} className="btn-secondary">
              <Pencil size={15} /> Editar
            </button>
          )}
          {cert.status === "draft" && (
            <button onClick={() => setShowIssue(true)} className="btn-primary">
              <CheckCircle size={15} /> Emitir
            </button>
          )}
          {cert.status !== "revoked" && (
            <button onClick={() => setShowRevoke(true)} className="btn-secondary text-red-600 border-red-200 hover:bg-red-50">
              <XCircle size={15} /> Revocar
            </button>
          )}
          <button onClick={() => download.mutate(cert)} disabled={download.isPending} className="btn-secondary">
            {download.isPending ? <Spinner className="h-4 w-4" /> : <Download size={15} />}
            Descargar PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Vehicle */}
        <div className="card">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 rounded-t-xl flex items-center gap-2">
            <Car size={14} className="text-slate-500" />
            <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Vehículo</h2>
          </div>
          <div className="p-4 space-y-1">
            {cert.vehicle && (
              <>
                <div className="text-center mb-3">
                  <span className="bg-brand-50 text-brand-700 font-mono font-bold px-4 py-1.5 rounded-lg text-lg">{cert.vehicle.placa}</span>
                </div>
                <Field label="Propietario" value={cert.vehicle.propietario} />
                <Field label="Marca / Modelo" value={[cert.vehicle.marca, cert.vehicle.modelo].filter(Boolean).join(" ") || undefined} />
                <Field label="Año" value={cert.vehicle.anio_fabricacion} />
                <Field label="VIN" value={cert.vehicle.vin} />
                <Field label="N° Motor" value={cert.vehicle.num_motor} />
              </>
            )}
            {cert.vehicle && (
              <Link to={`/vehicles/${cert.vehicle.placa}`} className="btn-ghost text-xs mt-2 w-full justify-center">
                Ver vehículo completo
              </Link>
            )}
          </div>
        </div>

        {/* Certificate data */}
        <div className="card">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 rounded-t-xl flex items-center gap-2">
            <FileText size={14} className="text-slate-500" />
            <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Certificado</h2>
          </div>
          <div className="p-4 space-y-1">
            <Field label="Sede" value={cert.sede?.nombre} />
            <Field label="Taller" value={cert.taller_nombre} />
            <Field label="RUC" value={cert.taller_ruc} />
            <Field label="Combustible antes" value={cert.combustible_original} />
            <Field label="Combustible después" value={cert.combustible_convertido} />
            <Field label="Peso neto original" value={cert.peso_neto_original ? `${cert.peso_neto_original} kg` : undefined} />
            <Field label="Peso neto nuevo" value={cert.peso_neto_convertido ? `${cert.peso_neto_convertido} kg` : undefined} />
            <Field label="Carga útil original" value={cert.carga_util_original ? `${cert.carga_util_original} kg` : undefined} />
            <Field label="Carga útil nueva" value={cert.carga_util_convertido ? `${cert.carga_util_convertido} kg` : undefined} />
          </div>
        </div>

        {/* Signatures */}
        <div className="card">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 rounded-t-xl">
            <h2 className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Firmas</h2>
          </div>
          <div className="p-4 space-y-1">
            <Field label="Gerente" value={cert.nombre_gerente} />
            <Field label="Cargo" value={cert.cargo_gerente} />
            <Field label="Ingeniero" value={cert.nombre_ingeniero} />
            <Field label="CIP" value={cert.cip_ingeniero} />
          </div>
          {cert.observaciones && (
            <div className="px-4 pb-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Observaciones</p>
              <p className="text-xs text-slate-600">{cert.observaciones}</p>
            </div>
          )}
        </div>
      </div>

      {/* Components */}
      <div className="card">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-700">Componentes GLP instalados</h2>
        </div>
        {cert.components.length === 0 ? (
          <p className="text-center py-8 text-slate-400 text-sm">Sin componentes registrados</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wide">Item</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wide">Componente</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wide">Marca</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wide">Modelo</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wide">N° Serie</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {cert.components.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3 text-slate-500">{c.item}</td>
                    <td className="px-5 py-3 font-medium text-slate-700">{c.componente}</td>
                    <td className="px-5 py-3 text-slate-600">{c.marca || "—"}</td>
                    <td className="px-5 py-3 text-slate-600">{c.modelo || "—"}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">{c.num_serie || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit modal */}
      {cert.status === "draft" && (
        <EditCertificateModal open={showEdit} onClose={() => setShowEdit(false)} cert={cert} />
      )}

      {/* Issue confirm */}
      <Modal open={showIssue} onClose={() => setShowIssue(false)} title="Emitir certificado" size="sm">
        <p className="text-slate-600 text-sm mb-6">
          Una vez emitido, el certificado <strong>{cert.numero}</strong> no podrá ser editado. ¿Continuar?
        </p>
        <div className="flex gap-3">
          <button onClick={() => setShowIssue(false)} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button onClick={handleIssue} disabled={issue.isPending} className="btn-primary flex-1 justify-center">
            {issue.isPending ? <Spinner className="h-4 w-4" /> : <CheckCircle size={15} />}
            Emitir
          </button>
        </div>
      </Modal>

      {/* Revoke confirm */}
      <Modal open={showRevoke} onClose={() => setShowRevoke(false)} title="Revocar certificado" size="sm">
        <p className="text-slate-600 text-sm mb-6">
          ¿Revocar el certificado <strong>{cert.numero}</strong>? Esta acción no se puede deshacer.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setShowRevoke(false)} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button onClick={handleRevoke} disabled={revoke.isPending} className="btn-danger flex-1 justify-center">
            {revoke.isPending ? <Spinner className="h-4 w-4" /> : null}
            Revocar
          </button>
        </div>
      </Modal>
    </div>
  );
}
