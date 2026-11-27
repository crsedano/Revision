import { useState } from "react";
import {
  ChevronRight, ChevronDown, Plus, Edit2, Trash2,
  Tag,
} from "lucide-react";
import {
  useMarcas, useModelos, useVersiones,
  useCreateMarca, useUpdateMarca, useDeleteMarca,
  useCreateModelo, useUpdateModelo, useDeleteModelo,
  useCreateVersion, useUpdateVersion, useDeleteVersion,
  type Marca, type Modelo, type Version,
} from "../hooks/useCatalog";
import { Modal } from "../components/ui/Modal";
import { Spinner } from "../components/ui/Spinner";
import { Select } from "../components/ui/Select";
import { useToast } from "../components/ui/Toast";

// ── Modals ────────────────────────────────────────────────────────────────────

function MarcaModal({ item, onClose }: { item?: Marca; onClose: () => void }) {
  const { toast } = useToast();
  const create = useCreateMarca();
  const update = useUpdateMarca();
  const [nombre, setNombre] = useState(item?.nombre ?? "");
  const [pais, setPais] = useState(item?.pais_origen ?? "");
  const [activo, setActivo] = useState(item?.activo ?? true);

  const save = async () => {
    if (!nombre.trim()) return;
    try {
      if (item) await update.mutateAsync({ id: item.id, nombre, pais_origen: pais || undefined, activo });
      else await create.mutateAsync({ nombre, pais_origen: pais || undefined, activo });
      toast("success", item ? "Marca actualizada" : "Marca creada");
      onClose();
    } catch (e: any) { toast("error", e.response?.data?.detail ?? "Error"); }
  };

  const isPending = create.isPending || update.isPending;
  return (
    <Modal open onClose={onClose} title={item ? "Editar marca" : "Nueva marca"} size="sm">
      <div className="space-y-4">
        <div><label className="label">Nombre *</label>
          <input value={nombre} onChange={e => setNombre(e.target.value.toUpperCase())} className="input font-semibold" placeholder="KIA" autoFocus /></div>
        <div><label className="label">País de origen</label>
          <input value={pais} onChange={e => setPais(e.target.value)} className="input" placeholder="Japón, Corea del Sur..." /></div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="ma" checked={activo} onChange={e => setActivo(e.target.checked)} className="rounded" />
          <label htmlFor="ma" className="text-sm text-slate-700">Activa</label>
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button onClick={save} disabled={isPending || !nombre.trim()} className="btn-primary flex-1 justify-center">
            {isPending ? <Spinner className="h-4 w-4" /> : null} Guardar
          </button>
        </div>
      </div>
    </Modal>
  );
}

function ModeloModal({ marcaId, item, onClose }: { marcaId: number; item?: Modelo; onClose: () => void }) {
  const { toast } = useToast();
  const create = useCreateModelo();
  const update = useUpdateModelo();
  const [nombre, setNombre] = useState(item?.nombre ?? "");
  const [cat, setCat] = useState(item?.categoria ?? "");
  const [activo, setActivo] = useState(item?.activo ?? true);

  const save = async () => {
    if (!nombre.trim()) return;
    try {
      if (item) await update.mutateAsync({ id: item.id, marcaId, nombre, categoria: cat || undefined, activo });
      else await create.mutateAsync({ marcaId, nombre, categoria: cat || undefined, activo });
      toast("success", item ? "Modelo actualizado" : "Modelo creado");
      onClose();
    } catch (e: any) { toast("error", e.response?.data?.detail ?? "Error"); }
  };

  const isPending = create.isPending || update.isPending;
  return (
    <Modal open onClose={onClose} title={item ? "Editar modelo" : "Nuevo modelo"} size="sm">
      <div className="space-y-4">
        <div><label className="label">Nombre *</label>
          <input value={nombre} onChange={e => setNombre(e.target.value.toUpperCase())} className="input" placeholder="CERATO" autoFocus /></div>
        <div><label className="label">Categoría</label>
          <Select
            value={cat}
            onChange={setCat}
            options={[
              { value: "", label: "— Sin categoría —" },
              ...["M1","M2","M3","N1","N2","N3","L1","L2","L3"].map(c => ({ value: c, label: c })),
            ]}
          />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="mo" checked={activo} onChange={e => setActivo(e.target.checked)} className="rounded" />
          <label htmlFor="mo" className="text-sm text-slate-700">Activo</label>
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button onClick={save} disabled={isPending || !nombre.trim()} className="btn-primary flex-1 justify-center">
            {isPending ? <Spinner className="h-4 w-4" /> : null} Guardar
          </button>
        </div>
      </div>
    </Modal>
  );
}

