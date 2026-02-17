import { getStock } from '@/services/actions/get-stock.action'
import { useQuery } from '@tanstack/react-query'

export const useQueryHook = () => {
  return useQuery({
    queryKey: ['stock'],
    queryFn: () => getStock()
  })
}
