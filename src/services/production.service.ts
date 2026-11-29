import { api } from "../lib/api/client"
import type { ApiResponse } from "../types/api"

export interface ProductionRecord {
  id: string
  periodId: string
  year: number | null
  month: number | null
  monthName: string | null
  productionQty: number
  notes: string | null
  createdAt?: string
  updatedAt?: string
}

export interface YearlyProductionSummary {
  year: number
  monthsCount: number
  totalProductionQty: number
}

export interface ProductionListResponse {
  items: ProductionRecord[]
  yearlySummary: YearlyProductionSummary[]
}

export interface CreateProductionPayload {
  month: number | string
  year: number
  productionQty: number
  notes?: string | null
}

export interface UpdateProductionPayload {
  month?: number | string
  year?: number
  productionQty?: number
  notes?: string | null
}

export async function getAllProduction(year?: number): Promise<ProductionListResponse> {
  const query = year ? `?year=${encodeURIComponent(String(year))}` : ""
  const { data } = await api.get<ApiResponse<ProductionListResponse>>(`/production${query}`)
  return data.data || { items: [], yearlySummary: [] }
}

export async function getProductionById(id: string): Promise<ProductionRecord> {
  const { data } = await api.get<ApiResponse<ProductionRecord>>(`/production/${id}`)
  return data.data
}

export async function createProduction(
  payload: CreateProductionPayload
): Promise<ProductionRecord> {
  const { data } = await api.post<ApiResponse<ProductionRecord>>("/production", payload)
  return data.data
}

export async function updateProduction(
  id: string,
  payload: UpdateProductionPayload
): Promise<ProductionRecord> {
  const { data } = await api.put<ApiResponse<ProductionRecord>>(`/production/${id}`, payload)
  return data.data
}

export async function deleteProduction(id: string): Promise<void> {
  await api.delete(`/production/${id}`)
}

export async function downloadProductionTemplateFromApi(): Promise<Blob> {
  const { data } = await api.get<Blob>("/production/template", {
    responseType: "blob",
  })
  return data
}
