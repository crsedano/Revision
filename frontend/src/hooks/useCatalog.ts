import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

export interface Marca { id: number; nombre: string; pais_origen?: string; activo: boolean; modelos: Modelo[]; }
export interface Modelo { id: number; nombre: string; categoria?: string; activo: boolean; }
export interface Version { id: number; nombre: string; num_cilindros?: string; cilindrada?: string; combustible?: string; activo: boolean; }

const toArray = <T>(d: unknown): T[] => (Array.isArray(d) ? d : []);

export function useMarcas() {
  return useQuery<Marca[]>({
    queryKey: ["catalog", "marcas"],
    queryFn: () => api.get("/catalog/marcas?only_active=false").then((r) => toArray<Marca>(r.data)),
    staleTime: 60_000,
  });
}

export function useModelos(marcaId: number | null) {
  return useQuery<Modelo[]>({
    queryKey: ["catalog", "modelos", marcaId],
    queryFn: () => api.get(`/catalog/marcas/${marcaId}/modelos?only_active=false`).then((r) => toArray<Modelo>(r.data)),
    enabled: marcaId !== null,
    staleTime: 60_000,
  });
}

export function useVersiones(modeloId: number | null) {
  return useQuery<Version[]>({
    queryKey: ["catalog", "versiones", modeloId],
    queryFn: () => api.get(`/catalog/modelos/${modeloId}/versiones?only_active=false`).then((r) => toArray<Version>(r.data)),
    enabled: modeloId !== null,
    staleTime: 60_000,
  });
}

// CRUD mutations
export function useCreateMarca() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Marca>) => api.post("/catalog/marcas", data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog", "marcas"] }),
  });
}
export function useUpdateMarca() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Marca> & { id: number }) =>
      api.put(`/catalog/marcas/${id}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog", "marcas"] }),
  });
}
export function useDeleteMarca() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/catalog/marcas/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog", "marcas"] }),
  });
}

export function useCreateModelo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ marcaId, ...data }: Partial<Modelo> & { marcaId: number }) =>
      api.post(`/catalog/marcas/${marcaId}/modelos`, data).then((r) => r.data),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["catalog", "modelos", vars.marcaId] }),
  });
}
export function useUpdateModelo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, marcaId, ...data }: Partial<Modelo> & { id: number; marcaId: number }) =>
      api.put(`/catalog/modelos/${id}`, data).then((r) => r.data),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["catalog", "modelos", vars.marcaId] }),
  });
}
export function useDeleteModelo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: number; marcaId: number }) =>
      api.delete(`/catalog/modelos/${id}`),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["catalog", "modelos", vars.marcaId] }),
  });
}

export function useCreateVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ modeloId, ...data }: Partial<Version> & { modeloId: number }) =>
      api.post(`/catalog/modelos/${modeloId}/versiones`, data).then((r) => r.data),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["catalog", "versiones", vars.modeloId] }),
  });
}
export function useUpdateVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, modeloId, ...data }: Partial<Version> & { id: number; modeloId: number }) =>
      api.put(`/catalog/versiones/${id}`, data).then((r) => r.data),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["catalog", "versiones", vars.modeloId] }),
  });
}
export function useDeleteVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: number; modeloId: number }) =>
      api.delete(`/catalog/versiones/${id}`),
    onSuccess: (_d, vars) => qc.invalidateQueries({ queryKey: ["catalog", "versiones", vars.modeloId] }),
  });
}