function VersionModal({ modeloId, item, onClose }: { modeloId: number; item?: Version; onClose: () => void }) {
  const { toast } = useToast();
  const create = useCreateVersion();
  const update = useUpdateVersion();
  const [f, setF] = useState({
    nombre: item?.nombre ?? "",
    num_cilindros: item?.num_cilindros ?? "",
    cilindrada: item?.cilindrada ?? "",
    combustible: item?.combustible ?? "",
    activo: item?.activo ?? true,
  });

  const save = async () => {
    if (!f.nombre.trim()) return;
    try {
      const payload = { ...f, num_cilindros: f.num_cilindros || undefined, cilindrada: f.cilindrada || undefined, combustible: f.combustible || undefined };
      if (item) await update.mutateAsync({ id: item.id, modeloId, ...payload });
      else await create.mutateAsync({ modeloId, ...payload });
      toast("success", item ? "Versión actualizada" : "Versión creada");
      onClose();
    } catch (e: any) { toast("error", e.response?.data?.detail ?? "Error"); }
  };

  const isPending = create.isPending || update.isPending;
  return (
    <Modal open onClose={onClose} title={item ? "Editar versión" : "Nueva versión"} size="sm">
      <div className="space-y-3">
        <div><label className="label">Nombre *</label>
          <input value={f.nombre} onChange={e => setF(p => ({ ...p, nombre: e.target.value.toUpperCase() }))} className="input" placeholder="1.6 EX AT" autoFocus /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">N° Cilindros</label>
            <input value={f.num_cilindros} onChange={e => setF(p => ({ ...p, num_cilindros: e.target.value }))} className="input" placeholder="4" /></div>
          <div><label className="label">Cilindrada (cm³)</label>
            <input value={f.cilindrada} onChange={e => setF(p => ({ ...p, cilindrada: e.target.value }))} className="input" placeholder="1591" /></div>
        </div>
        <div><label className="label">Combustible</label>
          <Select
            value={f.combustible}
            onChange={(v) => setF(p => ({ ...p, combustible: v }))}
            options={[
              { value: "", label: "— Sin especificar —" },
              ...["GASOLINA","DIESEL","GLP","GNV","HIBRIDO","ELECTRICO","BI-COMBUSTIBLE"].map(c => ({ value: c, label: c })),
            ]}
          />
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="va" checked={f.activo} onChange={e => setF(p => ({ ...p, activo: e.target.checked }))} className="rounded" />
          <label htmlFor="va" className="text-sm text-slate-700">Activa</label>
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancelar</button>
          <button onClick={save} disabled={isPending || !f.nombre.trim()} className="btn-primary flex-1 justify-center">
            {isPending ? <Spinner className="h-4 w-4" /> : null} Guardar
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

type ModalState =
  | { type: "none" }
  | { type: "marca"; item?: Marca }
  | { type: "modelo"; marcaId: number; item?: Modelo }
  | { type: "version"; modeloId: number; item?: Version };

function VersionRow({ ver, modeloId, onEdit }: { ver: Version; modeloId: number; onEdit: (v: Version) => void }) {
  const { toast } = useToast();
  const del = useDeleteVersion();
  return (
    <div className="flex items-center justify-between py-1.5 px-3 ml-6 rounded-lg hover:bg-slate-50 group text-xs">
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
        <span className="font-medium text-slate-700">{ver.nombre}</span>
        {ver.combustible && <span className="badge badge-gray py-0">{ver.combustible}</span>}
        {ver.cilindrada && <span className="text-slate-400">{ver.cilindrada} cm³</span>}
        {!ver.activo && <span className="badge badge-red py-0">Inactiva</span>}
      </div>
      <div className="hidden group-hover:flex gap-1">
        <button onClick={() => onEdit(ver)} className="btn-ghost p-1 rounded"><Edit2 size={12} /></button>
        <button onClick={async () => {
          await del.mutateAsync({ id: ver.id, modeloId });
          toast("success", "Versión eliminada");
        }} className="btn-ghost p-1 rounded text-red-400"><Trash2 size={12} /></button>
      </div>
    </div>
  );
}

function ModeloRow({ mod, marcaId, onEdit, onAddVersion }: { mod: Modelo; marcaId: number; onEdit: (m: Modelo) => void; onAddVersion: (m: Modelo) => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const del = useDeleteModelo();
  const { data: versiones = [], isLoading } = useVersiones(open ? mod.id : null);
  const [editingVersion, setEditingVersion] = useState<Version | null>(null);

  return (
    <div>
      <div
        className="flex items-center justify-between py-2 px-3 ml-3 rounded-lg hover:bg-slate-50 group cursor-pointer"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-2">
          {open ? <ChevronDown size={13} className="text-slate-400" /> : <ChevronRight size={13} className="text-slate-400" />}
          <span className="text-sm font-medium text-slate-700">{mod.nombre}</span>
          {mod.categoria && <span className="badge badge-blue py-0 text-xs">{mod.categoria}</span>}
          {!mod.activo && <span className="badge badge-red py-0 text-xs">Inactivo</span>}
        </div>
        <div className="hidden group-hover:flex gap-1" onClick={e => e.stopPropagation()}>
          <button onClick={() => onAddVersion(mod)} className="btn-ghost p-1 rounded text-brand-600"><Plus size={12} /></button>
          <button onClick={() => onEdit(mod)} className="btn-ghost p-1 rounded"><Edit2 size={12} /></button>
          <button onClick={async () => {
            await del.mutateAsync({ id: mod.id, marcaId });
            toast("success", "Modelo eliminado");
          }} className="btn-ghost p-1 rounded text-red-400"><Trash2 size={12} /></button>
        </div>
      </div>
      {open && (
        <div>
          {isLoading && <div className="ml-9 py-1 text-xs text-slate-400">Cargando...</div>}
          {versiones.map(v => (
            <VersionRow key={v.id} ver={v} modeloId={mod.id} onEdit={setEditingVersion} />
          ))}
          {versiones.length === 0 && !isLoading && (
            <p className="ml-9 text-xs text-slate-400 py-1">Sin versiones</p>
          )}
        </div>
      )}
      {editingVersion && (
        <VersionModal modeloId={mod.id} item={editingVersion} onClose={() => setEditingVersion(null)} />
      )}
    </div>
  );
}

export function Catalog() {
  const { data: marcas = [], isLoading } = useMarcas();
  const { toast } = useToast();
  const delMarca = useDeleteMarca();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalState>({ type: "none" });

  const filtered = marcas.filter(m =>
    m.nombre.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Catálogo vehicular</h1>
          <p className="text-sm text-slate-500 mt-1">
            {marcas.length} marcas · {marcas.reduce((s, m) => s + (m.modelos?.length ?? 0), 0)} modelos
          </p>
        </div>
        <button onClick={() => setModal({ type: "marca" })} className="btn-primary">
          <Plus size={15} /> Nueva marca
        </button>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Buscar marca..."
        className="input max-w-xs"
      />

      {/* Tree */}
      <div className="card divide-y divide-slate-50">
        {isLoading && <div className="flex justify-center py-10"><Spinner className="h-7 w-7" /></div>}
        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <Tag size={32} className="mx-auto mb-2 opacity-30" />
            <p>Sin marcas registradas</p>
          </div>
        )}
        {filtered.map(marca => (
          <div key={marca.id}>
            {/* Marca row */}
            <div
              className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 cursor-pointer group"
              onClick={() => setExpanded(e => e === marca.id ? null : marca.id)}
            >
              <div className="flex items-center gap-3">
                {expanded === marca.id
                  ? <ChevronDown size={16} className="text-brand-500" />
                  : <ChevronRight size={16} className="text-slate-400" />}
                <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center">
                  <span className="text-xs font-bold text-brand-700">{marca.nombre[0]}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-800">{marca.nombre}</span>
                  {marca.pais_origen && <span className="text-xs text-slate-400 ml-2">{marca.pais_origen}</span>}
                </div>
                <span className="text-xs text-slate-400">{marca.modelos?.length ?? 0} modelos</span>
                {!marca.activo && <span className="badge badge-red text-xs">Inactiva</span>}
              </div>
              <div className="hidden group-hover:flex gap-1" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => setModal({ type: "modelo", marcaId: marca.id })}
                  className="btn-ghost p-1.5 rounded-lg text-brand-600 text-xs flex items-center gap-1"
                >
                  <Plus size={13} /> Modelo
                </button>
                <button onClick={() => setModal({ type: "marca", item: marca })} className="btn-ghost p-1.5 rounded-lg"><Edit2 size={14} /></button>
                <button onClick={async () => {
                  if (confirm(`¿Eliminar la marca ${marca.nombre} y todos sus modelos?`)) {
                    await delMarca.mutateAsync(marca.id);
                    toast("success", "Marca eliminada");
                  }
                }} className="btn-ghost p-1.5 rounded-lg text-red-400"><Trash2 size={14} /></button>
              </div>
            </div>

            {/* Modelos */}
            {expanded === marca.id && (
              <MarcaModelos
                marcaId={marca.id}
                onModal={setModal}
              />
            )}
          </div>
        ))}
      </div>

      {/* Modals */}
      {modal.type === "marca" && (
        <MarcaModal item={modal.item} onClose={() => setModal({ type: "none" })} />
      )}
      {modal.type === "modelo" && (
        <ModeloModal marcaId={modal.marcaId} item={modal.item} onClose={() => setModal({ type: "none" })} />
      )}
      {modal.type === "version" && (
        <VersionModal modeloId={modal.modeloId} item={modal.item} onClose={() => setModal({ type: "none" })} />
      )}
    </div>
  );
}

function MarcaModelos({ marcaId, onModal }: { marcaId: number; onModal: (s: ModalState) => void }) {
  const { data: modelos = [], isLoading } = useModelos(marcaId);
  if (isLoading) return <div className="pl-10 py-2 text-xs text-slate-400">Cargando modelos...</div>;
  return (
    <div className="bg-slate-50/50 pb-2">
      {modelos.map(mod => (
        <ModeloRow
          key={mod.id}
          mod={mod}
          marcaId={marcaId}
          onEdit={(m) => onModal({ type: "modelo", marcaId, item: m })}
          onAddVersion={(m) => onModal({ type: "version", modeloId: m.id })}
        />
      ))}
      {modelos.length === 0 && <p className="pl-10 py-2 text-xs text-slate-400">Sin modelos</p>}
      <button
        onClick={() => onModal({ type: "modelo", marcaId })}
        className="ml-6 mt-1 btn-ghost text-xs text-brand-600 py-1"
      >
        <Plus size={12} /> Agregar modelo
      </button>
    </div>
  );
}
