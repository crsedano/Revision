import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Vehicle } from "./useVehicles";

export interface Component {
  id?: number;
  item: number;
  componente: string;
  marca?: string;
  modelo?: string;
  num_serie?: string;
}

export interface Certificate {
  id: number;
  numero: string;
  correlativo?: number;
  vehicle_id: number;
  vehicle?: Vehicle;
  sede_id?: number;
  sede?: { id: number; nombre: string; ciudad?: string };
  taller_nombre?: string;
  taller_ruc?: string;
  taller_direccion?: string;
  combustible_original?: string;
  peso_neto_original?: number;
  carga_util_original?: number;
  combustible_convertido?: string;
  peso_neto_convertido?: number;
  carga_util_convertido?: number;
  fecha_expedicion: string;
  fecha_vencimiento?: string;
  nombre_gerente?: string;
  cargo_gerente?: string;
  nombre_ingeniero?: string;
  cip_ingeniero?: string;
  observaciones?: string;
  tipo: "conversion" | "inspeccion";
  status: "draft" | "issued" | "revoked";
  components: Component[];
  created_by?: number;
  created_at: string;
}

export interface PaginatedCerts {
  items: Certificate[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export function useCertificates(page = 1, search = "", status = "") {
  return useQuery<PaginatedCerts>({
    queryKey: ["certificates", page, search, status],
    queryFn: () =>
      api.get("/certificates", { params: { page, page_size: 20, search, status } }).then((r) => r.data),
  });
}

export function useCertificate(id: number | null) {
  return useQuery<Certificate>({
    queryKey: ["certificate", id],
    queryFn: () => api.get(`/certificates/${id}`).then((r) => r.data),
    enabled: id !== null,
  });
}

export function useCreateCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Certificate>) =>
      api.post("/certificates", data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["certificates"] }),
  });
}

export function useUpdateCertificate(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Certificate>) =>
      api.put(`/certificates/${id}`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["certificate", id] });
      qc.invalidateQueries({ queryKey: ["certificates"] });
    },
  });
}

export function useIssueCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post(`/certificates/${id}/issue`).then((r) => r.data),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["certificate", id] });
      qc.invalidateQueries({ queryKey: ["certificates"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useRevokeCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post(`/certificates/${id}/revoke`).then((r) => r.data),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["certificate", id] });
      qc.invalidateQueries({ queryKey: ["certificates"] });
    },
  });
}

export function useDownloadPdf() {
  return useMutation({
    mutationFn: async (cert: Certificate) => {
      const response = await api.get(`/certificates/${cert.id}/pdf`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${cert.numero}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    },
  });
}
