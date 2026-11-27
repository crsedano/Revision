import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

export interface Empresa {
  id: number;
  razon_social: string;
  ruc?: string;
  direccion?: string;
  telefono?: string;
  email?: string;
  website?: string;
  resolucion_directorial?: string;
  updated_at?: string;
}

export function useEmpresa() {
  return useQuery<Empresa>({
    queryKey: ["empresa"],
    queryFn: () => api.get("/empresa").then((r) => r.data),
  });
}

export function useUpdateEmpresa() {
  const qc = useQueryClient();
  return useMutation<Empresa, Error, Partial<Empresa>>({
    mutationFn: (data) => api.put("/empresa", data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["empresa"] }),
  });
}
