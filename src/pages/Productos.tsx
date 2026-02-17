import { useEffect, useState } from "react";
import api from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Producto {
  id_producto: number;
  codigo: string;
  descripcion: string;
  categoria: string;
  precio_compra: string;
  fecha_creacion: string;
  estado: string;
}

const emptyForm = {
  codigo: "",
  descripcion: "",
  categoria: "General",
  precio_compra: "",
};

const ITEMS_PER_PAGE = 10;

export const Productos = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Producto | null>(null);
  const [forceDelete, setForceDelete] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: string; texto: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todas");
  const [paginaActual, setPaginaActual] = useState(1);

  const cargarProductos = async () => {
    try {
      const res = await api.get("/productos");
      setProductos(res.data);
    } catch {
      setMensaje({ tipo: "error", texto: "Error al cargar productos" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  const mostrarMensaje = (tipo: string, texto: string, duracion = 3000) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje(null), duracion);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/productos/${editingId}`, form);
        mostrarMensaje("success", "Producto actualizado correctamente");
      } else {
        await api.post("/productos", form);
        mostrarMensaje("success", "Producto creado correctamente");
      }
      closeModal();
      cargarProductos();
    } catch {
      mostrarMensaje("error", "Error al guardar producto. Verifica los datos.");
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (p: Producto) => {
    setForm({
      codigo: p.codigo,
      descripcion: p.descripcion,
      categoria: p.categoria || "General",
      precio_compra: p.precio_compra,
    });
    setEditingId(p.id_producto);
    setShowModal(true);
  };

  const closeModal = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowModal(false);
  };

  const openDeleteConfirm = (p: Producto) => {
    setDeleteTarget(p);
    setForceDelete(false);
  };

  const confirmDelete = async (force = false) => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const url = force
        ? `/productos/${deleteTarget.id_producto}/force`
        : `/productos/${deleteTarget.id_producto}`;
      await api.delete(url);
      const msg = force
        ? `"${deleteTarget.descripcion}" y todos sus movimientos fueron eliminados`
        : `"${deleteTarget.descripcion}" eliminado correctamente`;
      mostrarMensaje("success", msg);
      cargarProductos();
      setDeleteTarget(null);
      setForceDelete(false);
    } catch (err: unknown) {
      const resp = err && typeof err === "object" && "response" in err
        ? (err as { response?: { data?: { error?: string }; status?: number } }).response
        : null;
      const status = resp?.status;
      const serverMsg = resp?.data?.error || "";

      if (!force && status === 500) {
        setForceDelete(true);
      } else {
        let textoError: string;
        if (status === 404) {
          textoError = "El producto ya no existe o fue eliminado previamente.";
        } else {
          textoError = `Error al eliminar: ${serverMsg || "Error de conexion con el servidor."}`;
        }
        mostrarMensaje("error", textoError, 6000);
        setDeleteTarget(null);
        setForceDelete(false);
      }
    } finally {
      setDeleting(false);
    }
  };

  // ===== PDF =====
  const generarPDF = () => {
    const lista = productosFiltrados;
    if (lista.length === 0) {
      mostrarMensaje("error", "No hay productos para exportar");
      return;
    }

    const totalCompraLista = lista.reduce((s, p) => s + Number(p.precio_compra), 0);

    const fecha = new Date().toLocaleDateString("es-CO", {
      year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
    });

    const filas = lista.map((p, i) => {
      const compra = Number(p.precio_compra);
      return `
        <tr>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:center">${i + 1}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:600">${p.codigo}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0">${p.descripcion}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0">${p.categoria || 'General'}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:right">$${compra.toFixed(2)}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:center">
            <span style="padding:2px 8px;border-radius:4px;font-size:0.75rem;background:${p.estado === 'activo' ? '#dcfce7' : '#fee2e2'};color:${p.estado === 'activo' ? '#166534' : '#991b1b'}">${p.estado}</span>
          </td>
        </tr>`;
    }).join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Productos - Inventario VL</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 30px; color: #1e293b; }
          h1 { font-size: 1.5rem; margin-bottom: 4px; }
          .meta { color: #64748b; font-size: 0.85rem; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
          thead th { background: #1e293b; color: white; padding: 8px 10px; text-align: left; }
          .totales { margin-top: 24px; display: flex; gap: 20px; }
          .total-card { flex: 1; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0; }
          .total-card .label { font-size: 0.75rem; color: #64748b; margin-bottom: 4px; }
          .total-card .value { font-size: 1.2rem; font-weight: 700; }
          .footer { margin-top: 30px; text-align: center; font-size: 0.75rem; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          @media print { body { padding: 15px; } }
        </style>
      </head>
      <body>
        <h1>Inventario VL - Lista de Productos</h1>
        <div class="meta">Generado: ${fecha} | Total: ${lista.length} productos${busqueda ? ` | Filtro: "${busqueda}"` : ""}${categoriaFiltro !== "Todas" ? ` | Categoria: "${categoriaFiltro}"` : ""}</div>
        <table>
          <thead>
            <tr>
              <th style="text-align:center">#</th>
              <th>Codigo</th>
              <th>Descripcion</th>
              <th>Categoria</th>
              <th style="text-align:right">P. Compra</th>
              <th style="text-align:center">Estado</th>
            </tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
        <div class="totales">
          <div class="total-card">
            <div class="label">Total Valor Compra</div>
            <div class="value" style="color:#3b82f6">$${totalCompraLista.toFixed(2)}</div>
          </div>
        </div>
        <div class="footer">Inventario VL &copy; ${new Date().getFullYear()} - Documento generado automaticamente</div>
      </body>
      </html>
    `;

    const ventana = window.open("", "_blank");
    if (ventana) {
      ventana.document.write(html);
      ventana.document.close();
      setTimeout(() => ventana.print(), 400);
    }
  };

  const categorias = ["Todas", ...Array.from(new Set(productos.map((p) => p.categoria || "General")))];

  const productosFiltrados = productos.filter((p) => {
    const matchBusqueda =
      p.codigo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.descripcion?.toLowerCase().includes(busqueda.toLowerCase());
    const matchCategoria = categoriaFiltro === "Todas" || (p.categoria || "General") === categoriaFiltro;
    return matchBusqueda && matchCategoria;
  });

  const totalCompra = productosFiltrados.reduce((s, p) => s + Number(p.precio_compra), 0);

  // Paginación
  const totalPaginas = Math.max(1, Math.ceil(productosFiltrados.length / ITEMS_PER_PAGE));
  const paginaSegura = Math.min(paginaActual, totalPaginas);
  const productosPaginados = productosFiltrados.slice(
    (paginaSegura - 1) * ITEMS_PER_PAGE,
    paginaSegura * ITEMS_PER_PAGE
  );

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Productos</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={generarPDF}>Imprimir PDF</Button>
          <Button onClick={openCreate}>+ Nuevo Producto</Button>
        </div>
      </div>

      {mensaje && (
        <Alert variant={mensaje.tipo === "success" ? "success" : "destructive"}>
          <AlertDescription>{mensaje.texto}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs font-medium text-muted-foreground">Total Productos</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-blue-400">{productos.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs font-medium text-muted-foreground">Activos</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-emerald-400">{productos.filter((p) => p.estado === "activo").length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-xs font-medium text-muted-foreground">Valor Compra</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-blue-400">${totalCompra.toFixed(2)}</div></CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          className="flex-1"
          placeholder="Buscar por codigo o descripcion..."
          value={busqueda}
          onChange={(e) => { setBusqueda(e.target.value); setPaginaActual(1); }}
        />
        <select
          value={categoriaFiltro}
          onChange={(e) => { setCategoriaFiltro(e.target.value); setPaginaActual(1); }}
          className="sm:w-52 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 appearance-none cursor-pointer"
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center" }}
        >
          {categorias.map((cat) => (
            <option key={cat} value={cat} className="bg-background text-foreground">{cat}</option>
          ))}
        </select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Codigo</TableHead>
                <TableHead>Descripcion</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>P. Compra</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productosPaginados.map((p) => (
                <TableRow key={p.id_producto}>
                  <TableCell className="font-mono font-semibold text-blue-400">{p.codigo}</TableCell>
                  <TableCell>{p.descripcion}</TableCell>
                  <TableCell><Badge variant="info">{p.categoria || "General"}</Badge></TableCell>
                  <TableCell>${Number(p.precio_compra).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={p.estado === "activo" ? "success" : "danger"}>{p.estado}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1.5">
                      <Button size="sm" onClick={() => openEdit(p)}>Editar</Button>
                      <Button size="sm" variant="destructive" onClick={() => openDeleteConfirm(p)}>Eliminar</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {productosFiltrados.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    {busqueda || categoriaFiltro !== "Todas" ? "No se encontraron productos con esos filtros" : "No hay productos registrados. Crea el primero!"}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ===== PAGINACION ===== */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            Mostrando {(paginaSegura - 1) * ITEMS_PER_PAGE + 1}-{Math.min(paginaSegura * ITEMS_PER_PAGE, productosFiltrados.length)} de {productosFiltrados.length}
          </span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={paginaSegura <= 1} onClick={() => setPaginaActual(1)}>
              {"<<"}
            </Button>
            <Button variant="outline" size="sm" disabled={paginaSegura <= 1} onClick={() => setPaginaActual(paginaSegura - 1)}>
              {"<"}
            </Button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPaginas || Math.abs(p - paginaSegura) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="flex items-center">
                  {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-muted-foreground">...</span>}
                  <Button
                    variant={p === paginaSegura ? "default" : "outline"}
                    size="sm"
                    onClick={() => setPaginaActual(p)}
                  >
                    {p}
                  </Button>
                </span>
              ))}
            <Button variant="outline" size="sm" disabled={paginaSegura >= totalPaginas} onClick={() => setPaginaActual(paginaSegura + 1)}>
              {">"}
            </Button>
            <Button variant="outline" size="sm" disabled={paginaSegura >= totalPaginas} onClick={() => setPaginaActual(totalPaginas)}>
              {">>"}
            </Button>
          </div>
        </div>
      )}

      {/* ===== MODAL CREAR / EDITAR ===== */}
      <Dialog open={showModal} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Producto" : "Nuevo Producto"}</DialogTitle>
            <DialogDescription>
              {editingId ? "Modifica los datos del producto" : "Completa los datos para crear un nuevo producto"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Codigo *</label>
                <Input name="codigo" value={form.codigo} onChange={handleChange} required placeholder="Ej: CAM-001" autoFocus />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Categoria</label>
                <Input name="categoria" value={form.categoria} onChange={handleChange} placeholder="Ej: Camisas" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Descripcion *</label>
              <Input name="descripcion" value={form.descripcion} onChange={handleChange} required placeholder="Ej: Camisa manga larga azul" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Precio Compra *</label>
              <Input name="precio_compra" type="number" step="0.01" min="0" value={form.precio_compra} onChange={handleChange} required placeholder="0.00" />
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={closeModal} disabled={saving}>Cancelar</Button>
              <Button type="submit" variant="success" disabled={saving}>
                {saving ? "Guardando..." : editingId ? "Actualizar" : "Crear Producto"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== MODAL CONFIRMAR ELIMINACION ===== */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleting) { setDeleteTarget(null); setForceDelete(false); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-red-400">
              {forceDelete ? "Eliminacion Forzada" : "Eliminar Producto"}
            </DialogTitle>
          </DialogHeader>

          {deleteTarget && !forceDelete && (
            <>
              <DialogDescription>Estas a punto de eliminar el siguiente producto:</DialogDescription>
              <div className="rounded-lg border bg-background p-4">
                <div className="font-semibold text-foreground">{deleteTarget.descripcion}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Codigo: <span className="font-mono text-blue-400">{deleteTarget.codigo}</span>
                  {" | "}Categoria: <span className="text-blue-400">{deleteTarget.categoria || "General"}</span>
                </div>
              </div>
              <DialogFooter>
                <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancelar</Button>
                <Button variant="destructive" onClick={() => confirmDelete(false)} disabled={deleting}>
                  {deleting ? "Eliminando..." : "Eliminar"}
                </Button>
              </DialogFooter>
            </>
          )}

          {deleteTarget && forceDelete && (
            <>
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                <p className="text-red-300 font-semibold text-sm mb-1">Este producto tiene movimientos registrados</p>
                <p className="text-muted-foreground text-xs">"{deleteTarget.descripcion}" tiene entradas y/o salidas asociadas.</p>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <div className="font-semibold text-foreground">{deleteTarget.descripcion}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Codigo: <span className="font-mono text-blue-400">{deleteTarget.codigo}</span>
                  {" | "}Categoria: <span className="text-blue-400">{deleteTarget.categoria || "General"}</span>
                </div>
              </div>
              <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
                <p className="text-yellow-300 font-semibold text-sm mb-1">ADVERTENCIA: Eliminacion forzada</p>
                <p className="text-muted-foreground text-xs">Se eliminaran TODOS los registros de entradas y salidas asociados. Esta accion es irreversible.</p>
              </div>
              <DialogFooter>
                <Button variant="secondary" onClick={() => { setDeleteTarget(null); setForceDelete(false); }} disabled={deleting}>Cancelar</Button>
                <Button variant="destructive" className="bg-red-900 hover:bg-red-800" onClick={() => confirmDelete(true)} disabled={deleting}>
                  {deleting ? "Eliminando todo..." : "Eliminar Forzadamente"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
