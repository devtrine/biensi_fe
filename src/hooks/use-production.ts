import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  createProduction,
  deleteProduction,
  getAllProduction,
  updateProduction,
  type CreateProductionPayload,
  type UpdateProductionPayload,
} from "../services/production.service"

function invalidateProductionQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["production"] })
  queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] })
  queryClient.invalidateQueries({ queryKey: ["reportingPeriods"] })
  queryClient.invalidateQueries({ queryKey: ["importYearlyStatus"] })
  queryClient.invalidateQueries({ queryKey: ["importHistory"] })
}

export function useProductionList(year?: number, enabled: boolean = true) {
  return useQuery({
    queryKey: ["production", year ?? "ALL"],
    queryFn: () => getAllProduction(year),
    enabled,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
  })
}

export function useCreateProduction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateProductionPayload) => createProduction(payload),
    onSuccess: () => invalidateProductionQueries(queryClient),
  })
}

export function useUpdateProduction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateProductionPayload }) =>
      updateProduction(id, payload),
    onSuccess: () => invalidateProductionQueries(queryClient),
  })
}

export function useDeleteProduction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteProduction(id),
    onSuccess: () => invalidateProductionQueries(queryClient),
  })
}
