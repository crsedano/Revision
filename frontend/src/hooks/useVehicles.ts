import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

export interface Vehicle {
  id: number;
  placa: string;
  propietario?: string;
  categoria?: string;
  marca?: string;
  modelo?: string;
  version?: string;
  anio_fabricacion?: string;
  vin?: string;
  num_motor?: string;
  num_cilindros?: string;
  cilindrada?: string;
  combustible_original?: string;
  num_ejes?: string;
  num_ruedas?: string;
  num_asientos?: string;
  num_pasajeros?: string;
  largo?: number;
  ancho?: number;
  alto?: number;
  peso_neto?: number;
  peso_bruto?: number;
  carga_util?: number;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface VehicleLookup {
  vehicle: Vehicle;
  from_cache: boolean;
  scraper_success: boolean;
  message?: string;
}

export interface ScrapeTask {
  status: "pending" | "done" | "error";
  vehicle?: Vehicle;
  from_cache?: boolean;
  scraper_success?: boolean;
  message?: string;
  detail?: string;
  task_id?: string;
}

export interface PaginatedVehicles {
  items: Vehicle[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export function useVehicles(page = 1, search = "") {
  return useQuery<PaginatedVehicles>({
    queryKey: ["vehicles", page, search],
    queryFn: () =>
      api.get("/vehicles", { params: { page, page_size: 20, search } }).then((r) => r.data),
  });
}

export function useVehicle(plate: string) {
  return useQuery<Vehicle>({
    queryKey: ["vehicle", plate],
    queryFn: () => api.get(`/vehicles/${plate}`).then((r) => r.data),
    enabled: !!plate,
  });
}

// Retorna VehicleLookup (caché) o ScrapeTask {task_id, status:"pending"} (nuevo scrape)
export function useLookupVehicle() {
  const qc = useQueryClient();
  return useMutation<VehicleLookup | ScrapeTask, Error, string>({
    mutationFn: (plate) => api.post(`/vehicles/lookup/${plate}`).then((r) => r.data),
    onSuccess: (data) => {
      if ("vehicle" in data && data.vehicle) {
        qc.setQueryData(["vehicle", data.vehicle.placa], data.vehicle);
        qc.invalidateQueries({ queryKey: ["vehicles"] });
      }
    },
  });
}

export function useScrapeTask(taskId: string | null) {
  const qc = useQueryClient();
  return useQuery<ScrapeTask>({
    queryKey: ["scrape-task", taskId],
    queryFn: () => api.get(`/vehicles/scrape-task/${taskId}`).then((r) => r.data),
    enabled: !!taskId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.status === "pending") return 2000;
      if (data.status === "done" && data.vehicle) {
        qc.setQueryData(["vehicle", data.vehicle.placa], data.vehicle);
        qc.invalidateQueries({ queryKey: ["vehicles"] });
      }
      return false;
    },
  });
}

export function useCreateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Vehicle>) => api.post("/vehicles", data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vehicles"] }),
  });
}

export function useUpdateVehicle(plate: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Vehicle>) => api.put(`/vehicles/${plate}`, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehicle", plate] });
      qc.invalidateQueries({ queryKey: ["vehicles"] });
    },
  });
}

export function useDeleteVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (plate: string) => api.delete(`/vehicles/${plate}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vehicles"] }),
  });
}
