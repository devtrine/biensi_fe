import { useQuery } from "@tanstack/react-query"
import * as employeeService from "../services/employee.service"

export function useEmployees(search?: string, enabled: boolean = true) {
  return useQuery({
    queryKey: ["employees", search],
    queryFn: () => employeeService.getEmployees(search),
    enabled,
    staleTime: 1000 * 30,
  })
}
