import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQueryHook } from "@/hooks/useQuery";

interface StockItem {
  id_producto: number;
  codigo: string;
  descripcion: string;
  categoria: string;
  precio_compra: string;
  stock_actual: number;
}

const ITEMS_PER_PAGE = 10;

function Stock() {
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todas");
  const [paginaActual, setPaginaActual] = useState(1);

  const { data: stock = [], refetch } = useQueryHook();

  const categorias = ["Todas", ...Array.from(new Set(stock.map((s: StockItem) => s.categoria || "General")))];

  const stockFiltrado = stock.filter((item: StockItem) => {
    const matchBusqueda =
      item.codigo?.toLowerCase().includes(busqueda.toLowerCase()) ||
      item.descripcion?.toLowerCase().includes(busqueda.toLowerCase());
    const matchCategoria = categoriaFiltro === "Todas" || (item.categoria || "General") === categoriaFiltro;
    return matchBusqueda && matchCategoria;
  });

  const totalValorFiltrado = stockFiltrado.reduce(
    (sum, item: StockItem) => sum + Number(item.precio_compra) * Number(item.stock_actual),
    0
  );
  const totalUnidadesFiltrado = stockFiltrado.reduce(
    (sum, item: StockItem) => sum + Number(item.stock_actual),
    0
  );

  const totalPaginas = Math.max(1, Math.ceil(stockFiltrado.length / ITEMS_PER_PAGE));
  const paginaSegura = Math.min(paginaActual, totalPaginas);
  const stockPaginado = stockFiltrado.slice(
    (paginaSegura - 1) * ITEMS_PER_PAGE,
    paginaSegura * ITEMS_PER_PAGE
  );

  const getStockVariant = (cantidad: number) => {
    if (cantidad <= 0) return "danger" as const;
    if (cantidad <= 5) return "warning" as const;
    return "success" as const;
  };

  const getStockLabel = (cantidad: number) => {
    if (cantidad <= 0) return "Agotado";
    if (cantidad <= 5) return "Bajo";
    return "OK";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Stock / Inventario</h1>
        <Button variant="secondary" onClick={() => refetch()}>Actualizar</Button>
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

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Productos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">{stockFiltrado.length}</div>
            {stockFiltrado.length !== stock.length && <p className="text-xs text-muted-foreground">de {stock.length} total</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Unidades</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">{totalUnidadesFiltrado}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Con Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-400">
              {stockFiltrado.filter((s: StockItem) => s.stock_actual > 0).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Agotados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-400">
              {stockFiltrado.filter((s: StockItem) => s.stock_actual <= 0).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">Valor Total Inventario</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-400">${totalValorFiltrado.toFixed(2)}</div>
          </CardContent>
        </Card>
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
                <TableHead>Stock Actual</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stockPaginado.map((item: StockItem) => (
                <TableRow key={item.id_producto}>
                  <TableCell className="font-mono font-semibold text-blue-400">{item.codigo}</TableCell>
                  <TableCell>{item.descripcion}</TableCell>
                  <TableCell><Badge variant="info">{item.categoria || "General"}</Badge></TableCell>
                  <TableCell>${Number(item.precio_compra).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={getStockVariant(item.stock_actual)}>{item.stock_actual}</Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-emerald-400">
                    ${(Number(item.precio_compra) * Number(item.stock_actual)).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStockVariant(item.stock_actual)}>{getStockLabel(item.stock_actual)}</Badge>
                  </TableCell>
                </TableRow>
              ))}
              {stockFiltrado.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    {busqueda || categoriaFiltro !== "Todas" ? "No se encontraron resultados con esos filtros" : "No hay productos en stock"}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPaginas > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            Mostrando {(paginaSegura - 1) * ITEMS_PER_PAGE + 1}-{Math.min(paginaSegura * ITEMS_PER_PAGE, stockFiltrado.length)} de {stockFiltrado.length}
          </span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={paginaSegura <= 1} onClick={() => setPaginaActual(1)}>{"<<"}</Button>
            <Button variant="outline" size="sm" disabled={paginaSegura <= 1} onClick={() => setPaginaActual(paginaSegura - 1)}>{"<"}</Button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPaginas || Math.abs(p - paginaSegura) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="flex items-center">
                  {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-muted-foreground">...</span>}
                  <Button variant={p === paginaSegura ? "default" : "outline"} size="sm" onClick={() => setPaginaActual(p)}>{p}</Button>
                </span>
              ))}
            <Button variant="outline" size="sm" disabled={paginaSegura >= totalPaginas} onClick={() => setPaginaActual(paginaSegura + 1)}>{">"}</Button>
            <Button variant="outline" size="sm" disabled={paginaSegura >= totalPaginas} onClick={() => setPaginaActual(totalPaginas)}>{">>"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Stock;
