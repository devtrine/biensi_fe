import { api } from "../lib/api/client"
import type { ApiResponse } from "../types/api"
import type { Employee } from "../types/employee"

export async function getEmployees(search?: string): Promise<Employee[]> {
  const url = search ? `/employees?search=${encodeURIComponent(search)}` : "/employees"
  const { data } = await api.get<ApiResponse<Employee[]>>(url)
  return data?.data || []
}
