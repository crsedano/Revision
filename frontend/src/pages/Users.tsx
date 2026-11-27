import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Shield, User as UserIcon, MapPin } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../lib/api";
import { Modal } from "../components/ui/Modal";
import { Spinner } from "../components/ui/Spinner";
import { Select } from "../components/ui/Select";
import { formatDate } from "../lib/utils";
import { useToast } from "../components/ui/Toast";
import { useSedes } from "../hooks/useSedes";

interface User { id: number; username: string; email: string; full_name?: string; role: string; is_active: boolean; created_at: string; sede_ids: number[]; }

const schema = z.object({
  username: z.string().min(2),
  email: z.string().email(),
  full_name: z.string().optional(),
  password: z.string().min(8).optional().or(z.literal("")),
  role: z.enum(["admin", "operator"]),
  is_active: z.boolean(),
  sede_ids: z.array(z.number()).default([]),
});
type Form = z.infer<typeof schema>;

export function Users() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<User | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/users").then((r) => r.data),
  });
  const { data: sedes = [] } = useSedes(true);

  const save = useMutation({
    mutationFn: (data: any) =>
      editing
        ? api.put(`/users/${editing.id}`, data)
        : api.post("/users", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast("success", editing ? "Usuario actualizado" : "Usuario creado");
      setEditing(null);
      setShowNew(false);
    },
    onError: (e: any) => toast("error", e.response?.data?.detail || "Error"),
  });

  const del = useMutation({
    mutationFn: (id: number) => api.delete(`/users/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast("success", "Eliminado"); setDeleting(null); },
  });

  const form = useForm<Form, any, Form>({ resolver: zodResolver(schema) as any, defaultValues: { role: "operator", is_active: true, sede_ids: [] } });

  const openEdit = (u: User) => {
    setEditing(u);
    form.reset({ username: u.username, email: u.email, full_name: u.full_name ?? "", role: u.role as any, is_active: u.is_active, password: "", sede_ids: u.sede_ids ?? [] });
  };

  const openNew = () => {
    setShowNew(true);
    setEditing(null);
    form.reset({ role: "operator", is_active: true, sede_ids: [] });
  };

  const onSubmit = (data: Form) => {
    const payload: any = { ...data };
    if (!payload.password) delete payload.password;
    save.mutate(payload);
  };

  const modalOpen = showNew || !!editing;
  const modalTitle = editing ? `Editar: ${editing.username}` : "Nuevo usuario";

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Usuarios</h1>
          <p className="text-sm text-slate-500 mt-1">Gestión de acceso al sistema</p>
        </div>
        <button onClick={openNew} className="btn-primary"><Plus size={16} /> Nuevo usuario</button>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner className="h-7 w-7" /></div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                {["Usuario", "Nombre", "Email", "Rol", "Sedes", "Estado", "Creado", ""].map((h) => (
                  <th key={h} className="px-5 py-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-medium text-slate-700">{u.username}</td>
                  <td className="px-5 py-3.5 text-slate-600">{u.full_name || "—"}</td>
                  <td className="px-5 py-3.5 text-slate-500 text-xs">{u.email}</td>
                  <td className="px-5 py-3.5">
                    <span className={`badge ${u.role === "admin" ? "badge-blue" : "badge-gray"}`}>
                      {u.role === "admin" ? <Shield size={10} className="mr-1" /> : <UserIcon size={10} className="mr-1" />}
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {u.role === "admin" ? (
                      <span className="text-slate-400 italic">Todas</span>
                    ) : u.sede_ids?.length ? (
                      <div className="flex flex-wrap gap-1">
                        {u.sede_ids.map((sid) => {
                          const s = sedes.find((x) => x.id === sid);
                          return s ? <span key={sid} className="badge badge-gray"><MapPin size={9} className="mr-0.5" />{s.nombre}</span> : null;
                        })}
                      </div>
                    ) : (
                      <span className="text-amber-500">Sin sedes</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={u.is_active ? "badge badge-green" : "badge badge-red"}>
                      {u.is_active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs">{formatDate(u.created_at)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(u)} className="btn-ghost p-1.5 rounded-lg"><Edit2 size={14} /></button>
                      <button onClick={() => setDeleting(u)} className="btn-ghost p-1.5 rounded-lg text-red-400"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Form modal */}
      <Modal open={modalOpen} onClose={() => { setEditing(null); setShowNew(false); }} title={modalTitle} size="sm">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Usuario</label>
            <input {...form.register("username")} className="input" disabled={!!editing} />
          </div>
          <div>
            <label className="label">Nombre completo</label>
            <input {...form.register("full_name")} className="input" />
          </div>
          <div>
            <label className="label">Email</label>
            <input {...form.register("email")} type="email" className="input" />
          </div>
          <div>
            <label className="label">{editing ? "Nueva contraseña (dejar vacío para no cambiar)" : "Contraseña"}</label>
            <input {...form.register("password")} type="password" className="input" placeholder="••••••••" />
          </div>
          <div>
            <label className="label">Rol</label>
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "operator", label: "Operador" },
                    { value: "admin", label: "Administrador" },
                  ]}
                />
              )}
            />
          </div>
          {sedes.length > 0 && (
            <div>
              <label className="label">Sedes asignadas</label>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-40 overflow-y-auto">
                {sedes.map((s) => {
                  const checked = (form.watch("sede_ids") ?? []).includes(s.id);
                  return (
                    <label key={s.id} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={checked}
                        onChange={(e) => {
                          const cur = form.getValues("sede_ids") ?? [];
                          form.setValue("sede_ids", e.target.checked ? [...cur, s.id] : cur.filter((x) => x !== s.id));
                        }}
                      />
                      <span className="text-sm text-slate-700">{s.nombre}{s.ciudad ? ` — ${s.ciudad}` : ""}</span>
                      {!s.activo && <span className="text-xs text-slate-400">(inactiva)</span>}
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 mt-1">Los administradores acceden a todas las sedes sin restricción.</p>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input {...form.register("is_active")} type="checkbox" id="active" className="rounded" />
            <label htmlFor="active" className="text-sm text-slate-700">Usuario activo</label>
          </div>
          {save.isError && (
            <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg border border-red-200">
              {(save.error as any)?.response?.data?.detail || "Error"}
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => { setEditing(null); setShowNew(false); }} className="btn-secondary flex-1 justify-center">Cancelar</button>
            <button type="submit" disabled={save.isPending} className="btn-primary flex-1 justify-center">
              {save.isPending ? <Spinner className="h-4 w-4" /> : null}
              {editing ? "Guardar" : "Crear"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Eliminar usuario" size="sm">
        <p className="text-slate-600 text-sm mb-6">¿Eliminar a <strong>{deleting?.username}</strong>? Esta acción no se puede deshacer.</p>
        <div className="flex gap-3">
          <button onClick={() => setDeleting(null)} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button onClick={() => del.mutate(deleting!.id)} disabled={del.isPending} className="btn-danger flex-1 justify-center">
            {del.isPending ? <Spinner className="h-4 w-4" /> : null}Eliminar
          </button>
        </div>
      </Modal>
    </div>
  );
}
