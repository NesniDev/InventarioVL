import { useEffect, useState } from "react";
import api from "../services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface StockItem {
  id_producto: number;
  codigo: string;
  descripcion: string;
  stock_actual: number;
}

interface Producto {
  id_producto: number;
  codigo: string;
  descripcion: string;
  precio_compra: string;
  estado: string;
}

function Dashboard() {
  const [stock, setStock] = useState<StockItem[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargar = async () => {
      try {
        const [stockRes, prodRes] = await Promise.all([
          api.get("/stock"),
          api.get("/productos"),
        ]);
        setStock(stockRes.data);
        setProductos(prodRes.data);
      } catch (error) {
        console.error("Error cargando dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const totalProductos = productos.length;
  const productosActivos = productos.filter((p) => p.estado === "activo").length;
  const stockBajo = stock.filter((s) => s.stock_actual > 0 && s.stock_actual <= 5).length;
  const sinStock = stock.filter((s) => s.stock_actual <= 0).length;

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Productos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-400">{totalProductos}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Productos Activos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-400">{productosActivos}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Stock Bajo (&le; 5)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-400">{stockBajo}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sin Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-400">{sinStock}</div>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-lg font-semibold text-foreground">Productos con stock bajo</h2>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Codigo</TableHead>
                <TableHead>Descripcion</TableHead>
                <TableHead>Stock Actual</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stock
                .filter((s) => s.stock_actual <= 5)
                .sort((a, b) => a.stock_actual - b.stock_actual)
                .map((item) => (
                  <TableRow key={item.id_producto}>
                    <TableCell className="font-mono font-semibold text-blue-400">{item.codigo}</TableCell>
                    <TableCell>{item.descripcion}</TableCell>
                    <TableCell>
                      <Badge variant={item.stock_actual <= 0 ? "danger" : "warning"}>
                        {item.stock_actual}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {item.stock_actual <= 0 ? (
                        <Badge variant="danger">Agotado</Badge>
                      ) : (
                        <Badge variant="warning">Bajo</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              {stock.filter((s) => s.stock_actual <= 5).length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    No hay productos con stock bajo
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export default Dashboard;
