import api from '../api'

interface StockItem {
  id_producto: number
  codigo: string
  descripcion: string
  categoria: string
  precio_compra: string
  stock_actual: number
}

export const getStock = async (): Promise<StockItem[]> => {
  const { data } = await api.get<StockItem[]>('/stock')
  return data
}
