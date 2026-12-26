import { queryOptions, useQuery } from '@tanstack/react-query'

import { getMaterialCategories, queryKeys, skipErrorToast } from '@/shared/api'
import { toMaterialCategory } from '../model/mapper'

export function useMaterialCategories() {
  return useQuery({
    ...queryOptions({
      queryKey: queryKeys.materialCategories.all,
      queryFn: async ({ signal }) => {
        const { data, error } = await getMaterialCategories({ signal, ...skipErrorToast })

        if (error) {
          throw error
        }

        return data.data.map(toMaterialCategory)
      },
    }),
  })
}
