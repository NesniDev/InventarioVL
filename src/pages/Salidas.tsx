import { useEffect, useState } from "react";
import api from "../services/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Producto {
  id_producto: number;
  codigo: string;
  descripcion: string;
  precio_compra: string;
}

interface StockItem {
  id_producto: number;
  codigo: string;
  descripcion: string;
  stock_actual: number;
}

interface DetalleItem {
  id_producto: string;
  cantidad: string;
  precio_unitario: string;
}

const emptyDetalle: DetalleItem = {
  id_producto: "",
  cantidad: "",
  precio_unitario: "",
};

export const Salidas = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [stockData, setStockData] = useState<StockItem[]>([]);
  const [cliente, setCliente] = useState("");
  const [detalles, setDetalles] = useState<DetalleItem[]>([{ ...emptyDetalle }]);
  const [mensaje, setMensaje] = useState<{ tipo: string; texto: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      try {
        const [prodRes, stockRes] = await Promise.all([
          api.get("/productos"),
          api.get("/stock"),
        ]);
        setProductos(prodRes.data);
        setStockData(stockRes.data);
      } catch {
        console.error("Error cargando datos");
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const getStock = (idProducto: string) => {
    if (!idProducto) return null;
    const item = stockData.find((s) => s.id_producto === Number(idProducto));
    return item ? item.stock_actual : 0;
  };

  const handleDetalleChange = (index: number, field: keyof DetalleItem, value: string) => {
    const nuevos = [...detalles];
    nuevos[index] = { ...nuevos[index], [field]: value };

    if (field === "id_producto" && value) {
      const prod = productos.find((p) => p.id_producto === Number(value));
      if (prod) {
        nuevos[index].precio_unitario = prod.precio_compra;
      }
    }

    setDetalles(nuevos);
  };

  const agregarDetalle = () => {
    setDetalles([...detalles, { ...emptyDetalle }]);
  };

  const eliminarDetalle = (index: number) => {
    if (detalles.length <= 1) return;
    setDetalles(detalles.filter((_, i) => i !== index));
  };

  const calcularTotal = () => {
    return detalles.reduce((sum, d) => {
      return sum + Number(d.cantidad || 0) * Number(d.precio_unitario || 0);
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const productosValidos = detalles.filter(
      (d) => d.id_producto && Number(d.cantidad) > 0 && Number(d.precio_unitario) > 0
    );

    if (productosValidos.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega al menos un producto con cantidad y precio" });
      setTimeout(() => setMensaje(null), 3000);
      return;
    }

    for (const d of productosValidos) {
      const stock = getStock(d.id_producto);
      if (stock !== null && Number(d.cantidad) > stock) {
        const prod = productos.find((p) => p.id_producto === Number(d.id_producto));
        setMensaje({
          tipo: "error",
          texto: `Stock insuficiente para ${prod?.codigo || "producto"} (disponible: ${stock})`,
        });
        setTimeout(() => setMensaje(null), 4000);
        return;
      }
    }

    setEnviando(true);
    try {
      await api.post("/salidas", {
        cliente,
        productos: productosValidos.map((d) => ({
          id_producto: Number(d.id_producto),
          cantidad: Number(d.cantidad),
          precio_unitario: Number(d.precio_unitario),
        })),
      });
      setMensaje({ tipo: "success", texto: "Venta registrada correctamente" });
      setCliente("");
      setDetalles([{ ...emptyDetalle }]);

      const stockRes = await api.get("/stock");
      setStockData(stockRes.data);
    } catch (err: unknown) {
      const errorMsg =
        err && typeof err === "object" && "response" in err
          ? (err as { response: { data: { error: string } } }).response?.data?.error
          : "Error al registrar venta";
      setMensaje({ tipo: "error", texto: errorMsg || "Error al registrar venta" });
    } finally {
      setEnviando(false);
    }
    setTimeout(() => setMensaje(null), 3000);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Registrar Venta (Salida)</h1>

      {mensaje && (
        <Alert variant={mensaje.tipo === "success" ? "success" : "destructive"}>
          <AlertDescription>{mensaje.texto}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Cliente</label>
              <Input value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nombre del cliente" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Productos</h2>
              <Button type="button" size="sm" onClick={agregarDetalle}>+ Agregar producto</Button>
            </div>

            <div className="space-y-3">
              {detalles.map((detalle, index) => {
                const stockDisponible = getStock(detalle.id_producto);
                return (
                  <div key={index} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-3 items-end rounded-lg border bg-background p-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Producto</label>
                      <select
                        value={detalle.id_producto}
                        onChange={(e) => handleDetalleChange(index, "id_producto", e.target.value)}
                        required
                        className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 appearance-none cursor-pointer"
                        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center" }}
                      >
                        <option value="" className="bg-background text-foreground">Seleccionar...</option>
                        {productos.map((p) => {
                          const st = stockData.find((s) => s.id_producto === p.id_producto);
                          return (
                            <option key={p.id_producto} value={p.id_producto} className="bg-background text-foreground">
                              {p.codigo} - {p.descripcion} (Stock: {st?.stock_actual ?? 0})
                            </option>
                          );
                        })}
                      </select>
                      {stockDisponible !== null && detalle.id_producto && (
                        <span className={`text-xs mt-0.5 ${stockDisponible <= 0 ? "text-red-400" : "text-muted-foreground"}`}>
                          Disponible: {stockDisponible}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Cantidad</label>
                      <Input type="number" min="1" max={stockDisponible ?? undefined} value={detalle.cantidad} onChange={(e) => handleDetalleChange(index, "cantidad", e.target.value)} required placeholder="0" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Precio Unit.</label>
                      <Input type="number" step="0.01" min="0" value={detalle.precio_unitario} onChange={(e) => handleDetalleChange(index, "precio_unitario", e.target.value)} required placeholder="0.00" />
                    </div>
                    <Button type="button" variant="destructive" size="icon" onClick={() => eliminarDetalle(index)} disabled={detalles.length <= 1}>
                      X
                    </Button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div className="text-lg font-semibold text-foreground">
                Total: <span className="text-emerald-400">${calcularTotal().toFixed(2)}</span>
              </div>
              <Button type="submit" variant="success" disabled={enviando}>
                {enviando ? "Registrando..." : "Registrar Venta"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
