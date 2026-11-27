import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

export interface Sede {
  id: number;
  nombre: string;
  direccion?: string;
  ciudad?: string;
  telefono?: string;
  activo: boolean;
  created_at: string;
}

export function useSedes(includeInactive = false) {
  return useQuery<Sede[]>({
    queryKey: ["sedes", includeInactive],
    queryFn: () =>
      api.get("/sedes", { params: { include_inactive: includeInactive } }).then((r) => r.data),
  });
}

export function useCreateSede() {
  const qc = useQueryClient();
  return useMutation<Sede, Error, Omit<Sede, "id" | "created_at">>({
    mutationFn: (data) => api.post("/sedes", data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sedes"] }),
  });
}

export function useUpdateSede(sedeId: number) {
  const qc = useQueryClient();
  return useMutation<Sede, Error, Omit<Sede, "id" | "created_at">>({
    mutationFn: (data) => api.put(`/sedes/${sedeId}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sedes"] }),
  });
}

export function useDeleteSede() {
  const qc = useQueryClient();
  return useMutation<void, Error, number>({
    mutationFn: (id) => api.delete(`/sedes/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sedes"] }),
  });
}
